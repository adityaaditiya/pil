<?php

namespace App\Http\Controllers;

use App\Models\AppointmentBooking;
use App\Models\PilatesBooking;
use App\Models\PilatesAppointment;
use App\Models\PilatesClass;
use App\Models\PilatesTimetable;
use App\Models\CustomerAnswer;
use Carbon\Carbon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class TrainerFlowController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();
        abort_unless($user && $user->hasRole('trainer'), 403);

        $trainerId = optional($user->trainer)->id;
        abort_unless($trainerId, 403);

        $startDate = trim((string) $request->string('start_date'));
        $endDate = trim((string) $request->string('end_date'));
        $classType = trim((string) $request->string('class_type'));
        if (! in_array($classType, ['', 'appointment', 'timetable'], true)) {
            $classType = '';
        }

        $upcomingOnly = $request->boolean('upcoming_only');
        
        $todayJakarta = Carbon::now('Asia/Jakarta');

        // LOGIKA BARU: Jika Upcoming Only dicentang, abaikan filter tanggal
        if ($upcomingOnly) {
            $filterStartUtc = Carbon::now('Asia/Jakarta'); 
            $filterEndUtc = Carbon::now('Asia/Jakarta')->addYear(); // Ambil data hingga 1 tahun ke depan
        } else {
            $filterStartUtc = $startDate !== ''
                ? Carbon::parse($startDate, 'Asia/Jakarta')->startOfDay()
                : $todayJakarta->copy()->startOfDay();
            $filterEndUtc = $endDate !== ''
                ? Carbon::parse($endDate, 'Asia/Jakarta')->endOfDay()
                : $todayJakarta->copy()->endOfDay();
        }

        if ($filterEndUtc->lt($filterStartUtc)) {
            [$filterStartUtc, $filterEndUtc] = [$filterEndUtc->copy()->startOfDay(), $filterStartUtc->copy()->endOfDay()];
        }

        $perPage = (int) $request->integer('per_page', 10);
        if (! in_array($perPage, [10, 20, 30], true)) {
            $perPage = 10;
        }
        $currentPage = max(1, (int) $request->integer('page', 1));

        // 1. Ambil metadata ringan tanpa eager-load relasi berat agar query 1 tahun tetap sangat cepat
        $timetableRows = PilatesTimetable::query()
            ->select('id', 'start_at', 'duration_minutes')
            ->where('trainer_id', $trainerId)
            ->whereBetween('start_at', [$filterStartUtc, $filterEndUtc])
            ->whereHas('bookings', fn ($query) => $query->where('status', 'confirmed'))
            ->when($classType === 'timetable', fn ($query) => $query->whereHas('pilatesClass', fn ($classQuery) => $classQuery->where('available_for_timetable', true)))
            ->when($classType === 'appointment', fn ($query) => $query->whereRaw('1 = 0'))
            ->get()
            ->map(fn (PilatesTimetable $session) => [
                'id' => $session->id,
                'session_type' => 'timetable',
                'start_at' => $session->start_at,
                'end_at' => null,
                'duration_minutes' => (int) ($session->duration_minutes ?? 0),
                'session_status' => $this->resolveSessionStatus($session->start_at, $session->duration_minutes),
            ]);

        $appointmentRows = PilatesAppointment::query()
            ->select('id', 'start_at', 'end_at', 'duration_minutes')
            ->where('trainer_id', $trainerId)
            ->whereBetween('start_at', [$filterStartUtc, $filterEndUtc])
            ->whereHas('bookings', fn ($query) => $query->where('status', 'confirmed'))
            ->when($classType === 'appointment', fn ($query) => $query->whereHas('pilatesClass', fn ($classQuery) => $classQuery->where('available_for_appointment', true)))
            ->when($classType === 'timetable', fn ($query) => $query->whereRaw('1 = 0'))
            ->get()
            ->map(fn (PilatesAppointment $session) => [
                'id' => $session->id,
                'session_type' => 'appointment',
                'start_at' => $session->start_at,
                'end_at' => $session->end_at,
                'duration_minutes' => (int) ($session->duration_minutes ?? 0),
                'session_status' => $this->resolveSessionStatus($session->start_at, $session->duration_minutes, $session->end_at),
            ]);

        $allRows = $timetableRows
            ->concat($appointmentRows)
            ->sortBy(fn (array $row) => $row['start_at']?->timestamp ?? 0)
            ->values();

        $totalSessions = $allRows->count();
        $remainingTodaySessions = $allRows->filter(fn (array $session) => $session['session_status'] !== 'completed')->count();

        // 2. Paginate sebelum eager-load bookings & kuesioner
        $pageRows = $allRows->forPage($currentPage, $perPage)->values();

        $timetableIds = $pageRows->where('session_type', 'timetable')->pluck('id')->all();
        $appointmentIds = $pageRows->where('session_type', 'appointment')->pluck('id')->all();

        $timetableSessions = empty($timetableIds)
            ? collect()
            : PilatesTimetable::query()
                ->with([
                    'pilatesClass:id,name,available_for_timetable',
                    'bookings' => fn ($query) => $query
                        ->select('id', 'timetable_id', 'user_id', 'status', 'attendance_status')
                        ->where('status', 'confirmed'),
                    'bookings.user:id,name',
                    'bookings.user.customer' => fn ($query) => $query
                        ->select('id', 'user_id', 'medical_risk_level')
                        ->withCount('medicalRecords'),
                    'bookings.user.customer.questionnaireAnswers' => fn ($query) => $query
                        ->select('id', 'customer_id', 'question_id', 'answer_value')
                        ->with('question:id,question_text,order'),
                ])
                ->whereIn('id', $timetableIds)
                ->get()
                ->keyBy('id')
                ->map(fn (PilatesTimetable $session) => $this->mapTimetableSession($session));

        $appointmentSessions = empty($appointmentIds)
            ? collect()
            : PilatesAppointment::query()
                ->with([
                    'pilatesClass:id,name,available_for_appointment',
                    'bookings' => fn ($query) => $query
                        ->select('id', 'appointment_id', 'customer_id', 'session_name', 'status', 'attendance_status')
                        ->where('status', 'confirmed'),
                    'bookings.customer' => fn ($query) => $query
                        ->select('id', 'name', 'medical_risk_level')
                        ->withCount('medicalRecords'),
                    'bookings.customer.questionnaireAnswers' => fn ($query) => $query
                        ->select('id', 'customer_id', 'question_id', 'answer_value')
                        ->with('question:id,question_text,order'),
                ])
                ->whereIn('id', $appointmentIds)
                ->get()
                ->keyBy('id')
                ->map(fn (PilatesAppointment $session) => $this->mapAppointmentSession($session));

        $pageItems = $pageRows
            ->map(fn (array $row) => $row['session_type'] === 'timetable'
                ? $timetableSessions->get($row['id'])
                : $appointmentSessions->get($row['id']))
            ->filter()
            ->values();

        $sessions = new LengthAwarePaginator(
            $pageItems,
            $totalSessions,
            $perPage,
            $currentPage,
            [
                'path' => $request->url(),
                'query' => $request->query(),
            ]
        );

        $weekHours = $this->calculateDurationHours(
            PilatesTimetable::query()->where('trainer_id', $trainerId)
                ->whereBetween('start_at', [$todayJakarta->copy()->startOfWeek()->timezone('UTC'), $todayJakarta->copy()->endOfWeek()->timezone('UTC')])
                ->whereHas('bookings', fn ($query) => $query->where('status', 'confirmed'))
                ->sum('duration_minutes'),
            PilatesAppointment::query()->where('trainer_id', $trainerId)
                ->whereBetween('start_at', [$todayJakarta->copy()->startOfWeek()->timezone('UTC'), $todayJakarta->copy()->endOfWeek()->timezone('UTC')])
                ->whereHas('bookings', fn ($query) => $query->where('status', 'confirmed'))
                ->sum('duration_minutes')
        );

        $monthHours = $this->calculateDurationHours(
            PilatesTimetable::query()->where('trainer_id', $trainerId)
                ->whereBetween('start_at', [$todayJakarta->copy()->startOfMonth()->timezone('UTC'), $todayJakarta->copy()->endOfMonth()->timezone('UTC')])
                ->whereHas('bookings', fn ($query) => $query->where('status', 'confirmed'))
                ->sum('duration_minutes'),
            PilatesAppointment::query()->where('trainer_id', $trainerId)
                ->whereBetween('start_at', [$todayJakarta->copy()->startOfMonth()->timezone('UTC'), $todayJakarta->copy()->endOfMonth()->timezone('UTC')])
                ->whereHas('bookings', fn ($query) => $query->where('status', 'confirmed'))
                ->sum('duration_minutes')
        );

        $classTypeOptions = PilatesClass::query()
            ->selectRaw('MAX(CASE WHEN available_for_timetable = 1 THEN 1 ELSE 0 END) as has_timetable')
            ->selectRaw('MAX(CASE WHEN available_for_appointment = 1 THEN 1 ELSE 0 END) as has_appointment')
            ->first();

        return Inertia::render('User/MyFlow', [
            'sessions' => $sessions,
            'stats' => [
                'week_hours' => $weekHours,
                'month_hours' => $monthHours,
                'remaining_today_sessions' => $remainingTodaySessions,
            ],
            'filters' => [
                'start_date' => $startDate,
                'end_date' => $endDate,
                'class_type' => $classType,
                'upcoming_only' => $upcomingOnly,
            ],
            'classTypeOptions' => [
                'timetable' => (bool) ($classTypeOptions?->has_timetable ?? false),
                'appointment' => (bool) ($classTypeOptions?->has_appointment ?? false),
            ],
        ]);
    }

    public function updateAttendance(Request $request): RedirectResponse
    {
        $user = $request->user();
        abort_unless($user && $user->hasRole('trainer'), 403);

        $trainerId = optional($user->trainer)->id;
        abort_unless($trainerId, 403);

        $validated = $request->validate([
            'booking_type' => ['required', Rule::in(['timetable', 'appointment'])],
            'booking_id' => ['required', 'integer'],
            'attendance_status' => ['required', Rule::in(['pending', 'present', 'absent'])],
        ]);

        if ($validated['booking_type'] === 'timetable') {
            $booking = PilatesBooking::query()->with('timetable:id,trainer_id')->findOrFail($validated['booking_id']);
            abort_unless((int) $booking->timetable?->trainer_id === (int) $trainerId, 403);
        } else {
            $booking = AppointmentBooking::query()->with('appointment:id,trainer_id')->findOrFail($validated['booking_id']);
            abort_unless((int) $booking->appointment?->trainer_id === (int) $trainerId, 403);
        }

        $booking->update(['attendance_status' => $validated['attendance_status']]);

        return back()->with('success', 'Status kehadiran berhasil diperbarui.');
    }

    private function mapTimetableSession(PilatesTimetable $session): array
    {
        $startAt = $session->start_at?->timezone('Asia/Jakarta')->toDateTimeString();
        $endAt = $session->start_at?->copy()->addMinutes((int)$session->duration_minutes)->timezone('Asia/Jakarta')->toDateTimeString();

        return [
            'id' => $session->id,
            'session_type' => 'timetable',
            'indicator' => 'class',
            'title' => $session->pilatesClass?->name ?? 'Pilates Class',
            'start_at' => $startAt,
            'end_at' => $endAt,
            'duration_minutes' => (int) ($session->duration_minutes ?? 0),
            'session_status' => $this->resolveSessionStatus($session->start_at, $session->duration_minutes),
            'clients' => $session->bookings->map(fn (PilatesBooking $booking) => [
                'id' => $booking->id,
                'name' => $booking->user?->name ?? '-',
                'customer_id' => $booking->user?->customer?->id,
                'medical_risk_level' => $booking->user?->customer?->medical_risk_level ?? 'normal',
                'medical_records_count' => (int) ($booking->user?->customer?->medical_records_count ?? 0),
                'questionnaire_answers' => $this->mapQuestionnaireAnswers($booking->user?->customer?->questionnaireAnswers),
                'booking_status' => $booking->status,
                'attendance_status' => $booking->attendance_status ?? 'pending',
            ])->values(),
        ];
    }

    private function mapAppointmentSession(PilatesAppointment $session): array
    {
        $sessionTitle = $session->bookings
            ->pluck('session_name')
            ->filter()
            ->unique()
            ->implode(', ');

        return [
            'id' => $session->id,
            'session_type' => 'appointment',
            'indicator' => 'appointment',
            'title' => $sessionTitle !== '' ? $sessionTitle : ($session->session_name ?: ($session->pilatesClass?->name ?? 'Private Appointment')),
            'start_at' => $session->start_at?->timezone('Asia/Jakarta')->toDateTimeString(),
            'end_at' => $session->end_at?->timezone('Asia/Jakarta')->toDateTimeString(),
            'duration_minutes' => (int) ($session->duration_minutes ?? 0),
            'session_status' => $this->resolveSessionStatus($session->start_at, $session->duration_minutes, $session->end_at),
            'clients' => $session->bookings->map(fn (AppointmentBooking $booking) => [
                'id' => $booking->id,
                'name' => $booking->customer?->name ?? '-',
                'customer_id' => $booking->customer?->id,
                'medical_risk_level' => $booking->customer?->medical_risk_level ?? 'normal',
                'medical_records_count' => (int) ($booking->customer?->medical_records_count ?? 0),
                'questionnaire_answers' => $this->mapQuestionnaireAnswers($booking->customer?->questionnaireAnswers),
                'booking_status' => $booking->status,
                'attendance_status' => $booking->attendance_status ?? 'pending',
            ])->values(),
        ];
    }

    private function mapQuestionnaireAnswers($answers): array
    {
        if (! $answers) {
            return [];
        }

        return $answers->sortBy([
            fn ($a, $b) => ($a->question?->order ?? 0) <=> ($b->question?->order ?? 0),
            fn ($a, $b) => ($a->question?->id ?? 0) <=> ($b->question?->id ?? 0),
        ])->map(function (CustomerAnswer $answer) {
            return [
                'question' => $answer->question?->question_text ?? '-',
                'answer' => $this->normalizeAnswerValue($answer->answer_value),
            ];
        })->values()->all();
    }

    private function normalizeAnswerValue(mixed $answerValue): string
    {
        if (is_array($answerValue)) {
            return implode(', ', array_filter($answerValue, fn ($value) => is_scalar($value)));
        }

        if (! is_string($answerValue)) {
            return (string) $answerValue;
        }

        $decoded = json_decode($answerValue, true);
        if (json_last_error() === JSON_ERROR_NONE && is_array($decoded)) {
            return implode(', ', array_filter($decoded, fn ($value) => is_scalar($value)));
        }

        return $answerValue;
    }

    private function resolveSessionStatus(?Carbon $startAt, ?int $durationMinutes, ?Carbon $explicitEndAt = null): string
    {
        if (! $startAt) {
            return 'upcoming';
        }

        $now = now();
        $endAt = $explicitEndAt ?: $startAt->copy()->addMinutes((int) ($durationMinutes ?? 0));

        if ($now->lt($startAt)) {
            return 'upcoming';
        }

        if ($now->betweenIncluded($startAt, $endAt)) {
            return 'ongoing';
        }

        return 'completed';
    }

    private function calculateDurationHours(int $timetableMinutes, int $appointmentMinutes): float
    {
        return round(($timetableMinutes + $appointmentMinutes) / 60, 1);
    }

    public function exportQuestionnairePdf(\App\Models\Customer $customer)
    {
        return \App\Support\QuestionnairePdfExport::download($customer, false);
    }
}
