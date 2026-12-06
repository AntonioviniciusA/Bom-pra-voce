"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { app, BrowserWindow } = require("electron");

// Electron may outlive the terminal that launched this utility on Windows.
// It reports diagnostics through result files, so a closed pipe is harmless.
process.stdout?.on("error", () => {});
process.stderr?.on("error", () => {});

async function main() {
  const [source, destination, rawTolerance, mode, maskPath] = process.argv.slice(2);
  if (!source || !destination) throw new Error("Informe origem e destino.");
  const tolerance = rawTolerance === undefined ? 28 : Number(rawTolerance);
  if (!Number.isInteger(tolerance) || tolerance < 5 || tolerance > 75) throw new Error("Tolerância inválida.");
  if (mode && mode !== "mask") throw new Error("Modo inválido.");
  const { removeConnectedBackground } = await import("../src/services/imageBackground.js");
  const file = fs.readFileSync(path.resolve(source));
  const maskFile = mode === "mask" ? fs.readFileSync(path.resolve(maskPath)) : null;
  const maskMime = mode === "mask" && path.extname(maskPath).toLowerCase() === ".svg" ? "image/svg+xml" : "image/png";
  const mime = path.extname(source).toLowerCase() === ".webp" ? "image/webp" : "image/png";
  const window = new BrowserWindow({ show: false, webPreferences: { sandbox: true, contextIsolation: true } });
  try {
    await window.loadURL("about:blank");
    const cutoutFunction = removeConnectedBackground.toString();
    const script = `(${async function (dataUrl, cutoutSource, tolerance, mode, maskDataUrl) {
      const image = new Image();
      image.src = dataUrl;
      await image.decode();
      const canvas = document.createElement("canvas");
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      const context = canvas.getContext("2d", { willReadFrequently: true });
      context.drawImage(image, 0, 0);
      const original = context.getImageData(0, 0, canvas.width, canvas.height);
      const cutout = mode === "mask" ? { data: new Uint8ClampedArray(original.data), removedPixels: 0 }
        : (0, eval)("(" + cutoutSource + ")")(original, tolerance);
      if (mode !== "mask" && (cutout.removedPixels < canvas.width * canvas.height * 0.1 || cutout.removedPixels > canvas.width * canvas.height * 0.9))
        throw new Error("Área removida fora do intervalo esperado.");
      if (mode === "mask") {
        const mask = new Image();
        mask.src = maskDataUrl;
        await mask.decode();
        if (mask.naturalWidth !== canvas.width || mask.naturalHeight !== canvas.height) throw new Error("Máscara em proporção incorreta.");
        const maskCanvas = document.createElement("canvas");
        maskCanvas.width = canvas.width; maskCanvas.height = canvas.height;
        const maskContext = maskCanvas.getContext("2d", { willReadFrequently: true });
        maskContext.drawImage(mask, 0, 0);
        const maskData = maskContext.getImageData(0, 0, canvas.width, canvas.height).data;
        for (let index = 0; index < cutout.data.length; index += 4) {
          cutout.data[index] = original.data[index];
          cutout.data[index + 1] = original.data[index + 1];
          cutout.data[index + 2] = original.data[index + 2];
          cutout.data[index + 3] = maskData[index + 3];
        }
      }
      context.putImageData(new ImageData(cutout.data, canvas.width, canvas.height), 0, 0);
      return { width: canvas.width, height: canvas.height, removedPixels: cutout.removedPixels,
        png: canvas.toDataURL("image/png").split(",")[1] };
    }.toString()})(${JSON.stringify(`data:${mime};base64,${file.toString("base64")}`)},${JSON.stringify(cutoutFunction)},${tolerance},${JSON.stringify(mode || "")},${JSON.stringify(maskFile ? `data:${maskMime};base64,${maskFile.toString("base64")}` : null)})`;
    const result = await window.webContents.executeJavaScript(script);
    fs.mkdirSync(path.dirname(path.resolve(destination)), { recursive: true });
    fs.writeFileSync(path.resolve(destination), Buffer.from(result.png, "base64"));
    fs.writeFileSync(path.resolve(destination) + ".json", JSON.stringify({ width: result.width, height: result.height,
      removedPixels: result.removedPixels, path: path.resolve(destination) }) + "\n");
  } finally { window.close(); }
}

app.whenReady().then(main).then(() => app.quit(), error => {
  const destination = process.argv[3] ? path.resolve(process.argv[3]) : path.resolve("cutout-product-images");
  try { fs.writeFileSync(destination + ".error.txt", String(error.stack || error)); } catch {}
  app.exit(1);
});
