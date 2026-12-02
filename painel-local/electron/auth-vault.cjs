"use strict";

const fs = require("node:fs/promises");
const path = require("node:path");

function createAuthVault({ app, ipcMain, safeStorage, window }) {
  const file = path.join(app.getPath("userData"), "admin-session.enc");
  const allowed = event => event.sender === window.webContents;
  const available = async () => process.platform === "win32" && await safeStorage.isAsyncEncryptionAvailable();
  ipcMain.handle("bpv-auth-vault-available", async event => { if (!allowed(event)) throw new Error("FORBIDDEN"); return available(); });
  ipcMain.handle("bpv-auth-vault-get", async event => {
    if (!allowed(event)) throw new Error("FORBIDDEN");
    if (!await available()) return null;
    try {
      const encrypted = await fs.readFile(file);
      const decrypted = await safeStorage.decryptStringAsync(encrypted);
      return decrypted.result;
    } catch (error) {
      if (error.code !== "ENOENT") await fs.rm(file, { force: true }).catch(() => {});
      return null;
    }
  });
  ipcMain.handle("bpv-auth-vault-set", async (event, value) => {
    if (!allowed(event)) throw new Error("FORBIDDEN");
    if (typeof value !== "string" || value.length > 32768 || !await available()) throw new Error("SECURE_STORAGE_UNAVAILABLE");
    const encrypted = await safeStorage.encryptStringAsync(value);
    await fs.mkdir(path.dirname(file), { recursive: true });
    const temporary = `${file}.${process.pid}.tmp`;
    try { await fs.writeFile(temporary, encrypted, { mode: 0o600 }); await fs.rename(temporary, file); }
    finally { await fs.rm(temporary, { force: true }).catch(() => {}); }
    return true;
  });
  ipcMain.handle("bpv-auth-vault-clear", async event => {
    if (!allowed(event)) throw new Error("FORBIDDEN");
    await fs.rm(file, { force: true });
    return true;
  });
  return () => { for (const action of ["available", "get", "set", "clear"]) ipcMain.removeHandler(`bpv-auth-vault-${action}`); };
}

module.exports = { createAuthVault };
