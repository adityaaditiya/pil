<?php

namespace App\Http\Controllers\Apps;

use App\Http\Controllers\Controller;
use App\Models\Customer;
use App\Models\CustomerMedicalRecord;
use App\Models\Trainer;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class CustomerMedicalRecordController extends Controller
{
    public function index(Request $request, Customer $customer): JsonResponse
    {
        $user = $request->user();
        abort_unless($this->canAccessMedicalRecords($user), 403);

        $customer->loadMissing('user:id,email');

        $records = CustomerMedicalRecord::query()
            ->where('customer_id', $customer->id)
            ->with(['trainer.user.customer', 'creator:id,name'])
            ->orderByDesc('recorded_at')
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->get()
            ->map(fn (CustomerMedicalRecord $record) => $this->formatRecord($record))
            ->values();

        $trainers = Trainer::query()
            ->forTrainerRole()
            ->with(['user.customer'])
            ->get()
            ->map(fn (Trainer $trainer) => [
                'id' => $trainer->id,
                'name' => $trainer->name ?? $trainer->user?->name ?? 'Trainer #' . $trainer->id,
            ])
            ->sortBy('name', SORT_NATURAL | SORT_FLAG_CASE)
            ->values();

        $isTrainerOnly = $this->isTrainerOnly($user);
        $currentTrainer = $user?->trainer;

        return response()->json([
            'customer' => [
                'id' => $customer->id,
                'name' => $customer->name,
                'no_telp' => $customer->no_telp,
                'email' => $customer->user?->email,
                'medical_risk_level' => $customer->medical_risk_level ?? 'normal',
            ],
            'records' => $records,
            'trainers' => $trainers,
            'is_trainer' => $isTrainerOnly,
            'current_trainer_id' => $currentTrainer?->id,
            'current_trainer_name' => $currentTrainer?->name ?? $user?->name,
            'can_create' => $this->canCreateMedicalRecord($user),
            'can_edit' => $this->canEditMedicalRecord($user),
            'can_delete' => $this->canDeleteMedicalRecord($user),
        ]);
    }

    public function store(Request $request, Customer $customer): JsonResponse
    {
        $user = $request->user();
        abort_unless($this->canCreateMedicalRecord($user), 403);

        $isTrainerOnly = $this->isTrainerOnly($user);

        $validated = $request->validate([
            'recorded_at' => ['required', 'date'],
            'trainer_id' => [$isTrainerOnly ? 'nullable' : 'required', 'integer', 'exists:trainers,id'],
            'condition' => ['required', 'string', 'max:255'],
            'treatment_note' => ['required', 'string'],
            'progress_status' => ['required', Rule::in(array_keys(CustomerMedicalRecord::PROGRESS_STATUS_LABELS))],
        ], [
            'trainer_id.required' => 'Trainer / Coach wajib dipilih.',
        ]);

        $trainerId = $validated['trainer_id'] ?? null;

        if ($isTrainerOnly) {
            $trainerId = $user->trainer?->id;
        }

        $record = CustomerMedicalRecord::create([
            'customer_id' => $customer->id,
            'trainer_id' => $trainerId,
            'created_by' => $user->id,
            'recorded_at' => Carbon::parse($validated['recorded_at'])->toDateString(),
            'condition' => trim($validated['condition']),
            'treatment_note' => trim($validated['treatment_note']),
            'progress_status' => $validated['progress_status'],
        ]);

        if ($validated['progress_status'] === 'recovered') {
            $customer->update([
                'medical_risk_level' => 'normal',
            ]);
        }

        $record->load(['trainer.user.customer', 'creator:id,name']);

        return response()->json([
            'success' => true,
            'message' => 'Catatan medis berhasil disimpan.',
            'record' => $this->formatRecord($record),
            'medical_risk_level' => $customer->medical_risk_level ?? 'normal',
        ], 201);
    }

    public function updateRiskLevel(Request $request, Customer $customer): JsonResponse
    {
        $user = $request->user();
        abort_unless($this->canEditMedicalRecord($user), 403);

        $validated = $request->validate([
            'medical_risk_level' => ['required', Rule::in(array_keys(CustomerMedicalRecord::RISK_LEVEL_LABELS))],
        ]);

        $customer->update([
            'medical_risk_level' => $validated['medical_risk_level'],
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Status risiko berhasil diperbarui.',
            'medical_risk_level' => $customer->medical_risk_level,
        ]);
    }

    public function destroy(Request $request, CustomerMedicalRecord $medicalRecord): JsonResponse
    {
        $user = $request->user();
        abort_unless($this->canDeleteMedicalRecord($user), 403);

        $medicalRecord->delete();

        return response()->json([
            'success' => true,
            'message' => 'Catatan medis berhasil dihapus.',
        ]);
    }

    private function canAccessMedicalRecords($user): bool
    {
        if (! $user) {
            return false;
        }

        return $user->isSuperAdmin()
            || $user->can('medical-records-access')
            || $user->hasRole('trainer');
    }

    private function canCreateMedicalRecord($user): bool
    {
        if (! $user) {
            return false;
        }

        return $user->isSuperAdmin()
            || $user->can('medical-records-create')
            || $user->hasRole('trainer');
    }

    private function canEditMedicalRecord($user): bool
    {
        if (! $user) {
            return false;
        }

        return $user->isSuperAdmin()
            || $user->can('medical-records-edit')
            || $user->hasRole('trainer');
    }

    private function canDeleteMedicalRecord($user): bool
    {
        if (! $user) {
            return false;
        }

        return $user->isSuperAdmin()
            || $user->can('medical-records-delete');
    }

    private function isTrainerOnly($user): bool
    {
        if (! $user) {
            return false;
        }

        return $user->hasRole('trainer')
            && ! $user->isSuperAdmin()
            && ! $user->can('medical-records-edit')
            && ! $user->can('medical-records-create');
    }

    private function formatRecord(CustomerMedicalRecord $record): array
    {
        return [
            'id' => $record->id,
            'customer_id' => $record->customer_id,
            'trainer_id' => $record->trainer_id,
            'trainer_name' => $record->trainer?->name ?? $record->trainer?->user?->name ?? '-',
            'created_by' => $record->created_by,
            'creator_name' => $record->creator?->name ?? '-',
            'recorded_at' => $record->recorded_at?->format('Y-m-d'),
            'recorded_at_formatted' => $record->recorded_at?->translatedFormat('d M Y') ?? '-',
            'condition' => $record->condition,
            'treatment_note' => $record->treatment_note,
            'progress_status' => $record->progress_status,
            'progress_status_label' => $record->progress_status_label,
            'created_at' => $record->created_at?->timezone('Asia/Jakarta')->format('d M Y, H:i'),
        ];
    }
}
