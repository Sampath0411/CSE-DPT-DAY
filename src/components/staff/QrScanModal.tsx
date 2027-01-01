"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import jsQR from "jsqr";
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  ExternalLink,
  ImageUp,
  QrCode,
  RefreshCw,
  X,
} from "lucide-react";
import type { Registration } from "@/lib/registrations";
import { formatPhone } from "@/lib/registration-rules";

interface Props {
  registrations: Registration[];
  eventNames: Record<string, string>;
  onClose: () => void;
  onUpdated: (registration: Registration) => void;
}

type ScanResult =
  | {
      kind: "checking" | "success" | "already" | "error";
      code: string;
      registration: Registration;
      message?: string;
    }
  | { kind: "not-found"; code: string; message?: string };

type CameraStatus = "starting" | "scanning" | "error" | "idle";

function extractPassCode(raw: string) {
  const text = String(raw ?? "").trim();
  if (!text) return "";
  const direct = text.toUpperCase();
  if (/^CSE27-[A-Z0-9]{4,10}$/.test(direct)) return direct;

  let candidate = "";
  try {
    const url = new URL(text);
    const parts = url.pathname.split("/").filter(Boolean);
    if (parts[0]?.toLowerCase() === "pass" && parts[1]) {
      candidate = decodeURIComponent(parts[1]);
    }
  } catch {
    const match = text.match(/\/pass\/([A-Za-z0-9-]+)/i);
    if (match) candidate = match[1];
  }
  return candidate.trim().toUpperCase();
}

function cameraErrorMessage(error: unknown) {
  const name = error instanceof DOMException ? error.name : "";
  if (name === "NotAllowedError" || name === "SecurityError") {
    return "Camera permission was blocked. Allow camera access in your browser, or upload a QR image or enter the pass code below.";
  }
  if (name === "NotFoundError" || name === "OverconstrainedError") {
    return "No camera was found on this device. Upload a QR image or enter the pass code below.";
  }
  if (name === "NotReadableError") {
    return "The camera is already in use by another app. Close it and try again.";
  }
  return "Could not start the camera. Upload a QR image or enter the pass code below.";
}

function when(iso: string | null) {
  if (!iso) return "";
  try {
    return new Date(iso).toLocaleString("en-IN", {
      timeZone: "Asia/Kolkata",
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

export default function QrScanModal({
  registrations,
  eventNames,
  onClose,
  onUpdated,
}: Props) {
  const [cameraStatus, setCameraStatus] = useState<CameraStatus>("starting");
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [result, setResult] = useState<ScanResult | null>(null);
  const [manualCode, setManualCode] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<number | null>(null);
  const runningRef = useRef(false);
  const mountedRef = useRef(true);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const registrationsRef = useRef(registrations);
  const onUpdatedRef = useRef(onUpdated);
  registrationsRef.current = registrations;
  onUpdatedRef.current = onUpdated;

  const stopCamera = useCallback(() => {
    runningRef.current = false;
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) track.stop();
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const resolveCode = useCallback(
    async (raw: string) => {
      stopCamera();
      setFormError(null);
      setCameraStatus("idle");

      const code = extractPassCode(raw);
      if (!code) {
        setResult({
          kind: "not-found",
          code: raw.trim().slice(0, 80),
          message: "That QR is not a CSE 2K27 pass. Scan a pass QR or enter the code manually.",
        });
        return;
      }

      const registration = registrationsRef.current.find(
        (item) => item.passCode.toUpperCase() === code,
      );
      if (!registration) {
        setResult({ kind: "not-found", code });
        return;
      }
      if (registration.checkedInAt) {
        setResult({ kind: "already", code, registration });
        return;
      }

      setResult({ kind: "checking", code, registration });
      try {
        const res = await fetch(`/api/staff/registrations/${registration.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ checkedIn: true }),
        });
        const data = (await res.json().catch(() => ({}))) as {
          registration?: Registration;
          error?: string;
        };
        if (!res.ok || !data.registration) {
          if (!mountedRef.current) return;
          setResult({
            kind: "error",
            code,
            registration,
            message: data.error ?? "Could not check in this pass. Try again.",
          });
          return;
        }
        onUpdatedRef.current(data.registration);
        if (!mountedRef.current) return;
        setResult({ kind: "success", code, registration: data.registration });
      } catch {
        if (!mountedRef.current) return;
        setResult({
          kind: "error",
          code,
          registration,
          message: "Could not reach the server. Check your connection and try again.",
        });
      }
    },
    [stopCamera],
  );

  const startCamera = useCallback(async () => {
    stopCamera();
    setResult(null);
    setFormError(null);
    setCameraError(null);
    setCameraStatus("starting");

    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== "function"
    ) {
      setCameraStatus("error");
      setCameraError(
        "Camera scanning is not supported in this browser. Upload a QR image or enter the pass code below.",
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          facingMode: { ideal: "environment" },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
      });
      if (!mountedRef.current) {
        for (const track of stream.getTracks()) track.stop();
        return;
      }
      await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
      if (!mountedRef.current) {
        for (const track of stream.getTracks()) track.stop();
        return;
      }
      streamRef.current = stream;
      const video = videoRef.current;
      if (!video) {
        for (const track of stream.getTracks()) track.stop();
        streamRef.current = null;
        return;
      }
      video.srcObject = stream;
      await video.play().catch(() => undefined);
      if (!mountedRef.current) return;
      setCameraStatus("scanning");
      runningRef.current = true;

      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d", { willReadFrequently: true });

      const tick = () => {
        if (!runningRef.current) return;
        const current = videoRef.current;
        if (!current || current.readyState < 2 || !current.videoWidth || !ctx) return;
        const maxSide = 720;
        const scale = Math.min(1, maxSide / Math.max(current.videoWidth, current.videoHeight));
        const width = Math.max(1, Math.round(current.videoWidth * scale));
        const height = Math.max(1, Math.round(current.videoHeight * scale));
        if (canvas.width !== width) canvas.width = width;
        if (canvas.height !== height) canvas.height = height;
        ctx.drawImage(current, 0, 0, width, height);
        const image = ctx.getImageData(0, 0, width, height);
        const found = jsQR(image.data, width, height, { inversionAttempts: "attemptBoth" });
        if (found?.data) {
          runningRef.current = false;
          void resolveCode(found.data);
        }
      };

      timerRef.current = window.setInterval(tick, 180);
    } catch (error) {
      if (!mountedRef.current) return;
      setCameraStatus("error");
      setCameraError(cameraErrorMessage(error));
    }
  }, [resolveCode, stopCamera]);

  useEffect(() => {
    mountedRef.current = true;
    void startCamera();
    return () => {
      mountedRef.current = false;
      stopCamera();
    };
    // Start once when the modal opens; retries call startCamera directly.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  function scanNext() {
    void startCamera();
  }

  function submitManual(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const code = extractPassCode(manualCode);
    if (!code) {
      setFormError("Enter a pass code like CSE27-XXXXXX.");
      return;
    }
    void resolveCode(manualCode);
  }

  async function handleFile(file: File | null) {
    if (!file) return;
    stopCamera();
    setResult(null);
    setFormError(null);
    setCameraStatus("idle");
    setUploading(true);
    const url = URL.createObjectURL(file);
    try {
      const image = await new Promise<HTMLImageElement>((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error("Could not read that image."));
        img.src = url;
      });
      const maxSide = 1200;
      const scale = Math.min(1, maxSide / Math.max(image.naturalWidth, image.naturalHeight));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      if (!ctx) throw new Error("Could not read that image.");
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
      const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const found = jsQR(pixels.data, pixels.width, pixels.height, {
        inversionAttempts: "attemptBoth",
      });
      if (!found?.data) {
        setResult({
          kind: "not-found",
          code: "",
          message: "Could not read a QR code from that image. Try a clearer image or enter the pass code below.",
        });
        return;
      }
      await resolveCode(found.data);
    } catch {
      setResult({
        kind: "not-found",
        code: "",
        message: "Could not read that image. Try another image or enter the pass code below.",
      });
    } finally {
      URL.revokeObjectURL(url);
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  const busy = result?.kind === "checking";
  const registration = result && "registration" in result ? result.registration : null;
  const eventName = registration
    ? eventNames[registration.eventSlug] ?? registration.eventSlug
    : "";

  return (
    <div
      className="qr-modal-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className="qr-modal qr-scan-modal"
        role="dialog"
        aria-modal="true"
        aria-label="Scan QR pass"
      >
        <div className="qr-modal-head">
          <div>
            <span className="admin-kicker">Registrations desk</span>
            <h2>Scan QR pass</h2>
            <p>
              Point the camera at a student pass QR to check them in. Works for admin and
              organizer accounts.
            </p>
          </div>
          <button type="button" className="qr-close" onClick={onClose} aria-label="Close scanner">
            <X size={18} />
          </button>
        </div>

        <div className="qr-scan-body">
          <div className="qr-scan-stage">
            {result ? (
              <div
                className={`qr-scan-result ${result.kind}`}
                role="status"
                aria-live="polite"
              >
                {result.kind === "checking" && registration ? (
                  <>
                    <span className="qr-scan-badge">
                      <RefreshCw size={14} /> Checking in
                    </span>
                    <h3>{registration.fullName}</h3>
                    <p className="qr-scan-code">{registration.passCode}</p>
                    <p className="qr-scan-note">Marking this pass as checked in...</p>
                  </>
                ) : null}

                {result.kind === "success" && registration ? (
                  <>
                    <span className="qr-scan-badge ok">
                      <CheckCircle2 size={14} /> Checked in
                    </span>
                    <h3>{registration.fullName}</h3>
                    <p className="qr-scan-sub">
                      {eventName} / {registration.passCode}
                    </p>
                    <dl className="qr-scan-details">
                      <div>
                        <dt>Phone</dt>
                        <dd>{formatPhone(registration.phone)}</dd>
                      </div>
                      <div>
                        <dt>Reg. no</dt>
                        <dd>{registration.regNumber}</dd>
                      </div>
                      {registration.teamName ? (
                        <div>
                          <dt>Team</dt>
                          <dd>{registration.teamName}</dd>
                        </div>
                      ) : null}
                      <div>
                        <dt>Checked in</dt>
                        <dd>{when(registration.checkedInAt)}</dd>
                      </div>
                    </dl>
                    <div className="qr-scan-actions">
                      <button type="button" className="btn btn-coral btn-sm" onClick={scanNext}>
                        <Camera size={14} /> Scan next pass
                      </button>
                      <Link
                        href={`/pass/${registration.passCode}`}
                        target="_blank"
                        rel="noreferrer"
                        className="admin-icon-btn"
                      >
                        <ExternalLink size={14} /> View pass
                      </Link>
                    </div>
                  </>
                ) : null}

                {result.kind === "already" && registration ? (
                  <>
                    <span className="qr-scan-badge ok">
                      <CheckCircle2 size={14} /> Already checked in
                    </span>
                    <h3>{registration.fullName}</h3>
                    <p className="qr-scan-sub">
                      {eventName} / {registration.passCode}
                    </p>
                    <dl className="qr-scan-details">
                      <div>
                        <dt>Phone</dt>
                        <dd>{formatPhone(registration.phone)}</dd>
                      </div>
                      <div>
                        <dt>Checked in</dt>
                        <dd>{when(registration.checkedInAt)}</dd>
                      </div>
                    </dl>
                    <div className="qr-scan-actions">
                      <button type="button" className="btn btn-coral btn-sm" onClick={scanNext}>
                        <Camera size={14} /> Scan next pass
                      </button>
                      <Link
                        href={`/pass/${registration.passCode}`}
                        target="_blank"
                        rel="noreferrer"
                        className="admin-icon-btn"
                      >
                        <ExternalLink size={14} /> View pass
                      </Link>
                    </div>
                  </>
                ) : null}

                {result.kind === "not-found" ? (
                  <>
                    <span className="qr-scan-badge warn">
                      <AlertCircle size={14} /> No pass found
                    </span>
                    <h3>No registration found</h3>
                    {result.code ? <p className="qr-scan-code">{result.code}</p> : null}
                    <p className="qr-scan-note">
                      {result.message ??
                        "Check that the pass belongs to this fest, or search for the student by name on the desk."}
                    </p>
                    <div className="qr-scan-actions">
                      <button type="button" className="btn btn-coral btn-sm" onClick={scanNext}>
                        <Camera size={14} /> Scan again
                      </button>
                    </div>
                  </>
                ) : null}

                {result.kind === "error" && registration ? (
                  <>
                    <span className="qr-scan-badge danger">
                      <AlertCircle size={14} /> Check-in failed
                    </span>
                    <h3>{registration.fullName}</h3>
                    <p className="qr-scan-sub">
                      {eventName} / {registration.passCode}
                    </p>
                    <p className="qr-scan-note">{result.message}</p>
                    <div className="qr-scan-actions">
                      <button
                        type="button"
                        className="btn btn-coral btn-sm"
                        onClick={() => void resolveCode(registration.passCode)}
                      >
                        <RefreshCw size={14} /> Try again
                      </button>
                      <button type="button" className="admin-icon-btn" onClick={scanNext}>
                        <Camera size={14} /> Scan next pass
                      </button>
                    </div>
                  </>
                ) : null}
              </div>
            ) : (
              <div className="qr-scan-viewport">
                <div className="qr-scan-video-wrap">
                  <video
                    ref={videoRef}
                    className={`qr-scan-video ${cameraStatus === "scanning" ? "live" : ""}`}
                    autoPlay
                    muted
                    playsInline
                    aria-label="Camera preview for QR scanning"
                  />
                  <div className="qr-scan-frame" aria-hidden="true" />
                  {cameraStatus === "starting" ? (
                    <div className="qr-scan-overlay">
                      <RefreshCw size={18} /> Starting camera...
                    </div>
                  ) : null}
                  {cameraStatus === "scanning" ? (
                    <span className="qr-scan-live">
                      <span aria-hidden="true" /> Scanning
                    </span>
                  ) : null}
                  {cameraStatus === "error" ? (
                    <div className="qr-scan-overlay error" role="alert">
                      <Camera size={20} />
                      <p>{cameraError}</p>
                      <button
                        type="button"
                        className="btn btn-coral btn-sm"
                        onClick={scanNext}
                      >
                        <RefreshCw size={14} /> Try camera again
                      </button>
                    </div>
                  ) : null}
                </div>
                <p className="qr-scan-hint">
                  Hold the student&apos;s QR inside the frame. The pass is checked in
                  automatically.
                </p>
              </div>
            )}
          </div>

          <div className="qr-scan-side">
            <form className="qr-scan-field" onSubmit={submitManual}>
              <label htmlFor="qr-manual-code">Enter pass code manually</label>
              <div className="qr-scan-input-row">
                <input
                  id="qr-manual-code"
                  type="text"
                  value={manualCode}
                  onChange={(event) => {
                    setManualCode(event.target.value);
                    setFormError(null);
                  }}
                  placeholder="CSE27-XXXXXX"
                  autoCapitalize="characters"
                  autoComplete="off"
                  spellCheck={false}
                />
                <button type="submit" className="btn btn-coral btn-sm" disabled={busy}>
                  <QrCode size={14} /> Check in
                </button>
              </div>
              {formError ? (
                <p className="qr-scan-field-error" role="alert">
                  {formError}
                </p>
              ) : null}
            </form>

            <div className="qr-scan-upload">
              <span>Or upload a pass QR image</span>
              <input
                ref={fileInputRef}
                id="qr-scan-file"
                type="file"
                accept="image/*"
                className="qr-scan-file"
                onChange={(event) => void handleFile(event.target.files?.[0] ?? null)}
              />
              <label htmlFor="qr-scan-file" className="admin-icon-btn" aria-disabled={uploading}>
                <ImageUp size={14} />
                {uploading ? "Reading image..." : "Choose QR image"}
              </label>
            </div>

            <ol className="qr-scan-steps">
              <li>Open the student&apos;s pass QR from their profile, pass page or WhatsApp message.</li>
              <li>Scan it or enter the code. The first scan marks the pass checked in.</li>
              <li>Scanning the same pass again shows the original check-in time.</li>
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
}
