import React from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

const api = vi.hoisted(() => ({
  authorizeAssistant: vi.fn(),
  clearAdminToken: vi.fn(),
  enrollMfa: vi.fn(),
  getAuthState: vi.fn(),
  signIn: vi.fn(),
  setRememberDevice: vi.fn(),
  updatePassword: vi.fn(),
  verifyMfa: vi.fn(),
}));
vi.mock("./services/adminApi", () => api);
const development = vi.hoisted(() => ({ status: vi.fn(() => ({enabled:false,authorized:false})), authorize: vi.fn(), revoke: vi.fn() }));
vi.mock('./services/developmentWrites',()=>({developmentWritesStatus:development.status,authorizeDevelopmentWrites:development.authorize,revokeDevelopmentWrites:development.revoke}));
vi.mock("./OffersWorkspace", () => ({ default: () => <div>Área de ofertas</div> }));

import AdminPanel from "./AdminPanel";

beforeEach(() => {
  api.getAuthState.mockResolvedValue({ step: "ready", factors: [{ id: "factor" }] });
  api.authorizeAssistant.mockResolvedValue("fresh-aal2-token");
  api.setRememberDevice.mockResolvedValue(undefined);
  development.status.mockReturnValue({enabled:false,authorized:false});
  window.panelAssistant = {
    onState: vi.fn(() => () => {}),
    start: vi.fn().mockResolvedValue({ active: true, expiresAt: Date.now() + 60 * 60 * 1000 }),
    stop: vi.fn().mockResolvedValue({ active: false }),
  };
  window.panelVisualInspection = { status: vi.fn().mockResolvedValue({enabled:false,assistantActive:false}), setEnabled: vi.fn().mockResolvedValue({enabled:true}) };
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  localStorage.clear();
  delete window.panelAssistant;
  delete window.panelVisualInspection;
});

test("requires an active assisted session and explicit setting for visual inspection",async()=>{
  render(<AdminPanel/>);
  fireEvent.click(await screen.findByRole('button',{name:'Configurações'}));
  const checkbox=screen.getByRole('checkbox',{name:/Autorizar inspeção visual/});
  expect(checkbox.checked).toBe(false);
  expect(checkbox.disabled).toBe(true);
  window.panelVisualInspection.status.mockResolvedValue({enabled:false,assistantActive:true});
  fireEvent.click(screen.getByRole('button',{name:'Autorizar modo assistido'}));
  expect(screen.getByRole('dialog',{name:'Autorizar por 1 hora'})).toBeTruthy();
  expect(window.panelVisualInspection.setEnabled).not.toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText('Código do autenticador'),{target:{value:'123456'}});
  fireEvent.click(screen.getByRole('button',{name:'Autorizar conexão'}));
  await screen.findByRole('dialog',{name:'Configurações do app'});
  const enabledCheckbox=screen.getByRole('checkbox',{name:/Autorizar inspeção visual/});
  expect(enabledCheckbox.disabled).toBe(false);
  expect(enabledCheckbox.checked).toBe(false);
  fireEvent.click(enabledCheckbox);
  await waitFor(()=>expect(window.panelVisualInspection.setEnabled).toHaveBeenCalledWith(true));
});

test("requires the phone authenticator code before opening a one hour assisted session", async () => {
  render(<AdminPanel />);
  fireEvent.click(await screen.findByRole("button", { name: "Ativar modo assistido" }));
  const code = screen.getByLabelText("Código do autenticador");
  expect(document.querySelectorAll(".otp-cell")).toHaveLength(6);
  fireEvent.change(code, { target: { value: "123456" } });
  expect([...document.querySelectorAll(".otp-cell")].map(cell => cell.textContent).join("")).toBe("123456");
  fireEvent.click(screen.getByRole("button", { name: "Autorizar conexão" }));
  await waitFor(() => expect(api.authorizeAssistant).toHaveBeenCalledWith("123456"));
  expect(window.panelAssistant.start).toHaveBeenCalledWith("fresh-aal2-token");
  expect(await screen.findByText("Codex conectado")).toBeTruthy();
});

test("remembers only the last successful login email", async () => {
  localStorage.setItem("bpv-last-admin-email-v1", "lembrado@example.com");
  api.getAuthState.mockResolvedValue({ step: "login", factors: [] });
  api.signIn.mockResolvedValue({ step: "challenge", factors: [{ id: "factor" }] });
  render(<AdminPanel />);
  const email = await screen.findByLabelText("E-mail");
  expect(email.value).toBe("lembrado@example.com");
  fireEvent.change(screen.getByLabelText("Senha"), { target: { value: "segredo-nao-salvo" } });
  fireEvent.click(screen.getByRole("button", { name: "Entrar no painel" }));
  await waitFor(() => expect(api.signIn).toHaveBeenCalledWith("lembrado@example.com", "segredo-nao-salvo"));
  expect(localStorage.getItem("bpv-last-admin-email-v1")).toBe("lembrado@example.com");
  expect(JSON.stringify(localStorage)).not.toContain("segredo-nao-salvo");
  expect(api.setRememberDevice).toHaveBeenCalledWith(false);
});

test("development access is an explicit login choice", async () => {
  api.getAuthState.mockResolvedValue({ step: "login", factors: [] });
  api.signIn.mockResolvedValue({ step: "challenge", factors: [{ id: "factor" }] });
  render(<AdminPanel />);
  fireEvent.change(await screen.findByLabelText("E-mail"), { target: { value: "admin@example.com" } });
  fireEvent.change(screen.getByLabelText("Senha"), { target: { value: "segredo" } });
  fireEvent.click(screen.getByRole("checkbox", { name: /Manter acesso por 1 hora/ }));
  fireEvent.click(screen.getByRole("button", { name: "Entrar no painel" }));
  await waitFor(() => expect(api.setRememberDevice).toHaveBeenCalledWith(true));
});

test('server sends require a separate authenticator code in development mode',async()=>{
  development.status.mockReturnValue({enabled:true,authorized:false});
  render(<AdminPanel/>);
  fireEvent.click(await screen.findByRole('button',{name:'Autorizar envios'}));
  expect(development.authorize).not.toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText('Código do autenticador'),{target:{value:'123456'}});
  fireEvent.click(screen.getByRole('button',{name:'Confirmar ação'}));
  await waitFor(()=>expect(api.authorizeAssistant).toHaveBeenCalledWith('123456'));
  await waitFor(()=>expect(development.authorize).toHaveBeenCalledOnce());
});
