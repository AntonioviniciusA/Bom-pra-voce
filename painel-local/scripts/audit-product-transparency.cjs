"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { app, BrowserWindow } = require("electron");

process.stdout?.on("error", () => {});
process.stderr?.on("error", () => {});

async function main() {
  const directory = path.resolve(process.argv[2] || "");
  const report = path.resolve(process.argv[3] || path.join(directory, "transparency-audit.jsonl"));
  if (!fs.statSync(directory).isDirectory()) throw new Error("Diretório inválido.");
  fs.writeFileSync(report, "");
  const window = new BrowserWindow({ show: false, webPreferences: { sandbox: true, contextIsolation: true } });
  try {
    await window.loadURL("about:blank");
    for (const name of fs.readdirSync(directory).filter(value => /\.(?:png|webp)$/i.test(value))) {
      const file = fs.readFileSync(path.join(directory, name));
      const mime = name.endsWith(".png") ? "image/png" : "image/webp";
      const dataUrl = `data:${mime};base64,${file.toString("base64")}`;
      const script = `(${async function (dataUrl) {
        const image = new Image(); image.src = dataUrl; await image.decode();
        const canvas = document.createElement("canvas"); canvas.width = image.naturalWidth; canvas.height = image.naturalHeight;
        const context = canvas.getContext("2d", { willReadFrequently: true }); context.drawImage(image, 0, 0);
        const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
        let transparent = 0, borderTransparent = 0, borderPixels = 0;
        for (let y = 0; y < canvas.height; y++) for (let x = 0; x < canvas.width; x++) {
          const alpha = data[(y * canvas.width + x) * 4 + 3];
          if (alpha === 0) transparent++;
          if (x === 0 || y === 0 || x === canvas.width - 1 || y === canvas.height - 1) { borderPixels++; if (alpha === 0) borderTransparent++; }
        }
        return { width: canvas.width, height: canvas.height, transparentFraction: transparent / (canvas.width * canvas.height), borderTransparentFraction: borderTransparent / borderPixels };
      }.toString()})(${JSON.stringify(dataUrl)})`;
      fs.appendFileSync(report, JSON.stringify({ name, ...await window.webContents.executeJavaScript(script) }) + "\n");
    }
  } finally { window.close(); }
}

app.whenReady().then(main).then(() => app.quit(), error => {
  const report = process.argv[3] ? path.resolve(process.argv[3]) : path.resolve("audit-product-transparency");
  try { fs.writeFileSync(report + ".error.txt", String(error.stack || error)); } catch {}
  app.exit(1);
});
