"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { isbnFromBarcodes } from "@/lib/books/scan";
import styles from "./BarcodeScanner.module.css";

type Detector = { detect(source: HTMLVideoElement): Promise<Array<{ rawValue: string }>> };

/**
 * Lecteur natif du navigateur s'il sait lire les EAN-13 (Chrome Android),
 * sinon celui du paquet barcode-detector (iPhone…), chargé seulement à ce moment-là.
 */
async function createDetector(): Promise<Detector> {
  const Native = (globalThis as { BarcodeDetector?: typeof import("barcode-detector/ponyfill").BarcodeDetector })
    .BarcodeDetector;
  if (Native) {
    try {
      const formats = await Native.getSupportedFormats();
      if (formats.includes("ean_13")) return new Native({ formats: ["ean_13"] });
    } catch {
      // lecteur natif inutilisable : on passe au paquet
    }
  }
  const { BarcodeDetector } = await import("barcode-detector/ponyfill");
  return new BarcodeDetector({ formats: ["ean_13"] });
}

/** Une image analysée toutes les SCAN_INTERVAL_MS : assez vif, sans faire chauffer le téléphone. */
const SCAN_INTERVAL_MS = 200;

type Status = "start" | "scanning" | "denied" | "unavailable";

/** Bouton « Scanner » : ouvre la caméra, lit le code-barres du livre et lance la recherche par ISBN. */
export function BarcodeScanner({ action }: { action: string }) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);

  return (
    <>
      <button type="button" className={styles.trigger} onClick={() => setOpen(true)} aria-label="Scanner le code-barres">
        <svg
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          aria-hidden="true"
          focusable="false"
        >
          <path d="M4 8V5.5A1.5 1.5 0 0 1 5.5 4H8M16 4h2.5A1.5 1.5 0 0 1 20 5.5V8M20 16v2.5a1.5 1.5 0 0 1-1.5 1.5H16M8 20H5.5A1.5 1.5 0 0 1 4 18.5V16" />
          <path d="M8 8v8M11 8v8M14 8v8M16.5 8v8" />
        </svg>
      </button>
      {open ? <ScannerOverlay action={action} onClose={close} /> : null}
    </>
  );
}

function ScannerOverlay({ action, onClose }: { action: string; onClose: () => void }) {
  const router = useRouter();
  const videoRef = useRef<HTMLVideoElement>(null);
  const [status, setStatus] = useState<Status>("start");

  useEffect(() => {
    let stream: MediaStream | null = null;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let stopped = false;

    const stop = () => {
      stopped = true;
      clearTimeout(timer);
      stream?.getTracks().forEach((track) => track.stop());
    };

    (async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setStatus("unavailable");
        return;
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" } },
          audio: false,
        });
      } catch (error) {
        setStatus(error instanceof DOMException && error.name === "NotAllowedError" ? "denied" : "unavailable");
        return;
      }
      if (stopped) return stop();

      const video = videoRef.current;
      if (!video) return stop();
      video.srcObject = stream;
      await video.play().catch(() => undefined);

      let detector: Detector;
      try {
        detector = await createDetector();
      } catch {
        setStatus("unavailable");
        return stop();
      }
      if (stopped) return;
      setStatus("scanning");

      const tick = async () => {
        if (stopped) return;
        try {
          if (video.readyState >= video.HAVE_CURRENT_DATA) {
            const isbn = isbnFromBarcodes((await detector.detect(video)).map((code) => code.rawValue));
            if (isbn && !stopped) {
              stop();
              navigator.vibrate?.(60);
              router.push(`${action}?q=${isbn}`);
              onClose();
              return;
            }
          }
        } catch {
          // image illisible : on réessaie à la suivante
        }
        timer = setTimeout(tick, SCAN_INTERVAL_MS);
      };
      tick();
    })();

    return stop;
  }, [action, onClose, router]);

  // Échap ferme le lecteur.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className={styles.overlay} role="dialog" aria-modal="true" aria-label="Scanner le code-barres">
      <video ref={videoRef} className={styles.video} playsInline muted />
      <div className={styles.frame} aria-hidden="true" />
      <p className={styles.message} role="status">
        {status === "start" && "Ouverture de la caméra…"}
        {status === "scanning" && "Visez le code-barres au dos du livre"}
        {status === "denied" && "Accès à la caméra refusé. Autorisez-le dans les réglages du navigateur, ou tapez l’ISBN."}
        {status === "unavailable" && "Caméra indisponible sur cet appareil. Tapez l’ISBN dans la recherche."}
      </p>
      <button type="button" className={styles.close} onClick={onClose}>
        Fermer
      </button>
    </div>
  );
}
