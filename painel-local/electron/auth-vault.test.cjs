"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const { createAuthVault } = require("./auth-vault.cjs");

test("the vault round-trips an encrypted session only for its window and clears it", async () => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), "bpv-auth-vault-test-"));
  const handlers = new Map();
  const owner = {};
  const ipcMain = { handle: (name, handler) => handlers.set(name, handler), removeHandler: name => handlers.delete(name) };
  const safeStorage = {
    isAsyncEncryptionAvailable: async () => true,
    encryptStringAsync: async value => Buffer.from(`encrypted:${value}`),
    decryptStringAsync: async value => ({ result: value.toString().replace(/^encrypted:/, "") }),
  };
  const dispose = createAuthVault({ app: { getPath: () => directory }, ipcMain, safeStorage, window: { webContents: owner } });
  try {
    await assert.rejects(handlers.get("bpv-auth-vault-set")({ sender: {} }, "session"), /FORBIDDEN/);
    assert.equal(await handlers.get("bpv-auth-vault-get")({ sender: owner }), null);
    await handlers.get("bpv-auth-vault-set")({ sender: owner }, "session");
    assert.equal(await handlers.get("bpv-auth-vault-get")({ sender: owner }), "session");
    const onDisk = await fs.readFile(path.join(directory, "admin-session.enc"), "utf8");
    assert.notEqual(onDisk, "session");
    await handlers.get("bpv-auth-vault-clear")({ sender: owner });
    assert.equal(await handlers.get("bpv-auth-vault-get")({ sender: owner }), null);
  } finally {
    dispose();
    await fs.rm(directory, { recursive: true, force: true });
  }
});
