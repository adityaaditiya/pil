import React, { useState } from "react";
import { Head, router, Link } from "@inertiajs/react";
import { Toaster } from "react-hot-toast";
import Navbar from "@/Components/Landing/Navbar";
import CustomerHealthModal from "@/Components/CustomerHealthModal";
import {
    IconCalendarEvent,
    IconChecklist,
    IconChevronLeft,
    IconChevronRight,
    IconClock,
    IconNotes,
    IconPlayerPlay,
    IconUser,
} from "@tabler/icons-react";

const applyFilters = (filters, options = {}) => {
    router.get(route("user.my-flow"), filters, {
        preserveState: true,
        replace: true,
        ...options,
    });
};

const getPaginationItems = (currentPage, lastPage) => {
    if (lastPage <= 7) {
        return Array.from({ length: lastPage }, (_, i) => i + 1);
    }

    const items = [1];
    if (currentPage > 3) {
        items.push("...");
    }

    const start = Math.max(2, currentPage - 1);
    const end = Math.min(lastPage - 1, currentPage + 1);
    for (let i = start; i <= end; i += 1) {
        items.push(i);
    }

    if (currentPage < lastPage - 2) {
        items.push("...");
    }
    items.push(lastPage);

    return items;
};

const formatDate = (date) => {
    if (!date) return "-";
    const d = new Date(date.replace(' ', 'T')); 
    return new Intl.DateTimeFormat("id-ID", {
        weekday: "long",
        day: "2-digit",
        month: "long",
        year: "numeric",
    }).format(d);
};

const formatTime = (date) => {
    if (!date) return "-";
    const d = new Date(date.replace(' ', 'T'));
    return new Intl.DateTimeFormat("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false
    }).format(d);
};

const sessionStatusStyle = {
    upcoming: "bg-sky-50 text-sky-700",
    ongoing: "bg-amber-50 text-amber-700",
    completed: "bg-emerald-50 text-emerald-700",
};

const indicatorStyle = {
    class: "bg-violet-50 text-violet-700",
    appointment: "bg-rose-50 text-rose-700",
};

const attendanceStyle = {
    pending: "border-slate-200 text-slate-600",
    present: "border-emerald-300 bg-emerald-50 text-emerald-700",
    absent: "border-rose-300 bg-rose-50 text-rose-700",
};

const sessionStatusText = {
    upcoming: "Akan Datang",
    ongoing: "Sedang Berlangsung",
    completed: "Selesai",
};

const attendanceText = {
    pending: "Belum Ditandai",
    present: "Hadir",
    absent: "Tidak Hadir",
};

const updateAttendance = (bookingType, bookingId, attendanceStatus) => {
    router.patch(
        route("user.my-flow.attendance"),
        {
            booking_type: bookingType,
            booking_id: bookingId,
            attendance_status: attendanceStatus,
        },
        {
            preserveScroll: true,
        },
    );
};

export default function MyFlow({ sessions = {}, stats = {}, filters = {}, classTypeOptions = {} }) {
    const [selectedQuestionnaire, setSelectedQuestionnaire] = useState(null);
    const [riskOverrides, setRiskOverrides] = useState({});
    const [recordsCountOverrides, setRecordsCountOverrides] = useState({});

    const sessionList = Array.isArray(sessions) ? sessions : sessions?.data || [];
    const currentPage = Number(sessions?.current_page || 1);
    const lastPage = Number(sessions?.last_page || 1);
    const totalSessions = Number(sessions?.total ?? sessionList.length);
    const fromItem = Number(sessions?.from ?? (sessionList.length > 0 ? 1 : 0));
    const toItem = Number(sessions?.to ?? sessionList.length);
    const paginationItems = getPaginationItems(currentPage, lastPage);

    const getClientRiskLevel = (client) =>
        (client.customer_id && riskOverrides[client.customer_id]) ||
        client.medical_risk_level ||
        "normal";

    const handleFilterChange = (key, value) => {
        applyFilters({
            ...filters,
            [key]: value,
            page: 1,
        });
    };

    const handlePageChange = (page) => {
        if (page < 1 || page > lastPage || page === currentPage) return;
        applyFilters(
            {
                ...filters,
                page,
            },
            {
                preserveScroll: false,
                replace: false,
                onSuccess: () => {
                    window.scrollTo({ top: 0, behavior: "smooth" });
                },
            }
        );
    };

    const resetFilters = () => {
        applyFilters({
            start_date: "",
            end_date: "",
            class_type: "",
            upcoming_only: false,
            page: 1,
        });
    };

    const openQuestionnaire = (client) => {
        setSelectedQuestionnaire({
            customer: {
                id: client.customer_id,
                name: client.name || "-",
                medical_risk_level: getClientRiskLevel(client),
                medical_records_count:
                    (client.customer_id && recordsCountOverrides[client.customer_id]) ??
                    client.medical_records_count ??
                    0,
            },
            answers: client.questionnaire_answers || [],
        });
    };

    const handleRiskLevelUpdated = (customerId, newRiskLevel) => {
        setRiskOverrides((prev) => ({ ...prev, [customerId]: newRiskLevel }));
        setSelectedQuestionnaire((prev) =>
            prev && prev.customer?.id === customerId
                ? { ...prev, customer: { ...prev.customer, medical_risk_level: newRiskLevel } }
                : prev
        );
    };

    const handleRecordsChanged = (customerId, newCount) => {
        setRecordsCountOverrides((prev) => ({ ...prev, [customerId]: newCount }));
    };

    return (
        <>
            <Head title="My Flow" />
            <Toaster position="top-center" />

            <div className="min-h-screen bg-gradient-to-b from-wellness-beige to-white text-wellness-text">
                <Navbar currentKey={null} />

                <section className="mx-auto max-w-6xl px-4 py-10">
                    <div className="mb-8">
                        <h1 className="text-3xl font-bold md:text-4xl">My Flow</h1>
                        <p className="mt-2 text-sm text-wellness-muted">
                            Jadwal Personal Trainer beserta Absensi Peserta
                        </p>
                    </div>

                    <div className="mb-8 grid gap-4 md:grid-cols-3">
                        <article className="rounded-3xl border border-primary-100 bg-white p-5 shadow-sm">
                            <p className="text-sm text-slate-500">Total Jam Mengajar (Minggu Ini)</p>
                            <p className="mt-2 text-2xl font-bold text-slate-800">{stats.week_hours || 0} jam</p>
                        </article>
                        <article className="rounded-3xl border border-primary-100 bg-white p-5 shadow-sm">
                            <p className="text-sm text-slate-500">Total Jam Mengajar (Bulan Ini)</p>
                            <p className="mt-2 text-2xl font-bold text-slate-800">{stats.month_hours || 0} jam</p>
                        </article>
                        <article className="rounded-3xl border border-primary-100 bg-white p-5 shadow-sm">
                            <p className="text-sm text-slate-500">Sisa Sesi Trainer</p>
                            <p className="mt-2 text-2xl font-bold text-slate-800">{stats.remaining_today_sessions || 0} sesi</p>
                        </article>
                    </div>

                    <div className="p-6 mb-6 bg-white border shadow-sm border-slate-200/60 rounded-2xl ring-1 ring-slate-900/5">
                        <div className="grid grid-cols-1 gap-5 md:grid-cols-3 mb-7">
                            <div>
                                <label className="block mb-2 text-xs font-semibold tracking-wider uppercase text-slate-500">
                                    Tanggal Mulai
                                </label>
                                <input
                                    type="date"
                                    value={filters.start_date || ""}
                                    onChange={(event) => handleFilterChange("start_date", event.target.value)}
                                    className="w-full px-4 py-2.5 text-sm transition-all duration-200 border outline-none text-slate-700 bg-slate-50/50 border-slate-200 rounded-xl focus:bg-white focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 hover:border-slate-300"
                                />
                            </div>

                            <div>
                                <label className="block mb-2 text-xs font-semibold tracking-wider uppercase text-slate-500">
                                    Tanggal Akhir
                                </label>
                                <input
                                    type="date"
                                    value={filters.end_date || ""}
                                    onChange={(event) => handleFilterChange("end_date", event.target.value)}
                                    className="w-full px-4 py-2.5 text-sm transition-all duration-200 border outline-none text-slate-700 bg-slate-50/50 border-slate-200 rounded-xl focus:bg-white focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 hover:border-slate-300"
                                />
                            </div>

                            <div>
                                <label className="block mb-2 text-xs font-semibold tracking-wider uppercase text-slate-500">
                                    Jenis Kelas
                                </label>
                                <select
                                    value={filters.class_type || ""}
                                    onChange={(event) => handleFilterChange("class_type", event.target.value)}
                                    disabled={Boolean(filters.upcoming_only)}
                                    className="w-full px-4 py-2.5 text-sm transition-all duration-200 border outline-none text-slate-700 bg-slate-50/50 border-slate-200 rounded-xl focus:bg-white focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 hover:border-slate-300 disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed"
                                >
                                    <option value="">Semua Jenis</option>
                                    {classTypeOptions.appointment && <option value="appointment">Appointment</option>}
                                    {classTypeOptions.timetable && <option value="timetable">Fixed Timetable</option>}
                                </select>
                            </div>
                        </div>

                        <div className="flex flex-col items-center justify-between pt-5 border-t sm:flex-row border-slate-100 gap-4">
                            <label className="flex items-center gap-3 cursor-pointer group">
                                <div className="relative flex items-center justify-center">
                                    <input
                                        type="checkbox"
                                        checked={Boolean(filters.upcoming_only)}
                                        onChange={(event) => handleFilterChange("upcoming_only", event.target.checked)}
                                        className="w-5 h-5 transition-all bg-white rounded cursor-pointer border-slate-300 text-primary-600 focus:ring-primary-500 focus:ring-offset-0"
                                    />
                                </div>
                                <span className="text-sm font-medium transition-colors text-slate-600 group-hover:text-slate-900">
                                    Tampilkan hanya Sesi Akan Datang
                                </span>
                            </label>

                            <button
                                type="button"
                                onClick={resetFilters}
                                className="flex items-center justify-center w-full px-5 py-2.5 text-sm font-semibold transition-all duration-200 bg-white border shadow-sm sm:w-auto text-slate-600 border-slate-200 rounded-xl hover:bg-slate-50 hover:text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-200"
                            >
                                <svg className="w-4 h-4 mr-2 opacity-70" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"></path>
                                </svg>
                                Reset Filter
                            </button>
                        </div>
                    </div>

                    {sessionList.length === 0 ? (
                        <div className="rounded-3xl border border-primary-100 bg-white p-8 text-center shadow-sm">
                            <p className="font-semibold text-slate-700">Belum ada jadwal.</p>
                        </div>
                    ) : (
                        <>
                            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm text-slate-500">
                                <p>
                                    Menampilkan{" "}
                                    <span className="font-semibold text-slate-700">{fromItem}</span>
                                    –
                                    <span className="font-semibold text-slate-700">{toItem}</span>{" "}
                                    dari{" "}
                                    <span className="font-semibold text-slate-700">{totalSessions}</span>{" "}
                                    sesi
                                </p>
                                {lastPage > 1 && (
                                    <p className="font-medium text-slate-600">
                                        Halaman {currentPage} dari {lastPage}
                                    </p>
                                )}
                            </div>

                            <div className="grid gap-5">
                                {sessionList.map((session) => (
                                <article key={`${session.session_type}-${session.id}`} className="rounded-3xl border border-primary-100 bg-white p-6 shadow-sm">
                                    <div className="mb-4 flex flex-wrap items-center gap-2">
                                        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${indicatorStyle[session.indicator] || indicatorStyle.class}`}>
                                            {session.indicator === "appointment" ? "Appointment" : "Timetable"}
                                        </span>
                                        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${sessionStatusStyle[session.session_status] || sessionStatusStyle.upcoming}`}>
                                            {sessionStatusText[session.session_status] || "Akan Datang"}
                                        </span>
                                    </div>

                                    <h2 className="text-xl font-semibold text-slate-800">{session.title}</h2>

                                    <div className="mt-4 grid gap-3 text-sm text-slate-600 sm:grid-cols-2 lg:grid-cols-4">
                                        <p className="inline-flex items-center gap-2">
                                            <IconCalendarEvent size={16} />
                                            {formatDate(session.start_at)}
                                        </p>
                                        <p className="inline-flex items-center gap-2">
                                            <IconClock size={16} />
                                            {formatTime(session.start_at)} - {formatTime(session.end_at)} WIB
                                        </p>
                                        <p className="inline-flex items-center gap-2">
                                            <IconPlayerPlay size={16} />
                                            Durasi: {session.duration_minutes || 0} menit
                                        </p>
                                        {session.session_type === "timetable" && (
                                            <p className="inline-flex items-center gap-2">
                                                <IconChecklist size={16} />
                                                Peserta: {(session.clients || []).length}
                                            </p>
                                        )}
                                    </div>

                                    <div className="mt-6">
                                        <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">Daftar Peserta</h3>
                                        {session.clients?.length ? (
                                            <div className="space-y-3">
                                                {session.clients.map((client) => (
                                                    <div key={client.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 px-4 py-3">
                                                        <div className="grid grid-cols-1 gap-1">
                                                            <p className="inline-flex items-center gap-2 font-medium text-slate-800">
                                                                <IconUser size={16} />
                                                                {client.name}
                                                            {/* Status Kehadiran */}
                                                            {/* <span className={`rounded-full border px-3 py-0.9 text-xs font-semibold ${attendanceStyle[client.attendance_status] || attendanceStyle.pending}`}>
                                                                {attendanceText[client.attendance_status] || attendanceText.pending}
                                                            </span> */}
                                                            </p>
                                                            <span className="text-xs text-slate-500">Status Booking: {client.booking_status || "-"}</span>
                                                        </div>
                                                        {/* Status Kehadiran */}
                                                        <div className="flex flex-wrap items-center gap-2">

                                                            {/* ============================== */}
                                                            {/* <button
                                                                type="button"
                                                                onClick={() => updateAttendance(session.session_type, client.id, "present")}
                                                                className="rounded-full border border-emerald-200 px-3 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-50"
                                                            >
                                                                Hadir
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() => updateAttendance(session.session_type, client.id, "absent")}
                                                                className="rounded-full border border-rose-200 px-3 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                                                            >
                                                                Tidak Hadir
                                                            </button> */}
                                                            {/* ============================== */}

                                                            <button
                                                                type="button"
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    openQuestionnaire(client);
                                                                }}
                                                                title="Kuesioner & Rekam Medis"
                                                                aria-label="Kuesioner & Rekam Medis"
                                                                className={`group relative inline-flex h-11 w-11 md:h-auto md:w-auto shrink-0 cursor-pointer items-center justify-center rounded-xl border p-0 md:px-3.5 md:py-2 text-xs font-semibold shadow-sm transition-all duration-150 ease-out active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40 focus-visible:ring-offset-2 ${
                                                                    getClientRiskLevel(client) === "high"
                                                                        ? "border-rose-200 bg-rose-50/90 text-rose-700 hover:border-rose-300 hover:bg-rose-100 hover:text-rose-800"
                                                                        : getClientRiskLevel(client) === "medium"
                                                                          ? "border-amber-200 bg-amber-50/90 text-amber-800 hover:border-amber-300 hover:bg-amber-100 hover:text-amber-900"
                                                                          : "border-primary-200/80 bg-primary-50/80 text-primary-700 hover:border-primary-300 hover:bg-primary-100 hover:text-primary-800"
                                                                }`}
                                                            >
                                                                <span className="inline-flex items-center gap-1.5">
                                                                    <IconNotes
                                                                        size={18}
                                                                        strokeWidth={1.85}
                                                                        className="md:h-4 md:w-4 transition-transform duration-150 group-hover:scale-105"
                                                                    />
                                                                    <span className="hidden md:inline whitespace-nowrap">
                                                                        Kuesioner &amp; Rekam Medis
                                                                    </span>
                                                                </span>
                                                                {(() => {
                                                                    const riskLevel = getClientRiskLevel(client);
                                                                    const hasQuestionnaire =
                                                                        Array.isArray(client.questionnaire_answers) &&
                                                                        client.questionnaire_answers.some(
                                                                            (item) => String(item?.answer ?? "").trim() !== ""
                                                                        );
                                                                    const showMedicalDot =
                                                                        riskLevel === "high" || riskLevel === "medium";
                                                                    const showQuestionnaireWarningDot = !hasQuestionnaire;

                                                                    if (!showMedicalDot && !showQuestionnaireWarningDot) {
                                                                        return null;
                                                                    }

                                                                    return (
                                                                        <span className="absolute -top-1.5 -right-1.5 flex items-center gap-1">
                                                                            {showQuestionnaireWarningDot && (
                                                                                <span
                                                                                    title="Belum mengisi kuesioner"
                                                                                    aria-label="Belum mengisi kuesioner"
                                                                                    className="h-2.5 w-2.5 rounded-full bg-warning-500 ring-2 ring-white"
                                                                                />
                                                                            )}
                                                                            {riskLevel === "high" && (
                                                                                <span
                                                                                    title="Risiko Tinggi"
                                                                                    aria-label="Risiko Tinggi"
                                                                                    className="h-2.5 w-2.5 rounded-full bg-red-500 ring-2 ring-white"
                                                                                />
                                                                            )}
                                                                            {riskLevel === "medium" && (
                                                                                <span
                                                                                    title="Perlu Penanganan"
                                                                                    aria-label="Perlu Penanganan"
                                                                                    className="h-2.5 w-2.5 rounded-full bg-amber-400 ring-2 ring-white"
                                                                                />
                                                                            )}
                                                                        </span>
                                                                    );
                                                                })()}
                                                            </button>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        ) : (
                                            <p className="text-sm text-slate-500">Belum ada peserta pada sesi ini.</p>
                                        )}
                                    </div>
                                </article>
                            ))}
                            </div>

                            {lastPage > 1 && (
                                <nav
    aria-label="Navigasi halaman jadwal"
    className="mt-8 flex items-center justify-center rounded-2xl border border-primary-100 bg-white px-2.5 py-3 shadow-sm sm:justify-between sm:px-4 sm:py-3.5"
>
    <p className="hidden text-xs text-slate-500 sm:block sm:text-sm">
        Menampilkan{" "}
        <span className="font-semibold text-slate-800">
            {fromItem}–{toItem}
        </span>{" "}
        dari{" "}
        <span className="font-semibold text-slate-800">
            {totalSessions}
        </span>{" "}
        sesi
    </p>

    <div className="flex max-w-full items-center gap-1 overflow-x-auto py-0.5 sm:gap-1.5">
        <button
            type="button"
            onClick={() => handlePageChange(currentPage - 1)}
            disabled={currentPage <= 1}
            aria-label="Halaman sebelumnya"
            className="inline-flex h-9 shrink-0 cursor-pointer items-center justify-center gap-1 rounded-xl border border-primary-200/80 bg-white px-2.5 text-xs font-semibold text-slate-700 whitespace-nowrap transition-all duration-150 hover:border-primary-300 hover:bg-primary-50 hover:text-primary-800 active:scale-95 disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-50 disabled:text-slate-400 sm:h-10 sm:px-3"
        >
            <IconChevronLeft size={15} className="shrink-0" />
            <span>Sebelumnya</span>
        </button>

        <div className="flex items-center gap-1">
            {paginationItems.map((item, idx) =>
                item === "..." ? (
                    <span
                        key={`ellipsis-${idx}`}
                        className="inline-flex h-9 w-6 shrink-0 items-center justify-center text-xs font-semibold text-slate-400 sm:h-10 sm:w-8"
                    >
                        …
                    </span>
                ) : (
                    <button
                        key={item}
                        type="button"
                        onClick={() => handlePageChange(item)}
                        aria-current={item === currentPage ? "page" : undefined}
                        className={`inline-flex h-9 min-w-[32px] shrink-0 cursor-pointer items-center justify-center rounded-xl px-2 text-xs font-semibold whitespace-nowrap transition-all duration-150 active:scale-95 sm:h-10 sm:min-w-[40px] sm:px-2.5 ${
                            item === currentPage
                                ? "bg-primary-600 text-white shadow-sm shadow-primary-600/30"
                                : "border border-transparent text-slate-600 hover:border-primary-200 hover:bg-primary-50 hover:text-primary-800"
                        }`}
                    >
                        {item}
                    </button>
                )
            )}
        </div>

        <button
            type="button"
            onClick={() => handlePageChange(currentPage + 1)}
            disabled={currentPage >= lastPage}
            aria-label="Halaman berikutnya"
            className="inline-flex h-9 shrink-0 cursor-pointer items-center justify-center gap-1 rounded-xl border border-primary-200/80 bg-white px-2.5 text-xs font-semibold text-slate-700 whitespace-nowrap transition-all duration-150 hover:border-primary-300 hover:bg-primary-50 hover:text-primary-800 active:scale-95 disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-50 disabled:text-slate-400 sm:h-10 sm:px-3"
        >
            <span>Berikutnya</span>
            <IconChevronRight size={15} className="shrink-0" />
        </button>
    </div>
</nav>
                            )}
                        </>
                    )}
                </section>
            </div>

            <CustomerHealthModal
                customer={selectedQuestionnaire?.customer || null}
                mode="trainer"
                initialTab="questionnaire"
                trainerAnswers={selectedQuestionnaire?.answers || []}
                onClose={() => setSelectedQuestionnaire(null)}
                onRiskLevelUpdated={handleRiskLevelUpdated}
                onRecordsChanged={handleRecordsChanged}
            />
        </>
    );
}