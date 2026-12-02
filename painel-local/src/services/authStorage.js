let rememberDevice = false;
let rememberUntil = 0;
const ONE_HOUR = 60 * 60 * 1000;

export const developmentSessionActive = () => rememberDevice && Date.now() < rememberUntil;
export const developmentModeEnabled = () => rememberDevice;

export const authStorage = {
  async getItem(key) {
    const current = sessionStorage.getItem(key);
    if (current) return current;
    try {
      const raw = await window.panelAuthVault?.get();
      if (!raw) return null;
      const saved = JSON.parse(raw);
      if (saved.expiresAt <= Date.now() || typeof saved.value !== 'string') { await window.panelAuthVault.clear(); return null; }
      rememberDevice = true;
      rememberUntil = saved.expiresAt;
      sessionStorage.setItem(key, saved.value);
      return saved.value;
    } catch { return null; }
  },
  async setItem(key, value) {
    sessionStorage.setItem(key, value);
    if (developmentSessionActive()) await window.panelAuthVault.set(JSON.stringify({value,expiresAt:rememberUntil}));
  },
  async removeItem(key) {
    sessionStorage.removeItem(key);
    rememberDevice = false;
    rememberUntil = 0;
    await window.panelAuthVault?.clear();
  },
};

export async function setRememberDevice(enabled) {
  if (enabled && (!window.panelAuthVault || !await window.panelAuthVault.available())) {
    throw new Error('O armazenamento protegido não está disponível neste computador.');
  }
  rememberDevice = enabled === true;
  rememberUntil = enabled ? Date.now() + ONE_HOUR : 0;
  if (!rememberDevice) await window.panelAuthVault?.clear();
}
