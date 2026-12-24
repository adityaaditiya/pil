import { Head, Link, useForm, usePage } from "@inertiajs/react";
import {
    IconArrowLeft,
    IconCheck,
    IconClock,
    IconCreditCard,
    IconSparkles,
    IconStar,
    IconX,
} from "@tabler/icons-react";
import { useMemo, useState } from "react";

const formatRupiah = (value) =>
    new Intl.NumberFormat("id-ID", {
        style: "currency",
        currency: "IDR",
        maximumFractionDigits: 0,
    }).format(Number(value || 0));

export default function WelcomeMembershipDetail({ plan, paymentGateways = [] }) {
    const { auth } = usePage().props;
    const [showConfirmation, setShowConfirmation] = useState(false);
    const [showClassesModal, setShowClassesModal] = useState(false);
    const { data, setData, post, processing } = useForm({
        payment_method: paymentGateways[0]?.value ?? "",
    });

    const allowedClasses = useMemo(() => plan?.classes ?? [], [plan?.classes]);
    const selectedGateway = paymentGateways.find(
        (gateway) => gateway.value === data.payment_method,
    );

    const showCashierOnlyNotice = ["debit", "credit_card"].includes(data.payment_method);
    const showQrisNotice = data.payment_method === "qris";

    const handleCheckout = (event) => {
        event.preventDefault();
        setShowConfirmation(true);
    };

    const submitCheckout = () => {
        post(route("welcome.membership-checkout.process", plan.id), {
            preserveScroll: true,
        });
    };

    return (
        <>
            <Head title={`Detail Membership ${plan?.name ?? ""}`} />
            <div className="min-h-screen bg-gradient-to-b from-wellness-beige to-white px-4 py-10 text-wellness-text">
                <div className="mx-auto max-w-5xl">
                    <Link
                        href={route("welcome.page", "pricing")}
                        className="mb-6 inline-flex items-center gap-2 text-sm text-primary-600"
                    >
                        <IconArrowLeft size={16} /> Kembali ke Pricing
                    </Link>

                    <div className="grid gap-6 lg:grid-cols-[1.2fr,0.8fr]">
                        <div className="rounded-3xl border border-primary-100 bg-white p-6 shadow-sm md:p-8">
                            <div className="inline-flex items-center gap-2 rounded-full bg-primary-50 px-3 py-1 text-xs font-medium text-primary-700">
                                <IconSparkles size={14} /> Detail Membership Plans
                            </div>
                            <h1 className="mt-4 text-3xl font-bold text-slate-900">{plan?.name}</h1>
                            <p className="mt-3 whitespace-pre-line text-sm text-slate-600">
                                {plan?.description || "Paket membership untuk mendukung rutinitas latihan Pilates Anda."}
                            </p>

                            <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200">
                                <table className="w-full text-sm">
                                    <tbody>
                                        <tr className="border-b border-slate-100">
                                            <td className="w-52 bg-slate-50 px-4 py-3 font-medium text-slate-700">Nama Paket</td>
                                            <td className="px-4 py-3 text-slate-700">{plan?.name || "-"}</td>
                                        </tr>
                                        <tr className="border-b border-slate-100">
                                            <td className="bg-slate-50 px-4 py-3 font-medium text-slate-700">Total Credits</td>
                                            <td className="px-4 py-3 text-slate-700">{plan?.credits || 0} credits</td>
                                        </tr>
                                        <tr className="border-b border-slate-100">
                                            <td className="bg-slate-50 px-4 py-3 font-medium text-slate-700">Harga</td>
                                            <td className="px-4 py-3 text-slate-700">{formatRupiah(plan?.price)}</td>
                                        </tr>
                                        <tr className="border-b border-slate-100">
                                            <td className="bg-slate-50 px-4 py-3 font-medium text-slate-700">Masa Aktif</td>
                                            <td className="px-4 py-3 text-slate-700">{plan?.valid_days ? `${plan.valid_days} hari` : "Tanpa batas waktu"}</td>
                                        </tr>
                                        <tr>
                                            <td className="bg-slate-50 px-4 py-3 font-medium text-slate-700">Pilihan Kelas</td>
                                            <td className="px-4 py-3 text-slate-700">
                                                {allowedClasses.length ? (
                                                    <div className="flex flex-wrap gap-2">
                                                        {allowedClasses.slice(0, 3).map((item) => (
                                                            <Link 
                                                                key={item.id} 
                                                                href={route('welcome.class-detail', item.id)}
                                                                className="inline-flex items-center gap-1.5 bg-primary-50 px-3 py-1.5 text-xs font-medium text-primary-700 hover:bg-primary-100 transition-colors"
                                                            >
                                                                <IconCheck size={14} />
                                                                {item.name}
                                                            </Link>
                                                        ))}
                                                        {allowedClasses.length > 3 && (
                                                            <button 
                                                                type="button" 
                                                                onClick={() => setShowClassesModal(true)}
                                                                className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-200 transition-colors"
                                                            >
                                                                +{allowedClasses.length - 3} Lainnya
                                                            </button>
                                                        )}
                                                    </div>
                                                ) : (
                                                    <span>-</span>
                                                )}
                                            </td>
                                        </tr>
                                    </tbody>
                                </table>
                            </div>
                            &nbsp;
                            <div className="rounded-3xl border border-primary-100 bg-white p-6 shadow-sm whitespace-pre-line">
                                <h2 className="text-xl font-semibold">Ketentuan Pembatalan</h2>
                                <div className="mt-4 rounded-2xl border border-slate-200 p-4">
                                    <p className="text-sm text-wellness-muted whitespace-pre-line text-justify">
                                        Demi kenyamanan bersama, kami sangat menghargai kerja sama Anda untuk tidak melakukan pembatalan mendadak.
                                    </p>
                                    <p className="mt-2 text-sm text-wellness-muted whitespace-pre-line text-justify">
                                        Catatan: Pengembalian credits/saldo hanya berlaku untuk pembatalan yang dilakukan maksimal 24 jam sebelum sesi. Pembatalan setelah melewati batas waktu tersebut akan dianggap hangus.
                                    </p>
                                </div>
                            </div>
                        </div>

                        <div className="rounded-3xl border border-primary-100 bg-white p-6 shadow-sm md:p-8">
                            <h2 className="text-xl font-semibold text-slate-900">Pilih Metode Pembayaran</h2>

                            <div className="mt-4 space-y-3">
                                <div className="rounded-2xl bg-primary-50 px-4 py-3 text-sm text-primary-700">
                                    <p className="inline-flex items-center gap-2"><IconStar size={16} /> {plan?.credits || 0} total credits </p> &nbsp;&nbsp;
                                    <p className="mt-2 inline-flex items-center gap-1"><IconClock size={16} /> Masa aktif {plan?.valid_days ? `${plan.valid_days} hari` : "tanpa batas waktu"}</p>
                                    <p className="mt-2 inline-flex items-center gap-2"><IconCreditCard size={16} /> Total bayar {formatRupiah(plan?.price)}</p>
                                    <span className="text-xs italic text-red-500 mt-1 block">
                                    *Pembayaran drop-in hanya bisa dilakukan di jam operasional studio.
                                    </span>
                                </div>

                                <form onSubmit={handleCheckout} className="space-y-3">
                                    {paymentGateways.length ? (
                                        paymentGateways.map((gateway) => {
                                            const checked = data.payment_method === gateway.value;

                                            return (
                                                <label
                                                    key={gateway.value}
                                                    className={`mt-5 flex cursor-pointer items-start gap-3 rounded-2xl border px-4 py-3 transition ${checked ? "border-primary-500 bg-primary-50" : "border-slate-200 hover:border-primary-300"}`}
                                                >
                                                    <input
                                                        type="radio"
                                                        name="payment_method"
                                                        value={gateway.value}
                                                        checked={checked}
                                                        onChange={(event) => setData("payment_method", event.target.value)}
                                                        className="mt-1"
                                                    />
                                                    <div>
                                                        <p className="font-semibold text-slate-800">{gateway.label}</p>
                                                    </div>
                                                </label>
                                            );
                                        })
                                    ) : (
                                        <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-700">
                                            Metode pembayaran belum tersedia. Silakan hubungi admin.
                                        </div>
                                    )}
                                    {showCashierOnlyNotice && (
                                        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-3 text-sm font-medium text-amber-800">
                                            Pembayaran membership menggunakan metode DEBIT & CREDIT CARD hanya bisa dilakukan saat berada di kasir.
                                        </div>
                                    )}
                                    {showQrisNotice && (
                                        <div className="rounded-2xl border border-red-200 bg-red-50 p-3 text-sm font-medium text-red-800">
                                            Pembayaran QRIS belum tersedia.
                                        </div>
                                    )}
                                    <button
                                        type="submit"
                                        disabled={
                                            !auth?.user ||
                                            !paymentGateways.length ||
                                            processing ||
                                            showCashierOnlyNotice ||
                                            showQrisNotice
                                        }
                                        className="w-full rounded-full bg-primary-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-primary-700 disabled:cursor-not-allowed disabled:bg-slate-400 disabled:hover:bg-slate-400"
                                    >
                                        Selesaikan Pembayaran
                                    </button>
                                </form>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {showConfirmation && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 px-4">
                    <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-xl">
                        <h3 className="text-xl font-bold text-slate-900">Konfirmasi Pembayaran</h3>
                        <p className="mt-2 text-sm text-slate-600">
                            Pastikan detail pembayaran membership sudah benar sebelum melanjutkan.
                        </p>

                        <div className="mt-4 overflow-hidden rounded-2xl border border-slate-200">
                            <table className="w-full text-sm">
                                <tbody>
                                    <tr className="border-b border-slate-100">
                                        <td className="w-40 bg-slate-50 px-4 py-3 font-medium text-slate-700">Nama Membership</td>
                                        <td className="px-4 py-3 text-slate-700">{plan?.name || "-"}</td>
                                    </tr>
                                    <tr className="border-b border-slate-100">
                                        <td className="bg-slate-50 px-4 py-3 font-medium text-slate-700">Metode Pembayaran</td>
                                        <td className="px-4 py-3 text-slate-700">{selectedGateway?.label || "-"}</td>
                                    </tr>
                                    <tr>
                                        <td className="bg-slate-50 px-4 py-3 font-medium text-slate-700">Harga</td>
                                        <td className="px-4 py-3 font-semibold text-primary-700">{formatRupiah(plan?.price)}</td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>

                        <div className="mt-6 flex flex-wrap justify-end gap-3">
                            <button
                                type="button"
                                onClick={() => setShowConfirmation(false)}
                                className="rounded-full border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700"
                            >
                                Batal
                            </button>
                            <button
                                type="button"
                                onClick={submitCheckout}
                                disabled={processing}
                                className="rounded-full bg-primary-600 px-5 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:bg-slate-400"
                            >
                                {processing ? "Memproses..." : "Konfirmasi Pembayaran"}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {showClassesModal && (
                <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/40 sm:p-4">
                    <div className="absolute inset-0" onClick={() => setShowClassesModal(false)}></div>
                    <div className="relative w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-3xl shadow-xl flex flex-col max-h-[85vh] animate-in slide-in-from-bottom-4 sm:slide-in-from-bottom-0 sm:fade-in duration-200">
                        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
                            <h3 className="text-lg font-bold text-slate-900">Daftar Pilihan Kelas</h3>
                            <button onClick={() => setShowClassesModal(false)} className="p-1.5 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition-colors">
                                <IconX size={20} />
                            </button>
                        </div>
                        <div className="p-5 overflow-y-auto">
                            <ul className="space-y-3">
                                {allowedClasses.map((item) => (
                                    <li key={item.id}>
                                        <Link 
                                            href={route('welcome.class-detail', item.id)}
                                            className="group flex items-center gap-3 rounded-xl border border-slate-100 p-3 shadow-sm hover:bg-slate-50 hover:border-primary-100 transition-colors"
                                        >
                                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-50 text-primary-600">
                                                <IconCheck size={16} />
                                            </div>
                                            <span className="font-medium text-slate-700 group-hover:text-primary-700 transition-colors">{item.name}</span>
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
