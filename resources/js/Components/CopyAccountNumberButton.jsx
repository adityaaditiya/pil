import { useEffect, useRef, useState } from "react";
import { CheckIcon, DocumentDuplicateIcon } from "@heroicons/react/24/outline";

export default function CopyAccountNumberButton({
    accountNumber,
    variant = "dark",
    className = "",
}) {
    const [copied, setCopied] = useState(false);
    const timeoutRef = useRef(null);

    const cleanValue = String(accountNumber ?? "").replace(/[\s-]+/g, "");

    useEffect(() => {
        return () => {
            if (timeoutRef.current) {
                clearTimeout(timeoutRef.current);
            }
        };
    }, []);

    if (!cleanValue) {
        return null;
    }

    const fallbackCopy = (text) => {
        const textarea = document.createElement("textarea");
        textarea.value = text;
        textarea.setAttribute("readonly", "");
        textarea.style.position = "fixed";
        textarea.style.top = "-9999px";
        textarea.style.left = "-9999px";
        textarea.style.opacity = "0";
        document.body.appendChild(textarea);
        textarea.focus();
        textarea.select();

        let success = false;
        try {
            success = document.execCommand("copy");
        } catch (err) {
            console.error("Gagal menyalin nomor rekening (fallback):", err);
        } finally {
            document.body.removeChild(textarea);
        }

        return success;
    };

    const handleCopy = async () => {
        let success = false;

        if (navigator?.clipboard?.writeText) {
            try {
                await navigator.clipboard.writeText(cleanValue);
                success = true;
            } catch {
                success = fallbackCopy(cleanValue);
            }
        } else {
            success = fallbackCopy(cleanValue);
        }

        if (success) {
            setCopied(true);
            if (timeoutRef.current) {
                clearTimeout(timeoutRef.current);
            }
            timeoutRef.current = setTimeout(() => {
                setCopied(false);
            }, 2000);
        } else {
            console.error("Tidak dapat menyalin nomor rekening ke clipboard.");
        }
    };

    const baseClasses =
        "inline-flex shrink-0 items-center justify-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium leading-none transition-colors focus:outline-none focus:ring-2";

    const variantClasses =
        variant === "light"
            ? copied
                ? "bg-emerald-50 text-emerald-700 border border-emerald-200 focus:ring-emerald-300"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200 border border-slate-200 focus:ring-slate-300"
            : copied
              ? "bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 focus:ring-emerald-400/40"
              : "bg-white/10 text-white/85 hover:bg-white/20 hover:text-white border border-white/15 focus:ring-white/30";

    return (
        <button
            type="button"
            onClick={handleCopy}
            aria-label={copied ? "Nomor rekening disalin" : "Salin nomor rekening"}
            title={copied ? "Nomor rekening disalin" : "Salin nomor rekening"}
            className={`${baseClasses} ${variantClasses} ${className}`}
        >
            {copied ? (
                <>
                    <CheckIcon className="h-3.5 w-3.5 shrink-0" />
                    <span>Disalin</span>
                </>
            ) : (
                <DocumentDuplicateIcon className="h-3.5 w-3.5 shrink-0" />
            )}
        </button>
    );
}
