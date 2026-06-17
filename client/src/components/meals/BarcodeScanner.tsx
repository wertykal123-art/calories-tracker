import { useEffect, useRef, useState } from "react";
import { BrowserMultiFormatReader } from "@zxing/browser";
import { DecodeHintType, BarcodeFormat } from "@zxing/library";
import type { IScannerControls } from "@zxing/browser";
import { X } from "lucide-react";
import { t } from "../../lib/strings";

interface Props {
  open: boolean;
  onClose: () => void;
  onDetected: (code: string) => void;
}

// Limit to common retail (product) barcode formats for faster, steadier decoding.
const hints = new Map();
hints.set(DecodeHintType.POSSIBLE_FORMATS, [
  BarcodeFormat.EAN_13,
  BarcodeFormat.EAN_8,
  BarcodeFormat.UPC_A,
  BarcodeFormat.UPC_E,
]);

export function BarcodeScanner({ open, onClose, onDetected }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const controlsRef = useRef<IScannerControls | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setError(null);

    const reader = new BrowserMultiFormatReader(hints);

    (async () => {
      try {
        const controls = await reader.decodeFromConstraints(
          { video: { facingMode: "environment" } },
          videoRef.current!,
          (result) => {
            if (result && !cancelled) {
              cancelled = true;
              controlsRef.current?.stop();
              onDetected(result.getText());
            }
          },
        );
        if (cancelled) controls.stop();
        else controlsRef.current = controls;
      } catch (e) {
        const name = (e as Error)?.name;
        if (name === "NotAllowedError" || name === "SecurityError") {
          setError(t.scanner.denied);
        } else if (name === "NotFoundError" || name === "OverconstrainedError") {
          setError(t.scanner.noCamera);
        } else {
          setError(t.scanner.noCamera);
        }
      }
    })();

    return () => {
      cancelled = true;
      controlsRef.current?.stop();
      controlsRef.current = null;
    };
  }, [open, onDetected]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[60] flex flex-col bg-black">
      <video
        ref={videoRef}
        className="absolute inset-0 h-full w-full object-cover"
        muted
        playsInline
      />

      {/* Scan frame overlay */}
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
        <div className="h-40 w-72 rounded-2xl border-2 border-accent/90 shadow-[0_0_0_9999px_rgba(0,0,0,0.45)]" />
      </div>

      <div className="relative z-10 flex items-center justify-between px-4 pt-safe">
        <h2 className="text-lg font-bold text-white drop-shadow">{t.scanner.title}</h2>
        <button
          onClick={onClose}
          className="rounded-full bg-black/40 p-2 text-white"
          aria-label={t.scanner.cancel}
        >
          <X size={22} />
        </button>
      </div>

      <div className="relative z-10 mt-auto px-6 pb-safe text-center">
        {error ? (
          <p className="mx-auto mb-6 max-w-xs rounded-xl bg-black/60 p-3 text-sm text-white">
            {error}
          </p>
        ) : (
          <p className="mx-auto mb-6 max-w-xs rounded-xl bg-black/50 p-2 text-sm text-white">
            {t.scanner.hint}
          </p>
        )}
        <button onClick={onClose} className="btn-ghost mb-2 w-full">
          {t.scanner.cancel}
        </button>
      </div>
    </div>
  );
}
