<?php

namespace App\Http\Controllers\Reports;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\Customer;
use App\Models\TransactionDetail;
use App\Models\User;
use App\Support\SimplePdfExport;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Inertia\Inertia;

class SoldItemsReportController extends Controller
{
    /**
     * Display sold items report.
     */
    public function index(Request $request)
    {
        $defaultDate = Carbon::today()->toDateString();
        $filters = [
            'start_date' => $request->input('start_date') ?: $defaultDate,
            'end_date' => $request->input('end_date') ?: $defaultDate,
            'invoice' => $request->input('invoice'),
            'cashier_id' => $request->input('cashier_id'),
            'customer_id' => $request->input('customer_id'),
            'category_id' => $request->input('category_id'),
        ];

        $baseQuery = $this->applyFilters(
    TransactionDetail::query()
        ->with([
            'product:id,title',
            'transaction:id,invoice,created_at,cashier_id,customer_id',
            'transaction.cashier:id,name',
            'transaction.customer:id,name',
        ])
        ->whereHas('transaction', fn ($query) => $query->notCanceled()),
    $filters
);

        $soldItems = (clone $baseQuery)
            ->orderByRaw('(SELECT created_at FROM transactions WHERE transactions.id = transaction_details.transaction_id) desc')
            ->orderByDesc('transaction_details.id')
            ->paginate(10)->withQueryString();

        $totals = (clone $baseQuery)
    ->selectRaw('
        COALESCE(SUM(qty), 0) as total_items,
        COALESCE(SUM(qty * price), 0) as total_nominal,
        COUNT(DISTINCT transaction_id) as total_invoices
    ')
    ->first();

        $summary = [
            'total_items' => (int) ($totals->total_items ?? 0),
            'total_nominal' => (int) ($totals->total_nominal ?? 0),
            'total_invoices' => (int) ($totals->total_invoices ?? 0),
        ];

        return Inertia::render('Dashboard/Reports/SoldItems', [
            'soldItems' => $soldItems,
            'summary' => $summary,
            'filters' => $filters,
            'cashiers' => User::select('id', 'name')->orderBy('name')->get(),
            'customers' => Customer::select('id', 'name')->orderBy('name')->get(),
            'categories' => Category::select('id', 'name')->orderBy('name')->get(),
        ]);
    }

    /**
     * Export sold items report to Excel.
     */
    public function export(Request $request)
    {
        $defaultDate = Carbon::today()->toDateString();
        $filters = [
            'start_date' => $request->input('start_date') ?: $defaultDate,
            'end_date' => $request->input('end_date') ?: $defaultDate,
            'invoice' => $request->input('invoice'),
            'cashier_id' => $request->input('cashier_id'),
            'customer_id' => $request->input('customer_id'),
            'category_id' => $request->input('category_id'),
        ];

        $baseQuery = $this->applyFilters(
            TransactionDetail::query()
                ->with([
                    'product:id,title',
                    'transaction:id,invoice,created_at,cashier_id,customer_id,discount',
                    'transaction.customer:id,name',
                ])
                ->leftJoin('products', 'products.id', '=', 'transaction_details.product_id')
                ->select('transaction_details.*')
                ->whereHas('transaction', fn ($query) => $query->notCanceled()),
            $filters
        );

        $soldItems = (clone $baseQuery)
            ->orderByRaw('LOWER(products.title)')
            ->orderBy('transaction_details.id')
            ->get();

        $headers = ['No', 'Tanggal', 'Invoice', 'Produk Terjual', 'Terjual', 'Harga', 'Pelanggan'];
        $rows = $soldItems->values()->map(function ($item, $index) {
            return [
                $index + 1,
                $item->transaction?->created_at
                    ? Carbon::parse($item->transaction->created_at)->format('Y-m-d H:i')
                    : '-',
                $item->transaction?->invoice ?? '-',
                $item->product?->title ?? '-',
                (int) ($item->qty ?? 0),
                $this->formatCurrency((int) ($item->price ?? 0)),
                $item->transaction?->customer?->name ?? '-',
            ];
        })->all();

        ['recap_rows' => $recapRows, 'footer_lines' => $footerLines] = $this->buildRecapAndTotals($soldItems);

        return $this->downloadExcel(
            'laporan-barang-terjual.xls',
            $headers,
            $rows,
            ['No', 'Nama Produk', 'Total Terjual', 'Total Penjualan'],
            $recapRows,
            $footerLines
        );
    }

    /**
     * Export sold items report to PDF.
     */
    public function exportPdf(Request $request)
    {
        $defaultDate = Carbon::today()->toDateString();
        $filters = [
            'start_date' => $request->input('start_date') ?: $defaultDate,
            'end_date' => $request->input('end_date') ?: $defaultDate,
            'invoice' => $request->input('invoice'),
            'cashier_id' => $request->input('cashier_id'),
            'customer_id' => $request->input('customer_id'),
            'category_id' => $request->input('category_id'),
        ];

        $soldItems = $this->applyFilters(
            TransactionDetail::query()
                ->with([
                    'product:id,title',
                    'transaction:id,invoice,created_at,cashier_id,customer_id,discount',
                    'transaction.customer:id,name',
                ])
                ->leftJoin('products', 'products.id', '=', 'transaction_details.product_id')
                ->select('transaction_details.*')
                ->whereHas('transaction', fn ($query) => $query->notCanceled()),
            $filters
        )
            ->orderByRaw('LOWER(products.title)')
            ->orderBy('transaction_details.id')
            ->get();

        $headers = ['No', 'Invoice', 'Produk Terjual', 'Terjual', 'Harga', 'Pelanggan'];
        $rows = $soldItems->values()->map(function ($item, $index) {
            return [
                $index + 1,
                $item->transaction?->invoice ?? '-',
                $item->product?->title ?? '-',
                (int) ($item->qty ?? 0),
                $this->formatCurrency((int) ($item->price ?? 0)),
                $item->transaction?->customer?->name ?? '-',
            ];
        })->all();

        ['recap_rows' => $recapRows, 'footer_lines' => $footerLines] = $this->buildRecapAndTotals($soldItems);

        $sections = [
            [
                'title' => 'Detail Penjualan Produk',
                'headers' => $headers,
                'rows' => $rows,
                'column_widths' => [0.55, 1.35, 3.25, 0.85, 1.5, 2.0],
            ],
            [
                'title' => 'Rekap Penjualan per Produk',
                'headers' => ['No', 'Nama Produk', 'Total Terjual', 'Total Penjualan'],
                'rows' => $recapRows,
                'footer_lines' => $footerLines,
                'column_widths' => [0.6, 3.5, 1.2, 1.8],
                'page_break_before' => true,
            ],
        ];

        return $this->downloadPdf(
            'laporan-produk-terjual.pdf',
            'Laporan produk Terjual',
            $this->buildPeriodLabel($filters),
            $headers,
            $rows,
            [],
            'landscape',
            [],
            $sections
        );
    }

    protected function applyFilters($query, array $filters)
    {
        return $query
            ->when($filters['invoice'] ?? null, function ($q, $search) {
                $q->where(function ($query) use ($search) {
                    $query->whereHas('transaction', function ($trx) use ($search) {
                        $trx->where('invoice', 'like', '%' . $search . '%')
                            ->orWhere('grand_total', 'like', '%' . $search . '%')
                            ->orWhereHas('customer', fn ($customer) => $customer->where('name', 'like', '%' . $search . '%'))
                            ->orWhereHas('cashier', fn ($cashier) => $cashier->where('name', 'like', '%' . $search . '%'));
                    })
                    ->orWhereHas('product', fn ($product) => $product->where('title', 'like', '%' . $search . '%'))
                    ->orWhere('price', 'like', '%' . $search . '%')
                    ->orWhere('qty', 'like', '%' . $search . '%');
                });
            })
            ->when($filters['cashier_id'] ?? null, fn ($q, $cashier) => $q->whereHas('transaction', fn ($trx) => $trx->where('cashier_id', $cashier)))
            ->when($filters['customer_id'] ?? null, fn ($q, $customer) => $q->whereHas('transaction', fn ($trx) => $trx->where('customer_id', $customer)))
            ->when($filters['category_id'] ?? null, fn ($q, $category) => $q->whereHas('product', fn ($product) => $product->where('category_id', $category)))
            ->when($filters['start_date'] ?? null, fn ($q, $start) => $q->whereHas('transaction', fn ($trx) => $trx->whereDate('created_at', '>=', $start)))
            ->when($filters['end_date'] ?? null, fn ($q, $end) => $q->whereHas('transaction', fn ($trx) => $trx->whereDate('created_at', '<=', $end)));
    }

    protected function buildRecapAndTotals($soldItems): array
    {
        $totalItems = (int) $soldItems->sum(fn ($item) => (int) ($item->qty ?? 0));
        $totalGross = (int) $soldItems->sum(fn ($item) => (int) ($item->price ?? 0));
        $totalDiscount = (int) $soldItems
            ->pluck('transaction')
            ->filter()
            ->unique('id')
            ->sum(fn ($transaction) => (int) ($transaction->discount ?? 0));
        $totalNet = max(0, $totalGross - $totalDiscount);

        $recapItems = $soldItems
            ->groupBy(fn ($item) => mb_strtolower(trim((string) ($item->product?->title ?? '-'))))
            ->map(function ($items) {
                $firstItem = $items->first();
                $title = trim((string) ($firstItem?->product?->title ?? '-'));

                return [
                    'title' => $title !== '' ? $title : '-',
                    'total_qty' => (int) $items->sum(fn ($item) => (int) ($item->qty ?? 0)),
                    'total_price' => (int) $items->sum(fn ($item) => (int) ($item->price ?? 0)),
                ];
            })
            ->sortBy(fn ($item) => mb_strtolower($item['title']))
            ->values();

        $recapRows = $recapItems->values()->map(function ($item, $index) {
            return [
                $index + 1,
                $item['title'],
                $item['total_qty'],
                $this->formatCurrency($item['total_price']),
            ];
        })->all();

        $footerLines = [
            'Total Barang Terjual: ' . $totalItems,
            'Total Penjualan Kotor (Subtotal): ' . $this->formatCurrency($totalGross),
            'Total Diskon Diberikan: ' . $this->formatCurrency($totalDiscount),
            'Total Pendapatan Bersih: ' . $this->formatCurrency($totalNet),
        ];

        return [
            'recap_rows' => $recapRows,
            'footer_lines' => $footerLines,
        ];
    }

    protected function downloadExcel(
        string $filename,
        array $headers,
        array $rows,
        array $recapHeaders = [],
        array $recapRows = [],
        array $footerLines = []
    ) {
        return response()->streamDownload(function () use ($headers, $rows, $recapHeaders, $recapRows, $footerLines) {
            echo '<meta charset="UTF-8">';
            echo '<h3>Detail Penjualan Produk</h3>';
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
            echo '</tbody></table>';

            if (count($recapHeaders) > 0) {
                echo '<br>';
                echo '<h3>Rekap Penjualan per Produk</h3>';
                echo '<table border="1"><thead><tr>';
                foreach ($recapHeaders as $header) {
                    echo '<th>' . e($header) . '</th>';
                }
                echo '</tr></thead><tbody>';
                foreach ($recapRows as $row) {
                    echo '<tr>';
                    foreach ($row as $cell) {
                        echo '<td>' . e((string) $cell) . '</td>';
                    }
                    echo '</tr>';
                }
                echo '</tbody></table>';
            }

            if (count($footerLines) > 0) {
                echo '<br>';
                echo '<table><tbody>';
                foreach ($footerLines as $line) {
                    echo '<tr><td colspan="' . max(count($recapHeaders), 1) . '"><strong>' . e($line) . '</strong></td></tr>';
                }
                echo '</tbody></table>';
            }
        }, $filename, [
            'Content-Type' => 'application/vnd.ms-excel; charset=UTF-8',
        ]);
    }

    protected function formatCurrency(int $value): string
    {
        return "Rp " . number_format($value, 0, ",", ".");
    }

    protected function buildPeriodLabel(array $filters): string
    {
        $startDate = $filters['start_date'] ?? '-';
        $endDate = $filters['end_date'] ?? '-';

        return 'PERIODE : ' . $startDate . ' s/d ' . $endDate;
    }

    protected function downloadPdf(string $filename, string $title, string $period, array $headers, array $rows, array $footerLines = [], string $orientation = 'portrait', array $columnWidths = [], array $sections = [])
    {
        $resolvedSections = count($sections) > 0
            ? $sections
            : [[
                "title" => "",
                "headers" => $headers,
                "rows" => $rows,
                "footer_lines" => $footerLines,
                "column_widths" => $columnWidths,
            ]];

        $pdfBinary = SimplePdfExport::make($title, $period, $headers, [], $resolvedSections, $orientation);

        return response($pdfBinary, 200, [
            'Content-Type' => 'application/pdf',
            'Content-Disposition' => 'attachment; filename="' . $filename . '"',
        ]);
    }
}
