import React, { useEffect, useState } from "react";
import { Link, usePage } from "@inertiajs/react";
import axios from "axios";
import toast from "react-hot-toast";
import Swal from "sweetalert2";
import {
    IconX,
    IconLoader2,
    IconFileTypePdf,
    IconPencilCog,
    IconPlus,
    IconTrash,
    IconCalendar,
    IconUser,
    IconClipboardText,
    IconHeartbeat,
    IconChevronDown,
    IconChevronUp,
} from "@tabler/icons-react";

export const PROGRESS_STATUS_OPTIONS = [
    { value: "new", label: "Perlu Pantauan" },
    { value: "in_progress", label: "Dalam Penanganan" },
    { value: "improving", label: "Membaik" },
    { value: "recovered", label: "Pulih / Normal" },
];

export const PROGRESS_STATUS_STYLES = {
    new: "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800",
    in_progress:
        "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800",
    improving:
        "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-800",
    recovered:
        "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800",
};

export const PROGRESS_STATUS_LABELS = {
    new: "Perlu Pantauan",
    in_progress: "Dalam Penanganan",
    improving: "Membaik",
    recovered: "Pulih / Normal",
};

export const RISK_LEVEL_OPTIONS = [
    { value: "normal", label: "Normal" },
    { value: "medium", label: "Perlu Penanganan" },
    { value: "high", label: "Risiko Tinggi" },
];

const getTodayDateString = () => {
    const now = new Date();
    const offset = now.getTimezoneOffset();
    const local = new Date(now.getTime() - offset * 60 * 1000);
    return local.toISOString().split("T")[0];
};

export default function CustomerHealthModal({
    customer,
    mode = "dashboard",
    initialTab = "questionnaire",
    trainerAnswers = null,
    onClose,
    onRiskLevelUpdated,
    onRecordsChanged,
}) {
    const { auth } = usePage().props;
    const userPermissions = auth?.permissions || {};
    const isSuperAdmin = Boolean(auth?.super);
    const canAccessMedicalTab =
        mode === "trainer" ||
        isSuperAdmin ||
        Boolean(userPermissions["medical-records-access"]);

    const [activeTab, setActiveTab] = useState(
        canAccessMedicalTab ? initialTab : "questionnaire"
    );

    // Tab 1: Questionnaire (dashboard mode)
    const [questionnaireData, setQuestionnaireData] = useState(null);
    const [isLoadingQuestionnaire, setIsLoadingQuestionnaire] = useState(false);

    // Tab 2: Medical Records
    const [medicalRecords, setMedicalRecords] = useState([]);
    const [isLoadingMedical, setIsLoadingMedical] = useState(false);
    const [trainers, setTrainers] = useState([]);
    const [isTrainerOnly, setIsTrainerOnly] = useState(false);
    const [currentTrainerId, setCurrentTrainerId] = useState("");
    const [currentTrainerName, setCurrentTrainerName] = useState("");
    const [canCreate, setCanCreate] = useState(false);
    const [canEdit, setCanEdit] = useState(false);
    const [canDelete, setCanDelete] = useState(false);
    const [riskLevel, setRiskLevel] = useState(customer?.medical_risk_level || "normal");
    const [isSavingRisk, setIsSavingRisk] = useState(false);

    // Add Form state
    const [showAddForm, setShowAddForm] = useState(true);
    const [isSubmittingRecord, setIsSubmittingRecord] = useState(false);
    const [formErrors, setFormErrors] = useState({});
    const [formData, setFormData] = useState({
        recorded_at: getTodayDateString(),
        trainer_id: "",
        condition: "",
        progress_status: "in_progress",
        treatment_note: "",
    });

    useEffect(() => {
        if (!customer) return;

        setActiveTab(canAccessMedicalTab ? initialTab : "questionnaire");
        setRiskLevel(customer.medical_risk_level || "normal");
        setQuestionnaireData(null);
        setMedicalRecords([]);
        setCanCreate(false);
        setCanEdit(false);
        setCanDelete(false);
        setFormErrors({});
        setShowAddForm(true);
        setFormData({
            recorded_at: getTodayDateString(),
            trainer_id: "",
            condition: "",
            progress_status: "in_progress",
            treatment_note: "",
        });

        let cancelled = false;

        // Fetch medical records
        if (customer.id && canAccessMedicalTab) {
            setIsLoadingMedical(true);
            axios
                .get(route("customers.medical-records.index", customer.id))
                .then((res) => {
                    if (cancelled) return;
                    const data = res.data;
                    setMedicalRecords(data.records || []);
                    setTrainers(data.trainers || []);
                    setIsTrainerOnly(Boolean(data.is_trainer));
                    setCurrentTrainerId(data.current_trainer_id ? String(data.current_trainer_id) : "");
                    setCurrentTrainerName(data.current_trainer_name || "");
                    setCanCreate(Boolean(data.can_create));
                    setCanEdit(Boolean(data.can_edit));
                    setCanDelete(Boolean(data.can_delete));
                    if (data.customer?.medical_risk_level) {
                        setRiskLevel(data.customer.medical_risk_level);
                    }
                    if (data.is_trainer && data.current_trainer_id) {
                        setFormData((prev) => ({
                            ...prev,
                            trainer_id: String(data.current_trainer_id),
                        }));
                    }
                })
                .catch((err) => {
                    if (!cancelled) {
                        console.error("Gagal memuat rekam medis:", err);
                    }
                })
                .finally(() => {
                    if (!cancelled) setIsLoadingMedical(false);
                });
        }

        // Fetch questionnaire data for dashboard mode
        if (mode === "dashboard" && customer.id) {
            setIsLoadingQuestionnaire(true);
            axios
                .get(route("customers.questionnaire.show", customer.id))
                .then((res) => {
                    if (!cancelled) {
                        setQuestionnaireData(res.data);
                    }
                })
                .catch((err) => {
                    if (!cancelled) {
                        console.error("Gagal memuat data kuesioner:", err);
                    }
                })
                .finally(() => {
                    if (!cancelled) setIsLoadingQuestionnaire(false);
                });
        }

        return () => {
            cancelled = true;
        };
    }, [customer?.id, initialTab, mode, canAccessMedicalTab]);

    // Close on ESC
    useEffect(() => {
        if (!customer) return;

        const handleKeyDown = (event) => {
            if (event.key === "Escape") {
                onClose?.();
            }
        };

        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [customer, onClose]);

    if (!customer) return null;

    const handleRiskLevelChange = async (newLevel) => {
        const previousLevel = riskLevel;
        setRiskLevel(newLevel);
        setIsSavingRisk(true);

        try {
            const res = await axios.patch(route("customers.risk-level.update", customer.id), {
                medical_risk_level: newLevel,
            });
            toast.success(res.data?.message || "Status risiko berhasil diperbarui.");
            onRiskLevelUpdated?.(customer.id, newLevel);
        } catch (error) {
            setRiskLevel(previousLevel);
            toast.error("Gagal memperbarui status risiko.");
        } finally {
            setIsSavingRisk(false);
        }
    };

    const handleSubmitRecord = async (e) => {
        e.preventDefault();
        setFormErrors({});
        setIsSubmittingRecord(true);

        try {
            const payload = {
                recorded_at: formData.recorded_at,
                trainer_id: isTrainerOnly
                    ? currentTrainerId || null
                    : formData.trainer_id
                      ? Number(formData.trainer_id)
                      : null,
                condition: formData.condition,
                progress_status: formData.progress_status,
                treatment_note: formData.treatment_note,
            };

            const res = await axios.post(route("customers.medical-records.store", customer.id), payload);
            const newRecord = res.data?.record;
            const updatedRiskLevel = res.data?.medical_risk_level;

            if (updatedRiskLevel && (updatedRiskLevel !== riskLevel || payload.progress_status === "recovered")) {
                setRiskLevel(updatedRiskLevel);
                onRiskLevelUpdated?.(customer.id, updatedRiskLevel);
            }

            if (newRecord) {
                const updatedRecords = [newRecord, ...medicalRecords].sort((a, b) => {
                    const dateDiff = (b.recorded_at || "").localeCompare(a.recorded_at || "");
                    if (dateDiff !== 0) return dateDiff;
                    return (b.id || 0) - (a.id || 0);
                });
                setMedicalRecords(updatedRecords);
                onRecordsChanged?.(customer.id, updatedRecords.length);
            }

            setFormData({
                recorded_at: getTodayDateString(),
                trainer_id: isTrainerOnly ? currentTrainerId : "",
                condition: "",
                progress_status: "in_progress",
                treatment_note: "",
            });

            toast.success(res.data?.message || "Catatan medis berhasil disimpan.");
        } catch (error) {
            if (error.response?.status === 422 && error.response.data?.errors) {
                setFormErrors(error.response.data.errors);
            } else {
                toast.error("Gagal menyimpan catatan medis.");
            }
        } finally {
            setIsSubmittingRecord(false);
        }
    };

    const handleDeleteRecord = async (record) => {
        const result = await Swal.fire({
            title: "Hapus Catatan Medis?",
            text: `Catatan keluhan "${record.condition}" pada ${record.recorded_at_formatted} akan dihapus permanen.`,
            icon: "warning",
            showCancelButton: true,
            confirmButtonColor: "#dc2626",
            cancelButtonColor: "#64748b",
            confirmButtonText: "Ya, Hapus",
            cancelButtonText: "Batal",
        });

        if (!result.isConfirmed) return;

        try {
            await axios.delete(route("medical-records.destroy", record.id));
            const updatedRecords = medicalRecords.filter((item) => item.id !== record.id);
            setMedicalRecords(updatedRecords);
            onRecordsChanged?.(customer.id, updatedRecords.length);
            toast.success("Catatan medis berhasil dihapus.");
        } catch (error) {
            toast.error("Gagal menghapus catatan medis.");
        }
    };

    const customerEmail = customer.email || customer.user?.email || null;
    const customerPhone = customer.no_telp || null;
    const recordsCount = isLoadingMedical
        ? (customer.medical_records_count ?? medicalRecords.length)
        : medicalRecords.length;

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4"
            onClick={onClose}
        >
            <div
                className="flex flex-col max-h-[90vh] w-full max-w-2xl rounded-2xl bg-white dark:bg-slate-900 shadow-2xl overflow-hidden border border-slate-200 dark:border-slate-800 animate-in fade-in zoom-in-95 duration-200"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Header Modal */}
                <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30">
                    <div>
                        <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100">
                            {mode === "trainer"
                                ? `Kuesioner Peserta - ${customer.name}`
                                : `Kuesioner - ${customer.name}`}
                        </h3>
                        {(customerPhone || customerEmail) && (
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                {customerPhone ? `${customerPhone} • ` : ""}
                                {customerEmail || "Tidak ada email"}
                            </p>
                        )}
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 dark:hover:text-slate-300 transition-colors"
                        title="Tutup"
                    >
                        <IconX size={20} />
                    </button>
                </div>

                {/* Navigasi 2 Tab tepat di bawah header nama pelanggan */}
                <div className="flex items-center gap-1 px-6 pt-3 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                    <button
                        type="button"
                        onClick={() => setActiveTab("questionnaire")}
                        className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold border-b-2 transition-colors ${
                            activeTab === "questionnaire"
                                ? "border-primary-600 text-primary-600 dark:text-primary-400 dark:border-primary-400"
                                : "border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
                        }`}
                    >
                        <IconClipboardText size={16} />
                        <span>Kuesioner Awal</span>
                    </button>
                    {canAccessMedicalTab && (
                        <button
                            type="button"
                            onClick={() => setActiveTab("medical")}
                            className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold border-b-2 transition-colors ${
                                activeTab === "medical"
                                    ? "border-primary-600 text-primary-600 dark:text-primary-400 dark:border-primary-400"
                                    : "border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
                            }`}
                        >
                            <IconHeartbeat size={16} />
                            <span>Rekam Medis &amp; Catatan Sesi</span>
                            <span
                                className={`inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full text-[11px] font-bold ${
                                    activeTab === "medical"
                                        ? "bg-primary-100 text-primary-700 dark:bg-primary-900/50 dark:text-primary-300"
                                        : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                                }`}
                            >
                                {recordsCount}
                            </span>
                        </button>
                    )}
                </div>

                {/* TAB 1: KUESIONER AWAL (Konten asli, tidak diubah) */}
                {activeTab === "questionnaire" && (
                    <>
                        <div className="flex-1 overflow-y-auto p-6 space-y-4">
                            {mode === "trainer" ? (
                                trainerAnswers && trainerAnswers.length > 0 ? (
                                    <div className="space-y-3">
                                        {trainerAnswers.map((item, index) => (
                                            <div
                                                key={`${item.question}-${index}`}
                                                className="rounded-xl border border-slate-200 p-4"
                                            >
                                                <p className="text-sm font-semibold text-slate-700">
                                                    {index + 1}. {item.question}
                                                </p>
                                                <p className="mt-2 text-sm text-slate-600">
                                                    {item.answer || "-"}
                                                </p>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <p className="text-sm text-slate-500">
                                        Peserta ini belum mengisi data kuesioner.
                                    </p>
                                )
                            ) : isLoadingQuestionnaire ? (
                                <div className="flex flex-col items-center justify-center py-12 text-slate-500">
                                    <IconLoader2 size={32} className="animate-spin text-primary-500 mb-2" />
                                    <p className="text-sm">Memuat data kuesioner...</p>
                                </div>
                            ) : questionnaireData?.questions && questionnaireData.questions.length > 0 ? (
                                <div className="space-y-3">
                                    {questionnaireData.questions.map((q, idx) => {
                                        const isAnswered =
                                            q.input_type === "checkbox"
                                                ? Array.isArray(q.answer) && q.answer.length > 0
                                                : q.answer !== null && q.answer !== "" && q.answer !== undefined;

                                        return (
                                            <div
                                                key={q.id || idx}
                                                className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 bg-slate-50/50 dark:bg-slate-800/40"
                                            >
                                                <div className="flex items-start justify-between gap-3 mb-2">
                                                    <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                                                        {idx + 1}. {q.question_text}
                                                        {q.is_required && <span className="text-rose-500 ml-1">*</span>}
                                                    </p>
                                                </div>
                                                <div className="text-sm">
                                                    {isAnswered ? (
                                                        q.input_type === "checkbox" && Array.isArray(q.answer) ? (
                                                            <div className="flex flex-wrap gap-1.5 mt-1">
                                                                {q.answer.map((val) => (
                                                                    <span
                                                                        key={val}
                                                                        className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-primary-50 text-primary-700 dark:bg-primary-950/50 dark:text-primary-300 border border-primary-200/60 dark:border-primary-800/50"
                                                                    >
                                                                        {val}
                                                                    </span>
                                                                ))}
                                                            </div>
                                                        ) : (
                                                            <p className="text-slate-700 dark:text-slate-300 whitespace-pre-wrap font-medium">
                                                                {String(q.answer)}
                                                            </p>
                                                        )
                                                    ) : (
                                                        <p className="text-slate-400 dark:text-slate-500 italic text-xs">
                                                            Belum diisi
                                                        </p>
                                                    )}
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            ) : (
                                <div className="text-center py-10 text-slate-500 dark:text-slate-400">
                                    <p className="text-sm">Belum ada data pertanyaan kuesioner.</p>
                                </div>
                            )}
                        </div>

                        {/* Footer Tab 1 */}
                        {mode === "trainer" ? (
                            <div className="flex items-center justify-between px-6 py-4 border-t border-slate-100 bg-slate-50/50">
                                {customer.id ? (
                                    <a
                                        href={route("user.my-flow.questionnaire.export-pdf", customer.id)}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-2 rounded-full border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 transition shadow-sm"
                                    >
                                        <IconFileTypePdf size={16} />
                                        Export PDF
                                    </a>
                                ) : (
                                    <span />
                                )}
                                <button
                                    type="button"
                                    onClick={onClose}
                                    className="rounded-full border border-slate-200 px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 transition"
                                >
                                    Tutup
                                </button>
                            </div>
                        ) : (
                            <div className="flex items-center justify-between px-6 py-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30">
                                <a
                                    href={route("customers.questionnaire.export-pdf", customer.id)}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs sm:text-sm font-semibold shadow-sm transition-colors"
                                >
                                    <IconFileTypePdf size={18} />
                                    Export PDF
                                </a>

                                <div className="flex items-center gap-2">
                                    <Link
                                        href={route("customers.questionnaire.edit", customer.id)}
                                        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-xs sm:text-sm font-semibold shadow-sm transition-colors"
                                    >
                                        <IconPencilCog size={18} />
                                        Edit Kuesioner
                                    </Link>
                                </div>
                            </div>
                        )}
                    </>
                )}

                {/* TAB 2: REKAM MEDIS & CATATAN SESI */}
                {activeTab === "medical" && canAccessMedicalTab && (
                    <div className="flex-1 overflow-y-auto p-6 space-y-5">
                        {!customer.id ? (
                            <div className="text-center py-10 text-slate-500">
                                <p className="text-sm">Data pelanggan belum terhubung.</p>
                            </div>
                        ) : (
                            <>
                                {/* Kontrol Dropdown Status Risiko */}
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40">
                                    <div className="flex items-center gap-2.5">
                                        <span
                                            className={`w-3 h-3 rounded-full flex-shrink-0 ${
                                                riskLevel === "high"
                                                    ? "bg-red-500"
                                                    : riskLevel === "medium"
                                                      ? "bg-amber-400"
                                                      : "bg-emerald-500"
                                            }`}
                                        />
                                        <div>
                                            <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                                                Status Risiko Pelanggan
                                            </p>
                                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                                Perubahan status risiko tersimpan otomatis
                                            </p>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-2 w-full sm:w-auto shrink-0">
                                        {isSavingRisk && (
                                            <IconLoader2 size={16} className="animate-spin text-primary-500 shrink-0" />
                                        )}
                                        <select
                                            value={riskLevel}
                                            onChange={(e) => handleRiskLevelChange(e.target.value)}
                                            disabled={isSavingRisk || !canEdit}
                                            className="w-full sm:w-auto sm:min-w-[190px] h-10 pl-3 pr-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-medium text-slate-700 dark:text-slate-200 focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all disabled:opacity-60 disabled:cursor-not-allowed"
                                        >
                                            {RISK_LEVEL_OPTIONS.map((opt) => (
                                                <option key={opt.value} value={opt.value}>
                                                    {opt.label}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                </div>

                                {/* Form Ringkas + Tambah Catatan Sesi Baru */}
                                {canCreate && (
                                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
                                    <button
                                        type="button"
                                        onClick={() => setShowAddForm((prev) => !prev)}
                                        className="w-full flex items-center justify-between px-4 py-3 bg-primary-50/60 dark:bg-primary-950/30 text-left hover:bg-primary-50 dark:hover:bg-primary-950/50 transition-colors"
                                    >
                                        <span className="inline-flex items-center gap-2 text-sm font-semibold text-primary-700 dark:text-primary-300">
                                            <IconPlus size={16} />
                                            Tambah Catatan Sesi Baru
                                        </span>
                                        {showAddForm ? (
                                            <IconChevronUp size={18} className="text-primary-600 dark:text-primary-400" />
                                        ) : (
                                            <IconChevronDown size={18} className="text-primary-600 dark:text-primary-400" />
                                        )}
                                    </button>

                                    {showAddForm && (
                                        <form onSubmit={handleSubmitRecord} className="p-4 space-y-3 border-t border-slate-100 dark:border-slate-800">
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                                <div>
                                                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                                                        Tanggal <span className="text-rose-500">*</span>
                                                    </label>
                                                    <input
                                                        type="date"
                                                        required
                                                        value={formData.recorded_at}
                                                        onChange={(e) =>
                                                            setFormData((prev) => ({
                                                                ...prev,
                                                                recorded_at: e.target.value,
                                                            }))
                                                        }
                                                        className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-800 dark:text-slate-200 focus:bg-white dark:focus:bg-slate-900 focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
                                                    />
                                                    {formErrors.recorded_at && (
                                                        <p className="text-xs text-rose-500 mt-1">
                                                            {formErrors.recorded_at[0]}
                                                        </p>
                                                    )}
                                                </div>

                                                <div>
                                                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                                                        Trainer / Coach <span className="text-rose-500">*</span>
                                                    </label>
                                                    {isTrainerOnly ? (
                                                        <input
                                                            type="text"
                                                            readOnly
                                                            value={currentTrainerName || "Trainer"}
                                                            className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800/80 text-sm text-slate-600 dark:text-slate-300 cursor-not-allowed"
                                                        />
                                                    ) : (
                                                        <select
                                                            required
                                                            value={formData.trainer_id}
                                                            onChange={(e) =>
                                                                setFormData((prev) => ({
                                                                    ...prev,
                                                                    trainer_id: e.target.value,
                                                                }))
                                                            }
                                                            className="w-full h-10 pl-3 pr-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-800 dark:text-slate-200 focus:bg-white dark:focus:bg-slate-900 focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all"
                                                        >
                                                            <option value="">-- Pilih Trainer --</option>
                                                            {trainers.map((trainer) => (
                                                                <option key={trainer.id} value={trainer.id}>
                                                                    {trainer.name}
                                                                </option>
                                                            ))}
                                                        </select>
                                                    )}
                                                    {formErrors.trainer_id && (
                                                        <p className="text-xs text-rose-500 mt-1">
                                                            {formErrors.trainer_id[0]}
                                                        </p>
                                                    )}
                                                </div>
                                            </div>

                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                                <div>
                                                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                                                        Keluhan / Kondisi <span className="text-rose-500">*</span>
                                                    </label>
                                                    <input
                                                        type="text"
                                                        required
                                                        placeholder="Contoh: Nyeri punggung bawah / Lower back pain"
                                                        value={formData.condition}
                                                        onChange={(e) =>
                                                            setFormData((prev) => ({
                                                                ...prev,
                                                                condition: e.target.value,
                                                            }))
                                                        }
                                                        className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:bg-white dark:focus:bg-slate-900 focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
                                                    />
                                                    {formErrors.condition && (
                                                        <p className="text-xs text-rose-500 mt-1">
                                                            {formErrors.condition[0]}
                                                        </p>
                                                    )}
                                                </div>

                                                <div>
                                                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                                                        Status Progres <span className="text-rose-500">*</span>
                                                    </label>
                                                    <select
                                                        value={formData.progress_status}
                                                        onChange={(e) =>
                                                            setFormData((prev) => ({
                                                                ...prev,
                                                                progress_status: e.target.value,
                                                            }))
                                                        }
                                                        className="w-full h-10 pl-3 pr-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-800 dark:text-slate-200 focus:bg-white dark:focus:bg-slate-900 focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all"
                                                    >
                                                        {PROGRESS_STATUS_OPTIONS.map((opt) => (
                                                            <option key={opt.value} value={opt.value}>
                                                                {opt.label}
                                                            </option>
                                                        ))}
                                                    </select>
                                                    {formErrors.progress_status && (
                                                        <p className="text-xs text-rose-500 mt-1">
                                                            {formErrors.progress_status[0]}
                                                        </p>
                                                    )}
                                                </div>
                                            </div>

                                            <div>
                                                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                                                    Penanganan <span className="text-rose-500">*</span>
                                                </label>
                                                <textarea
                                                    rows={3}
                                                    required
                                                    placeholder="Tuliskan modifikasi gerakan, penyesuaian alat/pegas, atau catatan observasi..."
                                                    value={formData.treatment_note}
                                                    onChange={(e) =>
                                                        setFormData((prev) => ({
                                                            ...prev,
                                                            treatment_note: e.target.value,
                                                        }))
                                                    }
                                                    className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:bg-white dark:focus:bg-slate-900 focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
                                                />
                                                {formErrors.treatment_note && (
                                                    <p className="text-xs text-rose-500 mt-1">
                                                        {formErrors.treatment_note[0]}
                                                    </p>
                                                )}
                                            </div>

                                            <div className="flex justify-end pt-1">
                                                <button
                                                    type="submit"
                                                    disabled={isSubmittingRecord}
                                                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary-600 hover:bg-primary-700 disabled:opacity-60 text-white text-xs sm:text-sm font-semibold shadow-sm transition-colors"
                                                >
                                                    {isSubmittingRecord ? (
                                                        <IconLoader2 size={16} className="animate-spin" />
                                                    ) : (
                                                        <IconPlus size={16} />
                                                    )}
                                                    Simpan Catatan
                                                </button>
                                            </div>
                                        </form>
                                    )}
                                </div>
                                )}

                                {/* Timeline Riwayat Catatan */}
                                <div>
                                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3">
                                        Riwayat Catatan Medis ({medicalRecords.length})
                                    </h4>

                                    {isLoadingMedical ? (
                                        <div className="flex flex-col items-center justify-center py-8 text-slate-500">
                                            <IconLoader2 size={28} className="animate-spin text-primary-500 mb-2" />
                                            <p className="text-xs">Memuat riwayat rekam medis...</p>
                                        </div>
                                    ) : medicalRecords.length > 0 ? (
                                        <div className="relative pl-5 space-y-4 before:content-[''] before:absolute before:left-[7px] before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200 dark:before:bg-slate-700">
                                            {medicalRecords.map((record) => (
                                                <div
                                                    key={record.id}
                                                    className="relative rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 p-4"
                                                >
                                                    <span className="absolute -left-[19px] top-5 w-3 h-3 rounded-full bg-primary-500 ring-4 ring-white dark:ring-slate-900" />

                                                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                                                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                                                            <span className="inline-flex items-center gap-1 font-semibold text-slate-700 dark:text-slate-200">
                                                                <IconUser size={14} />
                                                                {record.trainer_name && record.trainer_name !== "-"
                                                                    ? record.trainer_name
                                                                    : record.creator_name || "-"}
                                                            </span>
                                                            <span>•</span>
                                                            <span className="inline-flex items-center gap-1">
                                                                <IconCalendar size={14} />
                                                                {record.recorded_at_formatted}
                                                            </span>
                                                        </div>

                                                        <div className="flex items-center gap-2">
                                                            <span
                                                                className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                                                                    PROGRESS_STATUS_STYLES[record.progress_status] ||
                                                                    PROGRESS_STATUS_STYLES.in_progress
                                                                }`}
                                                            >
                                                                {PROGRESS_STATUS_LABELS[record.progress_status] ||
                                                                    record.progress_status_label ||
                                                                    record.progress_status}
                                                            </span>

                                                            {canDelete && (
                                                                <button
                                                                    type="button"
                                                                    onClick={() => handleDeleteRecord(record)}
                                                                    title="Hapus catatan"
                                                                    className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                                                                >
                                                                    <IconTrash size={15} />
                                                                </button>
                                                            )}
                                                        </div>
                                                    </div>

                                                    <p className="text-sm font-semibold text-slate-800 dark:text-slate-100 mb-1">
                                                        {record.condition}
                                                    </p>
                                                    <p className="text-sm text-slate-600 dark:text-slate-300 whitespace-pre-wrap leading-relaxed">
                                                        {record.treatment_note}
                                                    </p>
                                                </div>
                                            ))}
                                        </div>
                                    ) : (
                                        <div className="text-center py-8 rounded-xl border border-dashed border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400">
                                            <p className="text-sm">Belum ada catatan medis untuk pelanggan ini.</p>
                                        </div>
                                    )}
                                </div>
                            </>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}
