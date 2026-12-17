import { jsPDF } from "jspdf";
import { GIFEncoder, quantize, applyPalette } from "gifenc";

export type SlipExportFormat = "pdf" | "png" | "jpg" | "gif";

export interface ValuationSlipData {
  slipId: string;
  generatedAt: string;
  countryName: string;
  countryCode: string;
  currencyCode: string;
  currencySymbol: string;
  purity: string;
  purityPct: string;
  weightAmount: number;
  weightUnit: string;
  totalGrams: number;
  ratePerGram: number;
  ratePerVori: number;
  ratePerOunce: number;
  pureGoldValue: number;
  makingChargePct: number;
  makingValue: number;
  taxLabel: string;
  taxValue: number;
  totalPayable: number;
}

function fmtMoney(symbol: string, val: number): string {
  return `${symbol} ${val.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function renderSlipToCanvas(data: ValuationSlipData, scale = 2): HTMLCanvasElement {
  const width = 760;
  const height = 980;

  const canvas = document.createElement("canvas");
  canvas.width = width * scale;
  canvas.height = height * scale;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas 2D context is not available.");
  }

  ctx.scale(scale, scale);

  const sansFont = '"Outfit", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  const monoFont = '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';

  // Crisp off-white sheet background
  ctx.fillStyle = "#f8fafc";
  ctx.fillRect(0, 0, width, height);

  // Outer white receipt card
  const cardX = 28;
  const cardY = 28;
  const cardW = width - 56;
  const cardH = height - 56;

  ctx.save();
  ctx.shadowColor = "rgba(15, 23, 42, 0.08)";
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 8;
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 20);
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.restore();

  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 20);
  ctx.strokeStyle = "#e2e8f0";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Top gold accent bar clipped to top of card
  ctx.save();
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 20);
  ctx.clip();
  const accentGrad = ctx.createLinearGradient(cardX, cardY, cardX + cardW, cardY);
  accentGrad.addColorStop(0, "#b5891b");
  accentGrad.addColorStop(0.5, "#f59e0b");
  accentGrad.addColorStop(1, "#9a7311");
  ctx.fillStyle = accentGrad;
  ctx.fillRect(cardX, cardY, cardW, 8);
  ctx.restore();

  const padX = cardX + 40;
  const rightX = cardX + cardW - 40;
  let cursorY = cardY + 52;

  // Brand Header Left
  ctx.fillStyle = "#0f172a";
  ctx.font = `800 28px ${sansFont}`;
  ctx.textAlign = "left";
  ctx.fillText("GoldMonitor", padX, cursorY);
  const gmWidth = ctx.measureText("GoldMonitor").width;
  ctx.fillStyle = "#b5891b";
  ctx.fillText(".org", padX + gmWidth, cursorY);

  ctx.fillStyle = "#64748b";
  ctx.font = `700 11px ${sansFont}`;
  ctx.fillText("OFFICIAL GOLD VALUATION SLIP", padX, cursorY + 22);

  // Slip Metadata Right
  ctx.textAlign = "right";
  ctx.fillStyle = "#0f172a";
  ctx.font = `700 12px ${monoFont}`;
  ctx.fillText(`REF: ${data.slipId}`, rightX, cursorY - 2);

  ctx.fillStyle = "#64748b";
  ctx.font = `500 12px ${sansFont}`;
  ctx.fillText(data.generatedAt, rightX, cursorY + 18);

  // Divider
  cursorY += 42;
  ctx.strokeStyle = "#e2e8f0";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(padX, cursorY);
  ctx.lineTo(rightX, cursorY);
  ctx.stroke();

  // Market & Specification Grid (2x2)
  cursorY += 22;
  const specBoxW = rightX - padX;
  const specBoxH = 124;
  drawRoundedRect(ctx, padX, cursorY, specBoxW, specBoxH, 14);
  ctx.fillStyle = "#f8fafc";
  ctx.fill();
  ctx.strokeStyle = "#e2e8f0";
  ctx.lineWidth = 1;
  ctx.stroke();

  const colMid = padX + specBoxW / 2;
  // Vertical & horizontal internal dividers
  ctx.beginPath();
  ctx.moveTo(colMid, cursorY + 14);
  ctx.lineTo(colMid, cursorY + specBoxH - 14);
  ctx.moveTo(padX + 18, cursorY + specBoxH / 2);
  ctx.lineTo(rightX - 18, cursorY + specBoxH / 2);
  ctx.strokeStyle = "#e2e8f0";
  ctx.stroke();

  const maxCellTextW = specBoxW / 2 - 36;
  const drawSpecCell = (x: number, y: number, label: string, value: string) => {
    ctx.textAlign = "left";
    ctx.fillStyle = "#64748b";
    ctx.font = `700 10px ${sansFont}`;
    ctx.fillText(label.toUpperCase(), x, y, maxCellTextW);
    ctx.fillStyle = "#0f172a";
    ctx.font = `700 15px ${sansFont}`;
    ctx.fillText(value, x, y + 20, maxCellTextW);
  };

  drawSpecCell(
    padX + 20,
    cursorY + 24,
    "Market / Currency",
    `${data.countryName} (${data.currencyCode})`
  );
  drawSpecCell(
    colMid + 20,
    cursorY + 24,
    "Metal & Purity",
    `${data.purity}${data.purity === "Silver" ? "" : " Gold"} (${data.purityPct})`
  );
  drawSpecCell(
    padX + 20,
    cursorY + specBoxH / 2 + 24,
    "Entered Weight",
    `${data.weightAmount} ${data.weightUnit} (${data.totalGrams.toFixed(3)} g)`
  );
  drawSpecCell(
    colMid + 20,
    cursorY + specBoxH / 2 + 24,
    "Live Spot Rate / Gram",
    fmtMoney(data.currencySymbol, data.ratePerGram)
  );

  // Hero Navy Total Box
  cursorY += specBoxH + 24;
  const heroH = 148;
  drawRoundedRect(ctx, padX, cursorY, specBoxW, heroH, 16);
  const navyGrad = ctx.createLinearGradient(padX, cursorY, padX + specBoxW, cursorY + heroH);
  navyGrad.addColorStop(0, "#0c1e34");
  navyGrad.addColorStop(0.55, "#112948");
  navyGrad.addColorStop(1, "#071322");
  ctx.fillStyle = navyGrad;
  ctx.fill();

  // Market pill inside hero top-right
  const badgeText = `${data.countryCode} • ${data.purity}`;
  ctx.font = `700 12px ${sansFont}`;
  const badgeW = ctx.measureText(badgeText).width + 24;
  drawRoundedRect(ctx, rightX - 24 - badgeW, cursorY + 20, badgeW, 28, 14);
  ctx.fillStyle = "rgba(255, 255, 255, 0.12)";
  ctx.fill();
  ctx.textAlign = "center";
  ctx.fillStyle = "#e2e8f0";
  ctx.fillText(badgeText, rightX - 24 - badgeW / 2, cursorY + 38);

  ctx.textAlign = "left";
  ctx.fillStyle = "#94a3b8";
  ctx.font = `700 12px ${sansFont}`;
  ctx.fillText("TOTAL ESTIMATED PAYABLE", padX + 26, cursorY + 38);

  const totalText = fmtMoney(data.currencySymbol, data.totalPayable);
  let totalFontSize = 42;
  ctx.font = `800 ${totalFontSize}px ${monoFont}`;
  const maxTotalWidth = specBoxW - 52;
  while (ctx.measureText(totalText).width > maxTotalWidth && totalFontSize > 22) {
    totalFontSize -= 2;
    ctx.font = `800 ${totalFontSize}px ${monoFont}`;
  }
  ctx.fillStyle = "#fbbf24";
  ctx.fillText(totalText, padX + 26, cursorY + 92, maxTotalWidth);

  ctx.fillStyle = "#cbd5e1";
  ctx.font = `500 13px ${sansFont}`;
  ctx.fillText(
    `Weight: ${data.weightAmount} ${data.weightUnit} (${data.totalGrams.toFixed(2)} g)  •  Purity: ${data.purity}`,
    padX + 26,
    cursorY + 124,
    maxTotalWidth
  );

  // Itemized Valuation Breakdown Section
  cursorY += heroH + 30;
  ctx.textAlign = "left";
  ctx.fillStyle = "#64748b";
  ctx.font = `700 11px ${sansFont}`;
  ctx.fillText("VALUATION BREAKDOWN", padX, cursorY);

  cursorY += 14;
  const rows: Array<{ label: string; value: string; highlight?: boolean; dividerBefore?: boolean }> = [
    {
      label: `Pure ${data.purity === "Silver" ? "Silver" : "Gold"} Value (${data.totalGrams.toFixed(2)} g)`,
      value: fmtMoney(data.currencySymbol, data.pureGoldValue),
    },
    {
      label: `Making / Wastage Charge (${data.makingChargePct}%)`,
      value: fmtMoney(data.currencySymbol, data.makingValue),
    },
    {
      label: data.taxLabel,
      value: fmtMoney(data.currencySymbol, data.taxValue),
    },
    {
      label: "Spot Rate / Gram",
      value: fmtMoney(data.currencySymbol, data.ratePerGram),
      dividerBefore: true,
    },
    {
      label: "Spot Rate / Vori (Bhori)",
      value: fmtMoney(data.currencySymbol, data.ratePerVori),
    },
    {
      label: "Spot Rate / Troy Ounce",
      value: fmtMoney(data.currencySymbol, data.ratePerOunce),
    },
  ];

  rows.forEach((row) => {
    if (row.dividerBefore) {
      cursorY += 10;
      ctx.strokeStyle = "#e2e8f0";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(padX, cursorY);
      ctx.lineTo(rightX, cursorY);
      ctx.stroke();
      cursorY += 12;
    }

    cursorY += 32;
    ctx.textAlign = "left";
    ctx.fillStyle = "#334155";
    ctx.font = `600 15px ${sansFont}`;
    ctx.fillText(row.label, padX, cursorY);

    ctx.textAlign = "right";
    ctx.fillStyle = "#0f172a";
    ctx.font = `700 16px ${monoFont}`;
    ctx.fillText(row.value, rightX, cursorY);

    cursorY += 12;
    ctx.strokeStyle = "#f1f5f9";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padX, cursorY);
    ctx.lineTo(rightX, cursorY);
    ctx.stroke();
  });

  // Grand Total Summary Bar
  cursorY += 18;
  drawRoundedRect(ctx, padX, cursorY, specBoxW, 56, 12);
  ctx.fillStyle = "#fffbeb";
  ctx.fill();
  ctx.strokeStyle = "#fcd34d";
  ctx.lineWidth = 1.25;
  ctx.stroke();

  ctx.textAlign = "left";
  ctx.fillStyle = "#78350f";
  ctx.font = `800 15px ${sansFont}`;
  ctx.fillText("TOTAL PAYABLE AMOUNT", padX + 20, cursorY + 34);

  ctx.textAlign = "right";
  ctx.fillStyle = "#78350f";
  ctx.font = `800 20px ${monoFont}`;
  ctx.fillText(fmtMoney(data.currencySymbol, data.totalPayable), rightX - 20, cursorY + 35);

  // Footer Verification Note
  const footerY = cardY + cardH - 36;
  ctx.strokeStyle = "#e2e8f0";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(padX, footerY - 22);
  ctx.lineTo(rightX, footerY - 22);
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.fillStyle = "#64748b";
  ctx.font = `600 11px ${sansFont}`;
  ctx.fillText(
    "Calculated dynamically using verified spot feeds on GoldMonitor.org",
    width / 2,
    footerY
  );
  ctx.fillStyle = "#94a3b8";
  ctx.font = `500 10px ${sansFont}`;
  ctx.fillText(
    "Indicative bullion & jewellery valuation receipt. Confirm final retail invoice at purchase.",
    width / 2,
    footerY + 16
  );

  return canvas;
}

function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.style.display = "none";
  document.body.appendChild(link);
  link.click();
  setTimeout(() => {
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, 1000);
}

function canvasToBlob(canvas: HTMLCanvasElement, mime: string, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error(`Failed to generate ${mime} image.`));
      },
      mime,
      quality
    );
  });
}

export async function downloadValuationSlip(
  data: ValuationSlipData,
  format: SlipExportFormat
): Promise<void> {
  if (typeof document !== "undefined" && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed with fallback fonts if font readiness check rejects
    }
  }

  const safeCode = data.countryCode.replace(/[^A-Za-z0-9_-]/g, "");
  const safePurity = data.purity.replace(/[^A-Za-z0-9_-]/g, "");
  const baseFilename = `GoldMonitor-Valuation-Slip-${safeCode}-${safePurity}`;

  if (format === "png") {
    const canvas = renderSlipToCanvas(data, 2);
    const blob = await canvasToBlob(canvas, "image/png");
    triggerBlobDownload(blob, `${baseFilename}.png`);
    return;
  }

  if (format === "jpg") {
    const canvas = renderSlipToCanvas(data, 2);
    const blob = await canvasToBlob(canvas, "image/jpeg", 0.95);
    triggerBlobDownload(blob, `${baseFilename}.jpg`);
    return;
  }

  if (format === "gif") {
    // Render crisp 1.5x canvas for fast, sharp 256-color GIF89a encoding
    const canvas = renderSlipToCanvas(data, 1.5);
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D context is not available.");
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const palette = quantize(imageData.data, 256);
    const indexed = applyPalette(imageData.data, palette);
    const gif = GIFEncoder();
    gif.writeFrame(indexed, canvas.width, canvas.height, { palette });
    gif.finish();
    const bytes = gif.bytes();
    const exactBytes = new Uint8Array(bytes);
    const blob = new Blob([exactBytes], { type: "image/gif" });
    triggerBlobDownload(blob, `${baseFilename}.gif`);
    return;
  }

  if (format === "pdf") {
    const canvas = renderSlipToCanvas(data, 2);
    const imgDataUrl = canvas.toDataURL("image/png");
    const doc = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: "a4",
      compress: true,
    });

    doc.setProperties({
      title: `GoldMonitor Valuation Slip - ${data.countryName} (${data.purity})`,
      subject: "Official Gold Valuation Slip",
      creator: "GoldMonitor.org",
    });

    const pageWidth = doc.internal.pageSize.getWidth(); // 210mm
    const pageHeight = doc.internal.pageSize.getHeight(); // 297mm
    const margin = 12;
    const maxW = pageWidth - margin * 2;
    const maxH = pageHeight - margin * 2;
    const aspect = canvas.width / canvas.height;

    let drawW = maxW;
    let drawH = drawW / aspect;
    if (drawH > maxH) {
      drawH = maxH;
      drawW = drawH * aspect;
    }

    const x = (pageWidth - drawW) / 2;
    const y = (pageHeight - drawH) / 2;

    doc.addImage(imgDataUrl, "PNG", x, y, drawW, drawH, undefined, "FAST");
    doc.save(`${baseFilename}.pdf`);
  }
}
