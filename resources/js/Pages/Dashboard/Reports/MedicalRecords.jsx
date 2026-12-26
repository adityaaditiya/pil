import React, { useEffect, useState } from "react";
import { Head, router, usePage } from "@inertiajs/react";
import DashboardLayout from "@/Layouts/DashboardLayout";
import Pagination from "@/Components/Dashboard/Pagination";
import CustomerHealthModal, {
    PROGRESS_STATUS_LABELS,
    PROGRESS_STATUS_OPTIONS,
    PROGRESS_STATUS_STYLES,
} from "@/Components/CustomerHealthModal";
import {
    IconAlertTriangle,
    IconClipboardHeart,
    IconDatabaseOff,
    IconEye,
    IconFileSpreadsheet,
    IconFileTypePdf,
    IconFilter,
    IconHeartbeat,
    IconProgressCheck,
    IconSearch,
    IconStethoscope,
    IconX,
} from "@tabler/icons-react";

const SummaryCard = ({ icon, title, value, description, gradient }) => (
    <div
        className={`relative overflow-hidden rounded-2xl p-5 bg-gradient-to-br ${gradient} text-white shadow-lg`}
    >
        <div className="absolute top-0 right-0 w-24 h-24 opacity-20">
            {React.cloneElement(icon, {
                size: 96,
                strokeWidth: 0.5,
                className: "transform translate-x-4 -translate-y-4",
            })}
        </div>
        <div className="relative z-10">
            <div className="flex items-center gap-2 mb-2">
                <div className="p-2 rounded-xl bg-white/20">
                    {React.cloneElement(icon, { size: 18 })}
                </div>
                <span className="text-sm font-medium opacity-90">{title}</span>
            </div>
            <p className="text-2xl font-bold">{value}</p>
            <p className="text-sm opacity-80 mt-1">{description}</p>
        </div>
    </div>
);

const defaultFilterState = {
    start_date: "",
    end_date: "",
    trainer_id: "",
    progress_status: "",
    search: "",
};

const castFilterString = (value) => (typeof value === "number" ? String(value) : value ?? "");

const MedicalRecords = ({ records, summary, trainers = [], filters }) => {
    const { auth } = usePage().props;
    const canViewMedicalDetail = Boolean(
        auth?.super || auth?.permissions?.["medical-records-access"]
    );
    const [showFilters, setShowFilters] = useState(false);
    const [selectedCustomer, setSelectedCustomer] = useState(null);
    const [filterData, setFilterData] = useState({
        ...defaultFilterState,
        start_date: castFilterString(filters?.start_date),
        end_date: castFilterString(filters?.end_date),
        trainer_id: castFilterString(filters?.trainer_id),
        progress_status: castFilterString(filters?.progress_status),
        search: castFilterString(filters?.search),
    });

    useEffect(() => {
        setFilterData({
            ...defaultFilterState,
            start_date: castFilterString(filters?.start_date),
            end_date: castFilterString(filters?.end_date),
            trainer_id: castFilterString(filters?.trainer_id),
            progress_status: castFilterString(filters?.progress_status),
            search: castFilterString(filters?.search),
        });
    }, [filters]);

    const handleChange = (field, value) =>
        setFilterData((prev) => ({ ...prev, [field]: value }));

    const applyFilters = (e) => {
        e.preventDefault();
        router.get(route("reports.medical-records.index"), filterData, {
            preserveScroll: true,
            preserveState: true,
        });
        setShowFilters(false);
    };

    const resetFilters = () => {
        setFilterData(defaultFilterState);
        router.get(route("reports.medical-records.index"), defaultFilterState, {
            preserveScroll: true,
            preserveState: true,
            replace: true,
        });
    };

    const tableRows = records?.data ?? [];
    const paginationLinks = records?.links ?? [];
    const currentPage = records?.current_page ?? 1;
    const perPage = records?.per_page ? Number(records?.per_page) : tableRows.length || 1;

    const hasActiveFilters = Boolean(
        filterData.start_date ||
            filterData.end_date ||
            filterData.trainer_id ||
            filterData.progress_status ||
            filterData.search
    );

    const safeSummary = {
        total_records: summary?.total_records ?? 0,
        unique_customers: summary?.unique_customers ?? 0,
        needs_attention: summary?.needs_attention ?? 0,
        in_progress: summary?.in_progress ?? 0,
        improving_or_recovered: summary?.improving_or_recovered ?? 0,
    };

    const summaryCards = [
        {
            title: "Total Catatan",
            value: safeSummary.total_records.toLocaleString("id-ID"),
            description: `Dari ${safeSummary.unique_customers.toLocaleString("id-ID")} pelanggan`,
            icon: <IconClipboardHeart />,
            gradient: "from-primary-500 to-primary-700",
        },
        {
            title: "Perlu Pantauan",
            value: safeSummary.needs_attention.toLocaleString("id-ID"),
            description: "Pelanggan berstatus perlu pantauan",
            icon: <IconAlertTriangle />,
            gradient: "from-warning-600 to-warning-800",
        },
        {
            title: "Dalam Penanganan",
            value: safeSummary.in_progress.toLocaleString("id-ID"),
            description: "Pelanggan dalam penanganan",
            icon: <IconStethoscope />,
            gradient: "from-accent-500 to-accent-700",
        },
        {
            title: "Membaik / Pulih",
            value: safeSummary.improving_or_recovered.toLocaleString("id-ID"),
            description: "Pelanggan membaik / pulih",
            icon: <IconProgressCheck />,
            gradient: "from-warning-500 to-warning-600",
        },
    ];

    const syncReportData = () => {
        router.reload({
            only: ["records", "summary"],
            preserveScroll: true,
            preserveState: true,
        });
    };

    const handleRiskLevelUpdated = (customerId, newRiskLevel) => {
        setSelectedCustomer((prev) =>
            prev && prev.id === customerId ? { ...prev, medical_risk_level: newRiskLevel } : prev
        );
        syncReportData();
    };

    return (
        <>
            <Head title="Laporan Rekam Medis" />

            <div className="space-y-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                    <div>
                        <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                            <IconHeartbeat size={28} className="text-primary-500" />
                            Laporan Rekam Medis
                        </h1>
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                            Modul data riwayat medis dan progres pelanggan
                        </p>
                    </div>
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={() => setShowFilters(!showFilters)}
                            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border text-sm font-medium transition-colors ${
                                showFilters || hasActiveFilters
                                    ? "bg-primary-50 border-primary-200 text-primary-700 dark:bg-primary-950/50 dark:border-primary-800 dark:text-primary-400"
                                    : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50 dark:bg-slate-900 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                            }`}
                        >
                            <IconFilter size={18} />
                            <span>Filter</span>
                            {hasActiveFilters && (
                                <span className="w-2 h-2 rounded-full bg-primary-500"></span>
                            )}
                        </button>
                    </div>
                </div>

                {/* Summary Cards */}
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    {summaryCards.map((card) => (
                        <SummaryCard key={card.title} {...card} />
                    ))}
                </div>

                {/* Panel Filter */}
                {showFilters && (
                    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 animate-slide-up">
                        <form onSubmit={applyFilters}>
                            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                                        Tanggal Dari
                                    </label>
                                    <input
                                        type="date"
                                        value={filterData.start_date}
                                        onChange={(e) => handleChange("start_date", e.target.value)}
                                        className="w-full h-11 px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                                        Tanggal Sampai
                                    </label>
                                    <input
                                        type="date"
                                        value={filterData.end_date}
                                        onChange={(e) => handleChange("end_date", e.target.value)}
                                        className="w-full h-11 px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                                        Trainer / Coach
                                    </label>
                                    <select
                                        value={filterData.trainer_id}
                                        onChange={(e) => handleChange("trainer_id", e.target.value)}
                                        className="w-full h-11 px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all"
                                    >
                                        <option value="">Semua Trainer</option>
                                        {(trainers ?? []).map((trainer) => (
                                            <option key={trainer.id} value={trainer.id}>
                                                {trainer.name}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                                        Status Progres
                                    </label>
                                    <select
                                        value={filterData.progress_status}
                                        onChange={(e) => handleChange("progress_status", e.target.value)}
                                        className="w-full h-11 px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all"
                                    >
                                        <option value="">Semua Status</option>
                                        {PROGRESS_STATUS_OPTIONS.map((option) => (
                                            <option key={option.value} value={option.value}>
                                                {option.label}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                                        Pencarian
                                    </label>
                                    <input
                                        type="text"
                                        placeholder="Nama pelanggan, keluhan..."
                                        value={filterData.search}
                                        onChange={(e) => handleChange("search", e.target.value)}
                                        className="w-full h-11 px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all"
                                    />
                                </div>
                            </div>
                            <div className="flex justify-end gap-2 mt-4">
                                {hasActiveFilters && (
                                    <button
                                        type="button"
                                        onClick={resetFilters}
                                        title="Reset Filter"
                                        className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                                    >
                                        <IconX size={18} />
                                    </button>
                                )}
                                <button
                                    type="submit"
                                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-primary-500 hover:bg-primary-600 text-white font-medium transition-colors"
                                >
                                    <IconSearch size={18} />
                                    Terapkan
                                </button>
                            </div>
                        </form>
                    </div>
                )}

                {/* Tabel Data */}
                {tableRows.length > 0 ? (
                    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead>
                                    <tr className="border-b border-slate-100 dark:border-slate-800">
                                        <th className="px-4 py-4 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase">
                                            No
                                        </th>
                                        <th className="px-4 py-4 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase">
                                            Tanggal
                                        </th>
                                        <th className="px-4 py-4 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase">
                                            Pelanggan
                                        </th>
                                        <th className="px-4 py-4 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase">
                                            Trainer
                                        </th>
                                        <th className="px-4 py-4 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase">
                                            Keluhan / Kondisi
                                        </th>
                                        <th className="px-4 py-4 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase">
                                            Penanganan
                                        </th>
                                        <th className="px-4 py-4 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase">
                                            Status Progres
                                        </th>
                                        {canViewMedicalDetail && (
                                            <th className="px-4 py-4 text-center text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase">
                                                Aksi
                                            </th>
                                        )}
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                    {tableRows.map((item, i) => (
                                        <tr
                                            key={item.id}
                                            className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                                        >
                                            <td className="px-4 py-4 text-sm text-slate-600 dark:text-slate-400">
                                                {i + 1 + (currentPage - 1) * perPage}
                                            </td>
                                            <td className="px-4 py-4 text-sm text-slate-600 dark:text-slate-400 whitespace-nowrap">
                                                {item.recorded_at_formatted}
                                            </td>
                                            <td className="px-4 py-4 text-sm">
                                                <div className="flex items-center gap-2">
                                                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                                                        {item.customer?.name || "-"}
                                                    </span>
                                                    {item.customer?.medical_risk_level === "high" && (
                                                        <span
                                                            title="Risiko Tinggi"
                                                            className="w-2.5 h-2.5 rounded-full bg-red-500 flex-shrink-0"
                                                        />
                                                    )}
                                                    {item.customer?.medical_risk_level === "medium" && (
                                                        <span
                                                            title="Perlu Penanganan"
                                                            className="w-2.5 h-2.5 rounded-full bg-amber-400 flex-shrink-0"
                                                        />
                                                    )}
                                                </div>
                                                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                                    {[item.customer?.no_telp, item.customer?.email]
                                                        .filter(Boolean)
                                                        .join(" • ") || "-"}
                                                </p>
                                            </td>
                                            <td className="px-4 py-4 text-sm text-slate-600 dark:text-slate-400 whitespace-nowrap">
                                                {item.trainer_name || "-"}
                                            </td>
                                            <td className="px-4 py-4 text-sm font-medium text-slate-800 dark:text-slate-200 max-w-xs">
                                                <p className="line-clamp-2">{item.condition}</p>
                                            </td>
                                            <td className="px-4 py-4 text-sm text-slate-600 dark:text-slate-400 max-w-sm">
                                                <p className="line-clamp-2 whitespace-pre-wrap">
                                                    {item.treatment_note}
                                                </p>
                                            </td>
                                            <td className="px-4 py-4 text-sm whitespace-nowrap">
                                                <span
                                                    className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold border ${
                                                        PROGRESS_STATUS_STYLES[item.progress_status] ||
                                                        PROGRESS_STATUS_STYLES.in_progress
                                                    }`}
                                                >
                                                    {PROGRESS_STATUS_LABELS[item.progress_status] ||
                                                        item.progress_status_label ||
                                                        item.progress_status}
                                                </span>
                                            </td>
                                            {canViewMedicalDetail && (
                                                <td className="px-4 py-4 text-center whitespace-nowrap">
                                                    {item.customer && (
                                                        <button
                                                            type="button"
                                                            onClick={() => setSelectedCustomer(item.customer)}
                                                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary-50 text-primary-700 hover:bg-primary-100 border border-primary-200 dark:bg-primary-950/50 dark:text-primary-300 dark:border-primary-800 dark:hover:bg-primary-900/50 text-xs font-semibold transition-colors"
                                                        >
                                                            <IconEye size={15} />
                                                            Detail
                                                        </button>
                                                    )}
                                                </td>
                                            )}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                ) : (
                    <div className="flex flex-col items-center justify-center py-16 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
                        <div className="w-16 h-16 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-4">
                            <IconDatabaseOff size={32} className="text-slate-400" />
                        </div>
                        <h3 className="text-lg font-medium text-slate-800 dark:text-slate-200 mb-1">
                            Tidak Ada Data
                        </h3>
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                            Tidak ada catatan rekam medis sesuai filter.
                        </p>
                    </div>
                )}

                {/* Tombol Export di pojok kanan bawah tabel */}
                <div className="flex justify-end gap-2 mt-4">
                    <a
                        href={route("reports.medical-records.export-pdf", filterData)}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-red-500 hover:bg-red-600 text-white text-sm font-medium transition-colors"
                    >
                        <IconFileTypePdf size={18} />
                        Export PDF
                    </a>
                    <a
                        href={route("reports.medical-records.export", filterData)}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-sm font-medium transition-colors"
                    >
                        <IconFileSpreadsheet size={18} />
                        Export Excel
                    </a>
                </div>

                {paginationLinks.length > 3 && <Pagination links={paginationLinks} />}
            </div>

            {/* Modal Detail Langsung ke Tab Rekam Medis & Catatan Sesi */}
            <CustomerHealthModal
                customer={selectedCustomer}
                mode="dashboard"
                initialTab="medical"
                onClose={() => setSelectedCustomer(null)}
                onRiskLevelUpdated={handleRiskLevelUpdated}
                onRecordsChanged={syncReportData}
            />
        </>
    );
};

MedicalRecords.layout = (page) => <DashboardLayout children={page} />;

export default MedicalRecords;
