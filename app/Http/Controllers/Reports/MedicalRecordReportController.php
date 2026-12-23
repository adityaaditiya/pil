<?php

namespace App\Http\Controllers\Reports;

use App\Http\Controllers\Controller;
use App\Models\CustomerMedicalRecord;
use App\Models\Trainer;
use App\Support\SimplePdfExport;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Inertia\Inertia;

class MedicalRecordReportController extends Controller
{
    public function index(Request $request)
    {
        $filters = $this->buildFilters($request);
        $baseQuery = $this->buildQuery($filters);

        $records = (clone $baseQuery)
            ->orderByDesc('recorded_at')
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->paginate(10)
            ->withQueryString()
            ->through(fn (CustomerMedicalRecord $record) => [
                'id' => $record->id,
                'recorded_at' => $record->recorded_at?->format('Y-m-d'),
                'recorded_at_formatted' => $record->recorded_at?->format('d M Y') ?? '-',
                'condition' => $record->condition,
                'treatment_note' => $record->treatment_note,
                'progress_status' => $record->progress_status,
                'progress_status_label' => $record->progress_status_label,
                'trainer_id' => $record->trainer_id,
                'trainer_name' => $record->trainer?->name ?? $record->trainer?->user?->name ?? '-',
                'creator_name' => $record->creator?->name ?? '-',
                'customer' => $record->customer ? [
                    'id' => $record->customer->id,
                    'name' => $record->customer->name,
                    'no_telp' => $record->customer->no_telp,
                    'email' => $record->customer->user?->email,
                    'medical_risk_level' => $record->customer->medical_risk_level ?? 'normal',
                ] : null,
            ]);

        $summary = $this->buildSummary($baseQuery);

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

        return Inertia::render('Dashboard/Reports/MedicalRecords', [
            'records' => $records,
            'summary' => $summary,
            'trainers' => $trainers,
            'filters' => $filters,
        ]);
    }

    public function export(Request $request)
    {
        $filters = $this->buildFilters($request);
        $items = $this->buildQuery($filters)
            ->orderByDesc('recorded_at')
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->get();

        $headers = [
            'No',
            'Tanggal',
            'Pelanggan',
            'Kontak',
            'Risiko',
            'Trainer',
            'Keluhan / Kondisi',
            'Penanganan / Modifikasi',
            'Status Progres',
        ];

        $rows = $items->values()->map(fn (CustomerMedicalRecord $record, int $index) => [
            $index + 1,
            $record->recorded_at?->format('d M Y') ?? '-',
            $record->customer?->name ?? '-',
            collect([$record->customer?->no_telp, $record->customer?->user?->email])->filter()->implode(' / ') ?: '-',
            CustomerMedicalRecord::RISK_LEVEL_LABELS[$record->customer?->medical_risk_level ?? 'normal'] ?? 'Normal',
            $record->trainer?->name ?? $record->trainer?->user?->name ?? '-',
            $record->condition ?? '-',
            $record->treatment_note ?? '-',
            $record->progress_status_label,
        ])->all();

        return $this->downloadExcel('laporan-rekam-medis.xls', $headers, $rows);
    }

    public function exportPdf(Request $request)
    {
        $filters = $this->buildFilters($request);
        $baseQuery = $this->buildQuery($filters);

        $items = (clone $baseQuery)
            ->orderByDesc('recorded_at')
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->get();

        $headers = [
            'No',
            'Tanggal',
            'Pelanggan',
            'Risiko',
            'Trainer',
            'Keluhan / Kondisi',
            'Penanganan / Modifikasi',
            'Status Progres',
        ];

        $rows = $items->values()->map(fn (CustomerMedicalRecord $record, int $index) => [
            $index + 1,
            $record->recorded_at?->format('d M Y') ?? '-',
            $record->customer?->name ?? '-',
            CustomerMedicalRecord::RISK_LEVEL_LABELS[$record->customer?->medical_risk_level ?? 'normal'] ?? 'Normal',
            $record->trainer?->name ?? $record->trainer?->user?->name ?? '-',
            $record->condition ?? '-',
            $record->treatment_note ?? '-',
            $record->progress_status_label,
        ])->all();

        $summary = $this->buildSummary($baseQuery);

        $periodLabel = ($filters['start_date'] || $filters['end_date'])
            ? 'PERIODE : ' . ($filters['start_date'] ?: 'Awal') . ' s/d ' . ($filters['end_date'] ?: 'Sekarang')
            : 'PERIODE : Semua Tanggal';

        $pdfBinary = SimplePdfExport::make(
            'Laporan Rekam Medis Pelanggan',
            $periodLabel,
            $headers,
            [],
            [[
                'title' => 'Data Riwayat Medis & Progres Pelanggan',
                'headers' => $headers,
                'rows' => $rows,
                'column_widths' => [0.35, 0.85, 1.25, 0.85, 1.0, 1.65, 2.0, 1.05],
                'footer_lines' => [
                    'Total Catatan: ' . number_format($summary['total_records'], 0, ',', '.')
                        . ' (' . number_format($summary['unique_customers'], 0, ',', '.') . ' pelanggan)'
                        . ' | Perlu Pantauan: ' . number_format($summary['needs_attention'], 0, ',', '.')
                        . ' | Dalam Penanganan: ' . number_format($summary['in_progress'], 0, ',', '.')
                        . ' | Membaik / Pulih: ' . number_format($summary['improving_or_recovered'], 0, ',', '.'),
                ],
            ]],
            'landscape'
        );

        return response($pdfBinary, 200, [
            'Content-Type' => 'application/pdf',
            'Content-Disposition' => 'attachment; filename="laporan-rekam-medis.pdf"',
        ]);
    }

    private function buildSummary(Builder $baseQuery): array
    {
        $filteredRecords = (clone $baseQuery)
            ->setEagerLoads([])
            ->select(['id', 'customer_id', 'recorded_at', 'progress_status'])
            ->orderByDesc('recorded_at')
            ->orderByDesc('id')
            ->get();

        $latestPerCustomer = $filteredRecords
            ->whereNotNull('customer_id')
            ->unique('customer_id');

        return [
            'total_records' => $filteredRecords->count(),
            'unique_customers' => $latestPerCustomer->count(),
            'needs_attention' => $latestPerCustomer->where('progress_status', 'new')->count(),
            'in_progress' => $latestPerCustomer->where('progress_status', 'in_progress')->count(),
            'improving_or_recovered' => $latestPerCustomer->whereIn('progress_status', ['improving', 'recovered'])->count(),
        ];
    }

    private function buildFilters(Request $request): array
    {
        return [
            'start_date' => trim((string) $request->input('start_date')),
            'end_date' => trim((string) $request->input('end_date')),
            'trainer_id' => trim((string) $request->input('trainer_id')),
            'progress_status' => trim((string) $request->input('progress_status')),
            'search' => trim((string) $request->input('search')),
        ];
    }

    private function buildQuery(array $filters): Builder
    {
        return CustomerMedicalRecord::query()
            ->with([
                'customer:id,user_id,name,no_telp,medical_risk_level',
                'customer.user:id,email',
                'trainer.user.customer',
                'creator:id,name',
            ])
            ->when($filters['start_date'] !== '', fn (Builder $q) => $q->whereDate('recorded_at', '>=', $filters['start_date']))
            ->when($filters['end_date'] !== '', fn (Builder $q) => $q->whereDate('recorded_at', '<=', $filters['end_date']))
            ->when($filters['trainer_id'] !== '', fn (Builder $q) => $q->where('trainer_id', $filters['trainer_id']))
            ->when($filters['progress_status'] !== '', fn (Builder $q) => $q->where('progress_status', $filters['progress_status']))
            ->when($filters['search'] !== '', function (Builder $q) use ($filters) {
                $term = $filters['search'];

                $q->where(function (Builder $sub) use ($term) {
                    $sub->where('condition', 'like', '%' . $term . '%')
                        ->orWhere('treatment_note', 'like', '%' . $term . '%')
                        ->orWhereHas('customer', function (Builder $customerQuery) use ($term) {
                            $customerQuery->where('name', 'like', '%' . $term . '%')
                                ->orWhere('no_telp', 'like', '%' . $term . '%')
                                ->orWhereHas('user', fn (Builder $userQuery) => $userQuery->where('email', 'like', '%' . $term . '%'));
                        });
                });
            });
    }

    private function downloadExcel(string $filename, array $headers, array $rows)
    {
        return response()->streamDownload(function () use ($headers, $rows) {
            echo '<html><head><meta charset="UTF-8"><style>@page { size: landscape; } table { width: 100%; border-collapse: collapse; } th, td { padding: 6px; vertical-align: top; }</style></head><body>';
            echo '<table border="1"><thead><tr>';
            foreach ($headers as $header) {
                echo '<th>' . e($header) . '</th>';
            }
            echo '</tr></thead><tbody>';
            foreach ($rows as $row) {
                echo '<tr>';
                foreach ($row as $cell) {
                    echo '<td>' . e((string) $cell) . '</td>';
                }
                echo '</tr>';
            }
            echo '</tbody></table></body></html>';
        }, $filename, [
            'Content-Type' => 'application/vnd.ms-excel; charset=UTF-8',
        ]);
    }
}
