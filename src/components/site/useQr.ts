"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";

/** Renders a QR code as a PNG data URL on the client. */
export function useQrDataUrl(value: string, size = 360) {
  const [dataUrl, setDataUrl] = useState("");

  useEffect(() => {
    let cancelled = false;
    if (!value) {
      setDataUrl("");
      return;
    }
    QRCode.toDataURL(value, {
      width: size,
      margin: 2,
      errorCorrectionLevel: "M",
      color: { dark: "#08090b", light: "#f3eddf" },
    })
      .then((url) => {
        if (!cancelled) setDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setDataUrl("");
      });
    return () => {
      cancelled = true;
    };
  }, [value, size]);

  return dataUrl;
}

export function passUrl(code: string) {
  if (typeof window === "undefined") return `/pass/${code}`;
  return `${window.location.origin}/pass/${code}`;
}

export function downloadDataUrl(dataUrl: string, filename: string) {
  if (!dataUrl) return;
  const link = document.createElement("a");
  link.href = dataUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
}
