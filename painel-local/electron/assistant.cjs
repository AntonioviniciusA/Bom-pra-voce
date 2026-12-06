"use strict";

const crypto = require("node:crypto");
const fs = require("node:fs");
const http = require("node:http");
const os = require("node:os");
const path = require("node:path");

const SESSION_MS = 60 * 60 * 1000;
const MAX_BODY_BYTES = 12 * 1024 * 1024;
const USER_IDLE_MS = 2500;

function decodeJwtPayload(token) {
  try {
    const encoded = String(token || "").split(".")[1];
    if (!encoded) return null;
    return JSON.parse(Buffer.from(encoded, "base64url").toString("utf8"));
  } catch {
    return null;
  }
}

function freshAal2Token(token, now = Date.now()) {
  const payload = decodeJwtPayload(token);
  if (!payload || payload.aal !== "aal2" || !Number.isInteger(payload.iat)) return false;
  const age = now - payload.iat * 1000;
  return age >= -30_000 && age <= 2 * 60 * 1000;
}

function json(response, status, body) {
  const payload = Buffer.from(JSON.stringify(body));
  response.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "content-length": payload.length,
    "cache-control": "no-store",
  });
  response.end(payload);
}

function readJson(request) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    request.on("data", (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(Object.assign(new Error("Payload muito grande."), { status: 413 }));
        request.destroy();
        return;
      }
      chunks.push(chunk);
    });
    request.on("end", () => {
      try {
        resolve(chunks.length ? JSON.parse(Buffer.concat(chunks).toString("utf8")) : {});
      } catch {
        reject(Object.assign(new Error("JSON inválido."), { status: 400 }));
      }
    });
    request.on("error", reject);
  });
}

function assistantScript(command) {
  return `(() => {
    const command = ${JSON.stringify(command)};
    const now = Date.now();
    const lastUser = Number(window.__bpvAssistantLastUserInteraction || 0);
    if (now - lastUser < ${USER_IDLE_MS}) return { ok: false, paused: true, code: "USER_ACTIVE" };
    const text = (node) => (node?.textContent || "").replace(/\\s+/g, " ").trim();
    const button = (label) => [...document.querySelectorAll("button")].find((node) => text(node).includes(label));
    const field = (label) => {
      const holder = [...document.querySelectorAll("label")].find((node) => text(node).startsWith(label));
      return holder?.querySelector("input, select, textarea") || null;
    };
    const setValue = (node, value) => {
      if (!node) throw new Error("Campo não encontrado.");
      const prototype = node instanceof HTMLSelectElement ? HTMLSelectElement.prototype : node instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
      Object.getOwnPropertyDescriptor(prototype, "value").set.call(node, String(value ?? ""));
      node.dispatchEvent(new Event("input", { bubbles: true }));
      node.dispatchEvent(new Event("change", { bubbles: true }));
    };
    if (command.action === "status") return {
      ok: true,
      assistantVersion: 5,
      page: document.querySelector(".offer-panel > .offer-page h1")?.textContent?.trim() || "",
      section: text(document.querySelector('.offer-editor-nav button[aria-current="step"]')),
      scrollTop: document.querySelector('.offer-panel > .offer-page')?.scrollTop || 0,
      userActive: now - lastUser < ${USER_IDLE_MS},
      imageProcessing: document.querySelector('[data-image-processing="true"]') !== null,
      saving: button("Salvando produto…") !== undefined,
      validationMessage: document.querySelector('.offer-error')?.textContent?.replace(/\s+/g, ' ').trim() || "",
      invalidFields: [...document.querySelectorAll('.offer-product-form :invalid')].map((node) => ({
        label: text(node.closest('label')) || node.getAttribute('aria-label') || node.name || node.type,
        message: node.validationMessage || "Campo inválido",
      })),
      catalogCount: Number(document.querySelector('[data-catalog-count]')?.dataset.catalogCount || 0),
      form: document.querySelector('.offer-product-form') ? {
        name: field("Nome do produto")?.value || "",
        code: field("Código interno")?.value || "",
        barcode: field("GTIN do produto")?.value || "",
        hasImage: Boolean(document.querySelector('.offer-file img')),
        imageAuthorized: Boolean(field("Tenho autorização de uso")?.checked),
      } : null,
    };
    if (command.action === "audit-product-images" || command.action === "read-product-image") {
      return new Promise((resolve, reject) => {
        const request = indexedDB.open("bpv-product-offers-local-v1", 1);
        request.onerror = () => reject(new Error("Não foi possível ler o catálogo local."));
        request.onsuccess = () => {
          const db = request.result;
          const transaction = db.transaction("workspace", "readonly");
          const read = transaction.objectStore("workspace").get("data");
          read.onerror = () => reject(new Error("Não foi possível ler os produtos."));
          read.onsuccess = () => {
            const products = read.result?.catalog || [];
            if (command.action === "read-product-image") {
              const product = products.find(item => item.id === command.id);
              resolve(product ? { ok: true, id: product.id, code: product.code, name: product.name,
                image: product.image || "", imageSmall: product.imageSmall || "" } : { ok: false, code: "PRODUCT_NOT_FOUND" });
              return;
            }
            resolve({ ok: true, products: products.map(product => ({
              id: product.id, code: product.code, name: product.name,
              imageType: String(product.image || "").split(";")[0].slice(0, 40),
              imageRevision: product.imageRevision || "", imageApproved: product.imageApproved === true,
            })) });
          };
          transaction.oncomplete = () => db.close();
        };
      });
    }
    if (["navigate-campaigns", "navigate-calendar", "navigate-products"].includes(command.action)) {
      const labels = { "navigate-campaigns": "Campanhas", "navigate-calendar": "Calendário", "navigate-products": "Produtos" };
      const target = [...document.querySelectorAll('.offer-local-nav button')].find((node) => text(node) === labels[command.action]);
      if (!target) throw new Error("Seção de navegação não encontrada.");
      target.click();
      return { ok: true, draftPreserved: true };
    }
    if (command.action === "open-product") {
      const search = document.querySelector('.offer-search input');
      if (!search) return { ok: false, code: "PRODUCT_CATALOG_NOT_OPEN" };
      setValue(search, command.code);
      return new Promise(resolve => {
        const startedAt = Date.now();
        const check = () => {
          const rows = [...document.querySelectorAll('.offer-catalog-list article')];
          const matches = rows.filter(row => [...row.querySelectorAll('div')].some(node => node.firstChild?.nodeType === Node.TEXT_NODE && node.firstChild.textContent.trim() === command.code));
          if (matches.length === 1) {
            const edit = [...matches[0].querySelectorAll('button')].find(node => text(node) === "Editar");
            if (edit) { edit.click(); return resolve({ ok: true, code: command.code }); }
          }
          if (Date.now() - startedAt > 3000) return resolve({ ok: false, code: "PRODUCT_NOT_VISIBLE" });
          setTimeout(check, 50);
        };
        setTimeout(check, 0);
      });
    }
    if (command.action === "open-photo-review") {
      const search = document.querySelector('.offer-search input');
      if (!search) return { ok: false, code: "PRODUCT_CATALOG_NOT_OPEN" };
      setValue(search, command.code);
      return new Promise(resolve => {
        const startedAt = Date.now();
        const check = () => {
          const rows = [...document.querySelectorAll('.offer-catalog-list article')];
          const matches = rows.filter(row => [...row.querySelectorAll('div')].some(node => node.firstChild?.nodeType === Node.TEXT_NODE && node.firstChild.textContent.trim() === command.code));
          if (matches.length === 1) {
            const review = [...matches[0].querySelectorAll('button')].find(node => text(node) === "Conferir imagem");
            if (review) { review.click(); return resolve({ ok: true, code: command.code, securityConfirmationRequired: true }); }
          }
          if (Date.now() - startedAt > 3000) return resolve({ ok: false, code: "PHOTO_REVIEW_NOT_VISIBLE" });
          setTimeout(check, 50);
        };
        setTimeout(check, 0);
      });
    }
    if (command.action === "approve-photo") {
      const review = document.querySelector('.offer-photo-review');
      const code = [...(review?.querySelectorAll('dt') || [])].find(node => text(node) === "Código interno")?.nextElementSibling;
      if (!review || text(code) !== command.code) return { ok: false, code: "PHOTO_CODE_MISMATCH" };
      const approve = [...review.querySelectorAll('button')].find(node => text(node) === "Aprovar esta imagem");
      if (!approve || approve.disabled) return { ok: false, code: "PHOTO_APPROVAL_UNAVAILABLE" };
      approve.click();
      return new Promise(resolve => {
        const startedAt = Date.now();
        const check = () => {
          if (text(review.querySelector('.offer-badge')) === "Conferida") return resolve({ ok: true, approved: true, code: command.code });
          const error = text(review.querySelector('.offer-error'));
          if (error) return resolve({ ok: false, code: "PHOTO_APPROVAL_FAILED", message: error });
          if (Date.now() - startedAt > 30000) return resolve({ ok: false, code: "PHOTO_APPROVAL_TIMEOUT" });
          setTimeout(check, 100);
        };
        setTimeout(check, 0);
      });
    }
    if (command.action === "next-photo") {
      const next = [...document.querySelectorAll('.offer-photo-review .photo-review-navigation button')].find(node => text(node).startsWith("Próxima imagem"));
      if (!next || next.disabled) return { ok: false, code: "NEXT_PHOTO_UNAVAILABLE" };
      next.click();
      return { ok: true };
    }
    if (command.action === "open-campaign") {
      const cards = [...document.querySelectorAll('.offer-campaign-card, .calendar-list article')];
      const matches = cards.filter((node) => text(node.querySelector('h2, strong')) === command.title);
      if (matches.length !== 1) return { ok: false, code: matches.length ? "AMBIGUOUS_CAMPAIGN" : "CAMPAIGN_NOT_VISIBLE" };
      const target = [...matches[0].querySelectorAll('button')].find((node) => text(node).startsWith("Abrir campanha"));
      if (!target) throw new Error("Ação Abrir campanha não encontrada.");
      target.click();
      return { ok: true, title: command.title, draftPreserved: true };
    }
    if (command.action === "open-campaign-catalog") {
      const target = [...document.querySelectorAll('.offer-wizard-content button')].find((node) => text(node) === 'Adicionar produtos');
      if (!target) return { ok: false, code: 'CAMPAIGN_CATALOG_UNAVAILABLE' };
      target.click();
      return { ok: true, draftPreserved: true };
    }
    if (command.action === "set-campaign-end-date") {
      const target = field('Fim da campanha');
      if (!target || target.type !== 'date') return { ok: false, code: 'CAMPAIGN_DATE_UNAVAILABLE' };
      setValue(target, command.date);
      return { ok: true, endDate: command.date, draftPreserved: true };
    }
    if (command.action === "fill-campaign-list") {
      const scope = document.querySelector('.offer-list-import');
      const target = scope?.querySelector('textarea');
      if (!target) return { ok: false, code: 'CAMPAIGN_LIST_UNAVAILABLE' };
      if (!scope.open) scope.open = true;
      setValue(target, command.codes.join(String.fromCharCode(10)));
      return { ok: true, entries: command.codes.length };
    }
    if (command.action === "include-campaign-list") {
      const scope = document.querySelector('.offer-list-import');
      const results = [...(scope?.querySelectorAll('.offer-list-results > span') || [])];
      if (!results.length) return { ok: false, code: 'CAMPAIGN_LIST_EMPTY' };
      const pending = results.filter((node) => text(node.querySelector('small')) !== 'Pronto');
      if (pending.length) return { ok: false, code: 'CAMPAIGN_LIST_NEEDS_REVIEW', entries: pending.map((node) => text(node)) };
      const target = [...scope.querySelectorAll('button')].find((node) => text(node).startsWith('Incluir ') && text(node).includes(' da lista'));
      if (!target || target.disabled) return { ok: false, code: 'CAMPAIGN_LIST_UNAVAILABLE' };
      target.click();
      return { ok: true, included: results.length, draftPreserved: true };
    }
    if (command.action === "campaign-item-search") {
      const target = document.querySelector('.campaign-table-search input');
      if (!target) return { ok: false, code: 'CAMPAIGN_ITEMS_UNAVAILABLE' };
      setValue(target, command.code);
      return { ok: true, code: command.code };
    }
    if (command.action === "set-campaign-item") {
      const scope = document.querySelector('.campaign-table-area');
      if (!scope) return { ok: false, code: 'CAMPAIGN_ITEMS_UNAVAILABLE' };
      const rows = [...scope.querySelectorAll('tbody tr')].filter((row) => text(row.querySelectorAll('td')[2]?.firstChild) === command.code);
      if (rows.length !== 1) return { ok: false, code: rows.length ? 'AMBIGUOUS_CAMPAIGN_ITEM' : 'CAMPAIGN_ITEM_NOT_VISIBLE' };
      const row = rows[0];
      const target = command.field === 'noExpiry' ? row.querySelector('.campaign-no-expiry input') : row.querySelector('[data-field="' + command.field + '"]');
      if (!target) return { ok: false, code: 'CAMPAIGN_FIELD_UNAVAILABLE' };
      if (command.field === 'noExpiry') {
        if (target.checked !== command.value) target.click();
      } else setValue(target, command.value);
      return { ok: true, code: command.code, field: command.field, value: command.value, draftPreserved: true };
    }
    if (command.action === "navigate-campaign-section") {
      if (document.querySelector('.offer-page h1')?.textContent?.trim() === 'Conferir e publicar') {
        if (command.section !== 'products') return { ok: false, code: 'RETURN_TO_PRODUCTS_FIRST' };
        const back = [...document.querySelectorAll('.offer-page button')].find((node) => text(node) === 'Voltar aos produtos');
        if (!back) return { ok: false, code: 'CAMPAIGN_SECTION_UNAVAILABLE' };
        back.click();
        return { ok: true, section: 'products', draftPreserved: true };
      }
      const labels = { period: "1 Período", theme: "2 Tema visual", products: "3 Produtos", review: "4 Conferência" };
      const target = [...document.querySelectorAll('.offer-editor-nav button')].find((node) => text(node) === labels[command.section]);
      if (!target) throw new Error("Seção da campanha não encontrada.");
      target.click();
      return { ok: true, section: command.section, draftPreserved: true };
    }
    if (command.action === 'open-theme-library' || command.action === 'close-theme-library') {
      const label = command.action === 'open-theme-library' ? 'Escolher tema' : 'Fechar';
      const scope = command.action === 'open-theme-library' ? document.querySelector('.offer-wizard-theme') : document.querySelector('.offer-theme-modal');
      const target = [...(scope?.querySelectorAll('button') || [])].find((node) => text(node) === label);
      if (!target) return { ok: false, code: 'THEME_LIBRARY_UNAVAILABLE' };
      target.click();
      return { ok: true, opened: command.action === 'open-theme-library', draftPreserved: true };
    }
    if (command.action === 'open-theme-editor' || command.action === 'open-image-editor' || command.action === 'close-image-editor') {
      const scopes = {'open-theme-editor':'.theme-manager','open-image-editor':'.theme-manager__editor','close-image-editor':'.image-editor-overlay'};
      const labels = {'open-theme-editor':'Criar tema','open-image-editor':'Escolher ou editar arte','close-image-editor':'Fechar'};
      const scope = document.querySelector(scopes[command.action]);
      const target = [...(scope?.querySelectorAll('button') || [])].find(node => text(node) === labels[command.action]);
      if (!target) return {ok:false,code:'EDITOR_UNAVAILABLE'};
      target.click();
      return {ok:true,opened:command.action!=='close-image-editor',draftPreserved:true};
    }
    if (command.action === "scroll-content") {
      const area = document.querySelector('.image-editor__layout, .offer-theme-modal__card, .offer-panel > .offer-page');
      if (!area) throw new Error("Área de conteúdo não encontrada.");
      if (command.direction === "start") area.scrollTop = 0;
      else if (command.direction === "end") area.scrollTop = area.scrollHeight;
      else area.scrollTop += command.direction === "up" ? -500 : 500;
      return { ok: true, scrollTop: area.scrollTop, scrollHeight: area.scrollHeight, clientHeight: area.clientHeight };
    }
    if (command.action === "campaign-list-page") {
      const nav = document.querySelector('nav[aria-label="Páginas de campanhas"]');
      const label = command.direction === "next" ? "Próxima" : "Anterior";
      const target = [...(nav?.querySelectorAll('button') || [])].find((node) => text(node) === label);
      if (!target || target.disabled) return { ok: false, code: "CAMPAIGN_PAGE_UNAVAILABLE" };
      target.click();
      return { ok: true, direction: command.direction, draftPreserved: true };
    }
    if (command.action === "calendar-month") {
      const label = { previous: "Mês anterior", next: "Próximo mês", today: "Hoje" }[command.direction];
      const target = [...document.querySelectorAll('.calendar-controls button')].find((node) => node.getAttribute('aria-label') === label || text(node) === label);
      if (!target) return { ok: false, code: "CALENDAR_CONTROL_UNAVAILABLE" };
      target.click();
      return { ok: true, direction: command.direction, draftPreserved: true };
    }
    if (command.action === "cancel-product") {
      const target = [...document.querySelectorAll("button")].find((node) => text(node) === "Cancelar");
      if (!target || !document.querySelector('.offer-product-form')) throw new Error("Botão Cancelar não encontrado.");
      target.click();
      return { ok: true, draftDiscarded: true };
    }
    if (command.action === "open-new-product") {
      const target = button("Cadastrar produto");
      if (!target) throw new Error("Botão Cadastrar produto não encontrado.");
      target.click();
      return { ok: true };
    }
    if (command.action === "set-image-authorization") {
      const checkbox = field("Tenho autorização de uso");
      if (!checkbox) throw new Error("Autorização de imagem não encontrada.");
      if (checkbox.checked !== Boolean(command.authorized)) checkbox.click();
      return { ok: true, imageAuthorized: Boolean(command.authorized) };
    }
    if (command.action === "fill-product") {
      const values = command.product || {};
      const mapping = {
        name: "Nome do produto",
        code: "Código interno",
        brand: "Marca",
        content: "Conteúdo",
        category: "Categoria",
        identifierType: "Identificador",
        barcode: "GTIN do produto",
        noGtinReason: "Motivo sem GTIN",
        imageSource: "Origem da imagem",
      };
      for (const [key, label] of Object.entries(mapping)) {
        if (values[key] !== undefined) setValue(field(label), values[key]);
      }
      if (values.imageAuthorized !== undefined) {
        const checkbox = field("Tenho autorização de uso");
        if (!checkbox) throw new Error("Autorização de imagem não encontrada.");
        if (checkbox.checked !== Boolean(values.imageAuthorized)) checkbox.click();
      }
      return { ok: true };
    }
    if (command.action === "attach-image") {
      const input = document.querySelector('.offer-file input[type="file"]');
      if (!input) throw new Error("Seletor de imagem não encontrado.");
      const binary = Uint8Array.from(atob(command.base64), (char) => char.charCodeAt(0));
      const transfer = new DataTransfer();
      transfer.items.add(new File([binary], command.name, { type: command.mime }));
      input.files = transfer.files;
      input.dispatchEvent(new Event("change", { bubbles: true }));
      return new Promise((resolve, reject) => {
        const startedAt = Date.now();
        const check = () => {
          const processing = document.querySelector('[data-image-processing="true"]');
          const preview = document.querySelector('.offer-file img');
          if (!processing && preview) return resolve({ ok: true, processed: true });
          if (Date.now() - startedAt > 30000) return reject(new Error("A imagem não terminou de processar em 30 segundos."));
          setTimeout(check, 100);
        };
        setTimeout(check, 0);
      });
    }
    if (command.action === "save-product") {
      const target = button("Salvar produto");
      if (!target || target.disabled) throw new Error("Produto ainda não pode ser salvo.");
      const form = target.closest('form');
      if (!form?.checkValidity()) {
        const invalid = [...form.querySelectorAll(':invalid')].map((node) => (text(node.closest('label')) || node.type) + ': ' + node.validationMessage).join(' · ');
        throw new Error('Revise os campos inválidos: ' + invalid);
      }
      const initialCount = Number(document.querySelector('[data-catalog-count]')?.dataset.catalogCount || 0);
      target.click();
      return new Promise((resolve, reject) => {
        const startedAt = Date.now();
        const check = () => {
          const form = document.querySelector('.offer-product-form');
          const error = document.querySelector('.offer-error')?.textContent?.replace(/\s+/g, ' ').trim();
          const catalogCount = Number(document.querySelector('[data-catalog-count]')?.dataset.catalogCount || 0);
          if (!form && document.querySelector('[data-catalog-count]')) {
            return resolve({ ok: true, saved: true, catalogCount, increased: catalogCount > initialCount });
          }
          if (error) return reject(new Error(error));
          if (Date.now() - startedAt > 30000) return reject(new Error("O produto não foi confirmado no catálogo em 30 segundos."));
          setTimeout(check, 100);
        };
        setTimeout(check, 0);
      });
    }
    throw new Error("Ação não permitida.");
  })()`;
}

function installUserActivityGuard(window) {
  return window.webContents.executeJavaScript(`(() => {
    if (window.__bpvAssistantGuardInstalled) return true;
    window.__bpvAssistantGuardInstalled = true;
    window.__bpvAssistantLastUserInteraction = 0;
    const mark = (event) => { if (event.isTrusted) window.__bpvAssistantLastUserInteraction = Date.now(); };
    for (const type of ["pointerdown", "keydown", "input", "change"]) {
      document.addEventListener(type, mark, true);
    }
    return true;
  })()`);
}

function createAssistantController({ app, ipcMain, window }) {
  let server = null;
  let session = null;
  let visualInspectionEnabled = false;
  const descriptorPath = path.join(os.tmpdir(), "bpv-assistant-session.json");

  function removeDescriptor() {
    try { fs.unlinkSync(descriptorPath); } catch (error) { if (error.code !== "ENOENT") console.error("[BPV] assistant descriptor", error); }
  }

  async function stop(reason = "disabled") {
    const active = server;
    server = null;
    session = null;
    visualInspectionEnabled = false;
    removeDescriptor();
    if (active) await new Promise((resolve) => active.close(resolve));
    if (!window.isDestroyed()) window.webContents.send("bpv-assistant-state", { active: false, reason });
    return { active: false, reason };
  }

  async function execute(command) {
    if (!session || Date.now() >= session.expiresAt) {
      await stop("expired");
      return { ok: false, code: "SESSION_EXPIRED" };
    }
    if (!window.webContents || window.webContents.isDestroyed()) return { ok: false, code: "PANEL_CLOSED" };
    if (command.action === "capture-screen") {
      if (!visualInspectionEnabled || !window.isVisible()) return { ok: false, code: "VISUAL_INSPECTION_NOT_AUTHORIZED" };
      const png = (await window.webContents.capturePage()).toPNG();
      return { ok: true, mime: "image/png", width: window.getContentBounds().width, height: window.getContentBounds().height, base64: png.toString("base64") };
    }
    if (command.action === 'capture-viewport') {
      if (!visualInspectionEnabled || !window.isVisible()) return { ok: false, code: 'VISUAL_INSPECTION_NOT_AUTHORIZED' };
      const width = Number(command.width), height = Number(command.height);
      if (!Number.isInteger(width) || !Number.isInteger(height) || width < 320 || width > 1920 || height < 480 || height > 1920) return { ok: false, code: 'INVALID_VIEWPORT' };
      const debuggerApi = window.webContents.debugger;
      if (debuggerApi.isAttached()) return { ok: false, code: 'DEBUGGER_IN_USE' };
      debuggerApi.attach('1.3');
      try {
        await debuggerApi.sendCommand('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 700 });
        await new Promise((resolve) => setTimeout(resolve, 250));
        const result = await debuggerApi.sendCommand('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false, fromSurface: true });
        return { ok: true, mime: 'image/png', width, height, base64: result.data };
      } finally {
        await debuggerApi.sendCommand('Emulation.clearDeviceMetricsOverride').catch(() => {});
        debuggerApi.detach();
      }
    }
    if (command.action === "attach-image") {
      const filePath = path.resolve(String(command.path || ""));
      const extension = path.extname(filePath).toLowerCase();
      if (!path.isAbsolute(filePath) || ![".png", ".jpg", ".jpeg", ".webp"].includes(extension)) {
        return { ok: false, code: "INVALID_IMAGE_PATH" };
      }
      const stat = fs.statSync(filePath);
      if (!stat.isFile() || stat.size > 10 * 1024 * 1024) return { ok: false, code: "INVALID_IMAGE_FILE" };
      command = {
        action: "attach-image",
        name: path.basename(filePath),
        mime: extension === ".png" ? "image/png" : extension === ".webp" ? "image/webp" : "image/jpeg",
        base64: fs.readFileSync(filePath).toString("base64"),
      };
    }
    if (!["status", "audit-product-images", "read-product-image", "open-product", "open-photo-review", "approve-photo", "next-photo", "navigate-campaigns", "navigate-calendar", "navigate-products", "open-campaign", "open-campaign-catalog", "set-campaign-end-date", "fill-campaign-list", "include-campaign-list", "campaign-item-search", "set-campaign-item", "close-theme-library", "open-theme-library", "open-theme-editor", "open-image-editor", "close-image-editor", "navigate-campaign-section", "scroll-content", "campaign-list-page", "calendar-month", "cancel-product", "open-new-product", "fill-product", "set-image-authorization", "attach-image", "save-product"].includes(command.action)) {
      return { ok: false, code: "ACTION_NOT_ALLOWED" };
    }
    if (command.action === "open-campaign" && (typeof command.title !== "string" || !command.title.trim() || command.title.length > 120)) return { ok: false, code: "INVALID_CAMPAIGN_TITLE" };
    if (command.action === "read-product-image" && (typeof command.id !== "string" || !/^[0-9a-f-]{36}$/i.test(command.id))) return { ok: false, code: "INVALID_PRODUCT_ID" };
    if (["open-product", "open-photo-review", "approve-photo"].includes(command.action) && (typeof command.code !== "string" || !/^[0-9]{1,14}$/.test(command.code))) return { ok: false, code: "INVALID_PRODUCT_CODE" };
    if (command.action === 'set-campaign-end-date' && (typeof command.date !== 'string' || !/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(command.date))) return { ok: false, code: 'INVALID_CAMPAIGN_DATE' };
    if (command.action === "fill-campaign-list" && (!Array.isArray(command.codes) || command.codes.length < 1 || command.codes.length > 100 || command.codes.some((code) => typeof code !== 'string' || !/^[0-9]{1,14}$/.test(code)))) return { ok: false, code: 'INVALID_CAMPAIGN_LIST' };
    if (['campaign-item-search', 'set-campaign-item'].includes(command.action) && (typeof command.code !== 'string' || !/^[0-9]{1,14}$/.test(command.code))) return { ok: false, code: 'INVALID_PRODUCT_CODE' };
    if (command.action === 'set-campaign-item' && (!['price', 'unit', 'expiry', 'noExpiry'].includes(command.field) || (command.field === 'price' && (typeof command.value !== 'string' || !/^[0-9]{1,5},[0-9]{2}$/.test(command.value))) || (command.field === 'unit' && !['un', 'kg', 'L', 'pacote'].includes(command.value)) || (command.field === 'expiry' && (typeof command.value !== 'string' || !/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(command.value))) || (command.field === 'noExpiry' && typeof command.value !== 'boolean'))) return { ok: false, code: 'INVALID_CAMPAIGN_FIELD' };
    if (command.action === "navigate-campaign-section" && !["period", "theme", "products", "review"].includes(command.section)) return { ok: false, code: "INVALID_SECTION" };
    if (command.action === "scroll-content" && !["start", "end", "up", "down"].includes(command.direction)) return { ok: false, code: "INVALID_SCROLL_DIRECTION" };
    if (command.action === "campaign-list-page" && !["previous", "next"].includes(command.direction)) return { ok: false, code: "INVALID_PAGE_DIRECTION" };
    if (command.action === "calendar-month" && !["previous", "next", "today"].includes(command.direction)) return { ok: false, code: "INVALID_MONTH_DIRECTION" };
    try {
      return await window.webContents.executeJavaScript(assistantScript(command), true);
    } catch (error) {
      return { ok: false, code: "PANEL_COMMAND_FAILED", message: String(error.message || error).slice(0, 200) };
    }
  }

  async function start(accessToken) {
    if (!freshAal2Token(accessToken)) throw new Error("Confirmação de dois fatores ausente ou antiga.");
    await stop("renewed");
    await installUserActivityGuard(window);
    const token = crypto.randomBytes(32).toString("base64url");
    const expiresAt = Date.now() + SESSION_MS;
    session = { token, expiresAt };
    server = http.createServer(async (request, response) => {
      if (request.socket.remoteAddress !== "127.0.0.1" && request.socket.remoteAddress !== "::1") return json(response, 403, { ok: false });
      if (request.method !== "POST" || request.url !== "/v1/command") return json(response, 404, { ok: false });
      if (request.headers.authorization !== `Bearer ${token}`) return json(response, 401, { ok: false });
      try { json(response, 200, await execute(await readJson(request))); }
      catch (error) { json(response, error.status || 500, { ok: false, message: String(error.message || error).slice(0, 200) }); }
    });
    await new Promise((resolve, reject) => {
      server.once("error", reject);
      server.listen(0, "127.0.0.1", resolve);
    });
    const port = server.address().port;
    const descriptor = { version: 5, port, token, expiresAt, allowedActions: ["status", "audit-product-images", "read-product-image", "open-product", "open-photo-review", "approve-photo", "next-photo", "navigate-campaigns", "navigate-calendar", "navigate-products", "open-campaign", "open-campaign-catalog", "set-campaign-end-date", "fill-campaign-list", "include-campaign-list", "campaign-item-search", "set-campaign-item", "navigate-campaign-section", "open-theme-library", "close-theme-library", "open-theme-editor", "open-image-editor", "close-image-editor", "scroll-content", "campaign-list-page", "calendar-month", "cancel-product", "open-new-product", "fill-product", "set-image-authorization", "attach-image", "save-product", "capture-screen", "capture-viewport"] };
    fs.writeFileSync(descriptorPath, JSON.stringify(descriptor), { encoding: "utf8", mode: 0o600 });
    window.webContents.send("bpv-assistant-state", { active: true, expiresAt });
    setTimeout(() => { if (session?.expiresAt === expiresAt) stop("expired"); }, SESSION_MS + 1000).unref();
    return { active: true, expiresAt };
  }

  ipcMain.handle("bpv-assistant-start", (event, accessToken) => {
    if (event.sender !== window.webContents) throw new Error("Janela não autorizada.");
    return start(accessToken);
  });
  ipcMain.handle("bpv-assistant-stop", (event) => {
    if (event.sender !== window.webContents) throw new Error("Janela não autorizada.");
    return stop("disabled");
  });
  ipcMain.handle("bpv-visual-inspection-set", (event, enabled) => {
    if (event.sender !== window.webContents) throw new Error("Janela não autorizada.");
    visualInspectionEnabled = enabled === true && Boolean(session && Date.now() < session.expiresAt);
    return { enabled: visualInspectionEnabled };
  });
  ipcMain.handle("bpv-visual-inspection-status", (event) => {
    if (event.sender !== window.webContents) throw new Error("Janela não autorizada.");
    return { enabled: visualInspectionEnabled, assistantActive: Boolean(session && Date.now() < session.expiresAt) };
  });
  window.webContents.on("did-finish-load", () => installUserActivityGuard(window).catch(() => {}));
  window.on("closed", () => {
    ipcMain.removeHandler("bpv-assistant-start");
    ipcMain.removeHandler("bpv-assistant-stop");
    ipcMain.removeHandler("bpv-visual-inspection-set");
    ipcMain.removeHandler("bpv-visual-inspection-status");
    stop("closed");
  });
  removeDescriptor();
  return { stop, disableVisualInspection() { visualInspectionEnabled = false; } };
}

module.exports = { createAssistantController, assistantScript, decodeJwtPayload, freshAal2Token, SESSION_MS };
