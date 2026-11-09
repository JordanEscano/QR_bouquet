import QRCode from "qrcode";
import jsQR from "jsqr";

export function buildMatrix(text) {
  const q = QRCode.create(text, { errorCorrectionLevel: "M" });
  return { size: q.modules.size, data: q.modules.data };
}

function loadImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => reject(new Error("bad image"));
    img.src = url;
  });
}

// Returns the text inside a QR code image, or null if none is found.
export async function decodeFile(file) {
  const img = await loadImage(file);
  const k = Math.min(1, 1200 / Math.max(img.width, img.height));
  const c = document.createElement("canvas");
  c.width = Math.round(img.width * k);
  c.height = Math.round(img.height * k);
  const ctx = c.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, c.width, c.height);
  const d = ctx.getImageData(0, 0, c.width, c.height);
  return jsQR(d.data, d.width, d.height, { inversionAttempts: "attemptBoth" })?.data ?? null;
}
