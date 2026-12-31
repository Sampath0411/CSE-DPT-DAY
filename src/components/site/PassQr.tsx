"use client";

import { useQrDataUrl } from "@/components/site/useQr";

export default function PassQr({
  value,
  code,
  size = 220,
  className = "",
}: {
  value: string;
  code: string;
  size?: number;
  className?: string;
}) {
  const dataUrl = useQrDataUrl(value, Math.max(size * 2, 360));

  return (
    <div className={`pass-qr ${className}`} style={{ width: size, maxWidth: "100%" }}>
      {dataUrl ? (
        // Data URL generated locally from the pass code; next/image is not needed.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={dataUrl} alt={`QR code for pass ${code}`} width={size} height={size} />
      ) : (
        <div className="pass-qr-loading" style={{ width: size, height: size }}>
          <span>QR</span>
        </div>
      )}
    </div>
  );
}
