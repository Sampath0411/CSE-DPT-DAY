import QRCode from "qrcode";
import type { FestEvent, SiteSettings } from "@/data/site";
import type { Registration } from "@/lib/registrations";

export interface PassImageItem {
  registration: Registration;
  event: FestEvent | undefined;
}

const CREAM = "#f3eddf";
const INK = "#08090b";
const CORAL = "#ff5b35";
const CORAL_DEEP = "#d63d1c";
const MUTED = "rgba(8, 9, 11, 0.62)";
const DISPLAY = '"Bricolage Grotesque", "Manrope", "Segoe UI", sans-serif';
const MONO = '"JetBrains Mono", "Consolas", monospace';

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + width, y, x + width, y + height, r);
  ctx.arcTo(x + width, y + height, x, y + height, r);
  ctx.arcTo(x, y + height, x, y, r);
  ctx.arcTo(x, y, x + width, y, r);
  ctx.closePath();
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth || !current) {
      current = candidate;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function drawMono(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  size: number,
  color: string,
  weight = 600,
  align: CanvasTextAlign = "left",
) {
  ctx.font = `${weight} ${size}px ${MONO}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = "alphabetic";
  ctx.fillText(text, x, y);
}

async function qrFor(url: string, size: number) {
  return QRCode.toDataURL(url, {
    width: Math.max(size * 2, 480),
    margin: 1,
    errorCorrectionLevel: "M",
    color: { dark: INK, light: CREAM },
  });
}

async function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Could not draw the QR image."));
    image.src = src;
  });
}

/**
 * Builds one PNG pass sheet for a phone number. Every registration becomes its
 * own QR in the same image so a student with several events gets one message.
 */
export async function buildPassImage({
  site,
  items,
  origin,
}: {
  site: SiteSettings;
  items: PassImageItem[];
  origin: string;
}): Promise<string> {
  const width = 1080;
  const pad = 48;
  const single = items.length === 1;
  const qrSize = single ? 340 : 216;
  const rowHeight = single ? 0 : 292;
  const headerH = 128;

  const first = items[0]?.registration;
  const mateName = first?.fullName ?? "Participant";
  const regLine = first
    ? `${first.regNumber} / ${first.year}${first.teamName ? ` / ${first.teamName}` : ""}`
    : "";

  const participantH = 126;
  const singleBlockH = single ? 880 : 0;
  const listH = single ? 0 : items.length * rowHeight + 18;
  const footerH = 68;
  const height = headerH + participantH + (single ? singleBlockH : listH) + footerH + 32;

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is not available in this browser.");

  // Base cream sheet.
  ctx.fillStyle = CREAM;
  ctx.fillRect(0, 0, width, height);

  // Header band.
  ctx.fillStyle = INK;
  ctx.fillRect(0, 0, width, headerH);
  ctx.fillStyle = CORAL;
  ctx.fillRect(0, headerH, width, 8);

  ctx.font = `800 46px ${DISPLAY}`;
  ctx.fillStyle = CREAM;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillText(site.name, pad, 62);
  drawMono(ctx, `${site.department} / Dept Day`, pad, 96, 17, "rgba(243, 237, 223, 0.62)");
  drawMono(ctx, "ENTRY PASS", width - pad, 58, 22, CORAL, 700, "right");
  drawMono(ctx, site.dates, width - pad, 94, 17, "rgba(243, 237, 223, 0.72)", 600, "right");

  // Participant block.
  let y = headerH + 8 + 54;
  drawMono(ctx, "PARTICIPANT", pad, y, 15, CORAL_DEEP, 700);
  ctx.font = `800 44px ${DISPLAY}`;
  ctx.fillStyle = INK;
  ctx.textAlign = "left";
  const nameLines = wrapLines(ctx, mateName, width - pad * 2).slice(0, 2);
  y += 48;
  for (const line of nameLines) {
    ctx.fillText(line, pad, y);
    y += 44;
  }
  drawMono(ctx, regLine, pad, Math.min(y, headerH + 8 + participantH - 10), 17, MUTED, 500);

  const qrUrls = await Promise.all(
    items.map((item) => qrFor(`${origin}/pass/${item.registration.passCode}`, qrSize)),
  );
  const qrImages = await Promise.all(qrUrls.map(loadImage));

  if (single) {
    const item = items[0];
    const reg = item.registration;
    const event = item.event;
    let blockTop = headerH + 8 + participantH + 6;

    // QR frame.
    const qrX = (width - qrSize) / 2;
    const framePad = 18;
    roundRect(ctx, qrX - framePad, blockTop, qrSize + framePad * 2, qrSize + framePad * 2, 26);
    ctx.fillStyle = "#fbf7ee";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.drawImage(qrImages[0], qrX, blockTop + framePad, qrSize, qrSize);

    let textY = blockTop + qrSize + framePad * 2 + 52;
    ctx.textAlign = "center";
    ctx.font = `800 42px ${DISPLAY}`;
    ctx.fillStyle = INK;
    const eventName = event?.name ?? reg.eventSlug;
    ctx.fillText(eventName, width / 2, textY);

    textY += 32;
    const when = event ? `${event.date}, ${event.day} / ${event.time}` : site.dates;
    drawMono(ctx, when, width / 2, textY, 17, MUTED, 500, "center");
    textY += 28;
    const where = event ? event.venue : site.venue;
    drawMono(ctx, where, width / 2, textY, 17, MUTED, 500, "center");

    textY += 56;
    ctx.font = `800 38px ${DISPLAY}`;
    ctx.fillStyle = INK;
    ctx.fillText(reg.passCode, width / 2, textY);

    textY += 24;
    const pillW = 262;
    const pillH = 46;
    roundRect(ctx, (width - pillW) / 2, textY, pillW, pillH, 23);
    ctx.fillStyle = CORAL;
    ctx.fill();
    drawMono(ctx, "SCAN AT ENTRY", width / 2, textY + 30, 18, INK, 700, "center");
  } else {
    let top = headerH + 8 + participantH;
    for (let index = 0; index < items.length; index++) {
      const { registration: reg, event } = items[index];
      const rowTop = top + index * rowHeight;
      const boxH = rowHeight - 16;

      roundRect(ctx, pad, rowTop, width - pad * 2, boxH, 26);
      ctx.fillStyle = "#fbf7ee";
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = "rgba(8, 9, 11, 0.85)";
      ctx.stroke();

      const qrX = pad + 22;
      const qrY = rowTop + (boxH - qrSize) / 2;
      roundRect(ctx, qrX - 8, qrY - 8, qrSize + 16, qrSize + 16, 16);
      ctx.fillStyle = CREAM;
      ctx.fill();
      ctx.drawImage(qrImages[index], qrX, qrY, qrSize, qrSize);

      const textX = qrX + qrSize + 34;
      const maxTextW = width - pad - 24 - textX;
      let ty = rowTop + 50;
      drawMono(ctx, `${String(index + 1).padStart(2, "0")} / ${event?.day ?? "Dept Day"}`, textX, ty, 15, CORAL_DEEP, 700);
      ty += 42;
      ctx.textAlign = "left";
      ctx.font = `800 34px ${DISPLAY}`;
      ctx.fillStyle = INK;
      ctx.fillText(event?.name ?? reg.eventSlug, textX, ty, maxTextW);

      ty += 32;
      drawMono(ctx, event ? `${event.date} / ${event.time}` : site.dates, textX, ty, 15, MUTED, 500);
      ty += 24;
      const venueLines = wrapLines(ctx, event?.venue ?? site.venue, maxTextW).slice(0, 1);
      drawMono(ctx, venueLines[0] ?? "", textX, ty, 15, MUTED, 500);

      ty += 44;
      ctx.font = `800 30px ${DISPLAY}`;
      ctx.fillStyle = INK;
      ctx.fillText(reg.passCode, textX, ty);

      ty += 14;
      const pillW = 214;
      const pillH = 38;
      roundRect(ctx, textX, ty, pillW, pillH, 19);
      ctx.fillStyle = CORAL;
      ctx.fill();
      drawMono(ctx, "SCAN AT ENTRY", textX + pillW / 2, ty + 25, 15, INK, 700, "center");
    }
  }

  // Footer.
  const footY = height - 34;
  ctx.strokeStyle = "rgba(8, 9, 11, 0.18)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(pad, footY - 34);
  ctx.lineTo(width - pad, footY - 34);
  ctx.stroke();
  const footText = single
    ? `${site.name} / ${site.dates} / ${site.venue}`
    : "One QR per event. Scan each pass at the registration desk.";
  drawMono(ctx, footText, width / 2, footY, 15, MUTED, 600, "center");

  return canvas.toDataURL("image/png");
}

export function dataUrlToBlob(dataUrl: string) {
  const [header, body] = dataUrl.split(",");
  const mime = /data:([^;]+);base64/.exec(header)?.[1] ?? "image/png";
  const binary = atob(body);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type: mime });
}

export function dataUrlToFile(dataUrl: string, filename: string) {
  return new File([dataUrlToBlob(dataUrl)], filename, { type: "image/png" });
}
