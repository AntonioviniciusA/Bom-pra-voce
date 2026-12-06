"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const { assistantScript, decodeJwtPayload, freshAal2Token, SESSION_MS } = require("./assistant.cjs");
const { JSDOM } = require("jsdom");

function token(payload) {
  return `x.${Buffer.from(JSON.stringify(payload)).toString("base64url")}.y`;
}

test("decodes the JWT payload without exposing or persisting the token", () => {
  assert.deepEqual(decodeJwtPayload(token({ aal: "aal2", sub: "user" })), { aal: "aal2", sub: "user" });
  assert.equal(decodeJwtPayload("invalid"), null);
});

test("accepts only a recent aal2 token", () => {
  const now = Date.now();
  assert.equal(freshAal2Token(token({ aal: "aal2", iat: Math.floor(now / 1000) }), now), true);
  assert.equal(freshAal2Token(token({ aal: "aal1", iat: Math.floor(now / 1000) }), now), false);
  assert.equal(freshAal2Token(token({ aal: "aal2", iat: Math.floor((now - 180000) / 1000) }), now), false);
});

test("keeps an authorized assisted session active for one hour", () => {
  assert.equal(SESSION_MS, 60 * 60 * 1000);
});

test("navigates only the named panel sections without changing campaign data", () => {
  const dom = new JSDOM('<nav class="offer-local-nav"><button>Campanhas</button><button>Calendário</button><button>Produtos</button></nav><div class="offer-panel"><div class="offer-page"><h1>Calendário de campanhas</h1></div></div>', { runScripts: "outside-only" });
  let selected = '';
  for (const node of dom.window.document.querySelectorAll('button')) node.addEventListener('click', () => { selected = node.textContent; });
  const navigation=dom.window.eval(assistantScript({action:'navigate-calendar'}));
  assert.equal(navigation.ok,true);
  assert.equal(navigation.draftPreserved,true);
  assert.equal(selected,'Calendário');
  const status=dom.window.eval(assistantScript({action:'status'}));
  assert.equal(status.assistantVersion,5);
  assert.equal(status.page,'Calendário de campanhas');
});

test("opens only a uniquely named visible campaign", () => {
  const dom = new JSDOM('<article class="offer-campaign-card"><h2>Natal 2026</h2><button>Abrir campanha</button></article>', { runScripts: "outside-only" });
  let opened=false;
  dom.window.document.querySelector('button').addEventListener('click',()=>{opened=true;});
  assert.equal(dom.window.eval(assistantScript({action:'open-campaign',title:'Natal 2026'})).ok,true);
  assert.equal(opened,true);
  assert.equal(dom.window.eval(assistantScript({action:'open-campaign',title:'Ano Novo 2027'})).code,'CAMPAIGN_NOT_VISIBLE');
});

test("opens an existing product by exact code", async () => {
  const dom = new JSDOM('<label class="offer-search"><input></label><div class="offer-catalog-list"><article><div>Produto</div><div>123<small>123</small></div><button>Editar</button></article></div>', { runScripts: "outside-only" });
  let opened = false;
  dom.window.document.querySelector('button').addEventListener('click', () => { opened = true; });
  const result = await dom.window.eval(assistantScript({ action: 'open-product', code: '123' }));
  assert.equal(result.ok, true);
  assert.equal(opened, true);
  assert.equal(dom.window.document.querySelector('input').value, '123');
});

test("opens photo review by exact product code", async () => {
  const dom = new JSDOM('<label class="offer-search"><input></label><div class="offer-catalog-list"><article><div>Produto</div><div>123<small>123</small></div><button>Conferir imagem</button></article></div>', { runScripts: "outside-only" });
  let opened = false;
  dom.window.document.querySelector('button').addEventListener('click', () => { opened = true; });
  const result = await dom.window.eval(assistantScript({ action: 'open-photo-review', code: '123' }));
  assert.equal(result.ok, true);
  assert.equal(result.securityConfirmationRequired, true);
  assert.equal(opened, true);
});

test("approves only the photo whose code is displayed", async () => {
  const dom = new JSDOM('<div class="offer-photo-review"><dl><dt>Código interno</dt><dd>123</dd></dl><button>Aprovar esta imagem</button><span class="offer-badge"></span></div>', { runScripts: "outside-only" });
  const button = dom.window.document.querySelector('button');
  button.addEventListener('click', () => { dom.window.document.querySelector('.offer-badge').textContent = 'Conferida'; });
  assert.equal(dom.window.eval(assistantScript({ action: 'approve-photo', code: '456' })).code, 'PHOTO_CODE_MISMATCH');
  const result = await dom.window.eval(assistantScript({ action: 'approve-photo', code: '123' }));
  assert.equal(result.approved, true);
});

test("fills campaign list and includes only entries reported ready", () => {
  const dom = new JSDOM('<details class="offer-list-import"><textarea></textarea><div class="offer-list-results"><span><strong>123</strong><small>Pronto</small></span></div><button>Incluir 1 produto da lista</button></details>', { runScripts: "outside-only" });
  let included = false;
  dom.window.document.querySelector('button').addEventListener('click', () => { included = true; });
  const filled = dom.window.eval(assistantScript({ action: 'fill-campaign-list', codes: ['123', '456'] }));
  assert.equal(filled.entries, 2);
  assert.equal(dom.window.document.querySelector('textarea').value, '123\n456');
  assert.equal(dom.window.eval(assistantScript({ action: 'include-campaign-list' })).included, 1);
  assert.equal(included, true);
  dom.window.document.querySelector('small').textContent = 'Não encontrado';
  assert.equal(dom.window.eval(assistantScript({ action: 'include-campaign-list' })).code, 'CAMPAIGN_LIST_NEEDS_REVIEW');
});

test("edits only the campaign row with the exact product code", () => {
  const dom = new JSDOM('<div class="campaign-table-area"><table><tbody><tr><td></td><td></td><td>01<small>Sem GTIN</small></td><td><input data-field="price"></td></tr><tr><td></td><td></td><td>02<small>Sem GTIN</small></td><td><input data-field="price"></td></tr></tbody></table></div>', { runScripts: "outside-only" });
  const result = dom.window.eval(assistantScript({ action: 'set-campaign-item', code: '02', field: 'price', value: '9,99' }));
  assert.equal(result.ok, true);
  assert.equal(dom.window.document.querySelectorAll('[data-field="price"]')[0].value, '');
  assert.equal(dom.window.document.querySelectorAll('[data-field="price"]')[1].value, '9,99');
  assert.equal(dom.window.eval(assistantScript({ action: 'set-campaign-item', code: '03', field: 'price', value: '9,99' })).code, 'CAMPAIGN_ITEM_NOT_VISIBLE');
});

test("limits editor navigation and scrolling to the campaign content area", () => {
  const dom = new JSDOM('<div class="offer-panel"><div class="offer-page"><h1>Nova campanha</h1></div></div><nav class="offer-editor-nav"><button>1 Período</button><button>2 Tema visual</button><button>3 Produtos</button><button>4 Conferência</button></nav>', { runScripts: "outside-only" });
  let selected='';
  dom.window.document.querySelector('.offer-editor-nav button').addEventListener('click',()=>{selected='period';});
  assert.equal(dom.window.eval(assistantScript({action:'navigate-campaign-section',section:'period'})).section,'period');
  assert.equal(selected,'period');
  const area=dom.window.document.querySelector('.offer-page');
  area.scrollTop=100;
  assert.equal(dom.window.eval(assistantScript({action:'scroll-content',direction:'start'})).scrollTop,0);
});

test('returns from review to products without changing the draft',()=>{
  const dom=new JSDOM('<div class="offer-panel"><div class="offer-page"><h1>Conferir e publicar</h1><button>Voltar aos produtos</button></div></div>',{runScripts:'outside-only'});
  let returned=false;
  dom.window.document.querySelector('button').addEventListener('click',()=>{returned=true;});
  assert.equal(dom.window.eval(assistantScript({action:'navigate-campaign-section',section:'period'})).code,'RETURN_TO_PRODUCTS_FIRST');
  const result=dom.window.eval(assistantScript({action:'navigate-campaign-section',section:'products'}));
  assert.equal(result.ok,true);
  assert.equal(result.draftPreserved,true);
  assert.equal(returned,true);
});

test('opens and closes the theme library without selecting a theme',()=>{
  const dom=new JSDOM('<section class="offer-wizard-theme"><button>Escolher tema</button></section><div class="offer-theme-modal"><button>Fechar</button></div>',{runScripts:'outside-only'});
  let opened=0,closed=0;
  dom.window.document.querySelector('.offer-wizard-theme button').addEventListener('click',()=>opened++);
  dom.window.document.querySelector('.offer-theme-modal button').addEventListener('click',()=>closed++);
  assert.equal(dom.window.eval(assistantScript({action:'open-theme-library'})).ok,true);
  assert.equal(dom.window.eval(assistantScript({action:'close-theme-library'})).ok,true);
  assert.equal(opened,1);assert.equal(closed,1);
});

test('moves through calendar months and campaign pages without editing records',()=>{
  const dom=new JSDOM('<div class="calendar-controls"><button aria-label="Próximo mês">→</button></div><nav aria-label="Páginas de campanhas"><button>Anterior</button><button>Próxima</button></nav>',{runScripts:'outside-only'});
  let month=0,page=0;
  dom.window.document.querySelector('.calendar-controls button').addEventListener('click',()=>month++);
  dom.window.document.querySelector('nav[aria-label="Páginas de campanhas"] button:last-child').addEventListener('click',()=>page++);
  assert.equal(dom.window.eval(assistantScript({action:'calendar-month',direction:'next'})).ok,true);
  assert.equal(dom.window.eval(assistantScript({action:'campaign-list-page',direction:'next'})).ok,true);
  assert.equal(month,1);assert.equal(page,1);
});

test('opens local theme and image editors for inspection and scrolls the active modal',()=>{
  const dom=new JSDOM('<div class="offer-theme-modal__card"><div class="theme-manager"><button>Criar tema</button><div class="theme-manager__editor"><button>Escolher ou editar arte</button></div></div></div><div class="image-editor-overlay"><button>Fechar</button><div class="image-editor__layout"></div></div>',{runScripts:'outside-only'});
  const clicked=[];
  for(const button of dom.window.document.querySelectorAll('button'))button.addEventListener('click',()=>clicked.push(button.textContent));
  for(const action of ['open-theme-editor','open-image-editor','close-image-editor'])assert.equal(dom.window.eval(assistantScript({action})).ok,true);
  assert.deepEqual(clicked,['Criar tema','Escolher ou editar arte','Fechar']);
  const editor=dom.window.document.querySelector('.image-editor__layout');
  editor.scrollTop=100;
  assert.equal(dom.window.eval(assistantScript({action:'scroll-content',direction:'start'})).scrollTop,0);
});
