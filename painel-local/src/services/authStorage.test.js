import {beforeEach,afterEach,expect,test,vi} from 'vitest';

let stored;
beforeEach(()=>{
  vi.resetModules();
  stored=null;
  sessionStorage.clear();
  window.panelAuthVault={available:vi.fn().mockResolvedValue(true),get:vi.fn(async()=>stored),set:vi.fn(async value=>{stored=value;}),clear:vi.fn(async()=>{stored=null;})};
});
afterEach(()=>{delete window.panelAuthVault;sessionStorage.clear();vi.useRealTimers();});

test('restores the encrypted development session only within one hour',async()=>{
  vi.useFakeTimers();vi.setSystemTime(new Date('2026-11-30T20:00:00Z'));
  const {authStorage,setRememberDevice}=await import('./authStorage');
  await setRememberDevice(true);
  await authStorage.setItem('auth','session-value');
  expect(JSON.parse(stored).expiresAt).toBe(Date.now()+3600000);
  sessionStorage.clear();
  vi.resetModules();
  expect(await (await import('./authStorage')).authStorage.getItem('auth')).toBe('session-value');
  sessionStorage.clear();vi.advanceTimersByTime(3600001);vi.resetModules();
  expect(await (await import('./authStorage')).authStorage.getItem('auth')).toBeNull();
  expect(window.panelAuthVault.clear).toHaveBeenCalled();
});

test('sign out clears the remembered session',async()=>{
  const {authStorage,setRememberDevice}=await import('./authStorage');
  await setRememberDevice(true);await authStorage.setItem('auth','session-value');
  await authStorage.removeItem('auth');
  expect(stored).toBeNull();
  expect(sessionStorage.getItem('auth')).toBeNull();
});
