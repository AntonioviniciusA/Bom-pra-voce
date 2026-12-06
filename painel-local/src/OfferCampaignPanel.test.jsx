import React from 'react';
import {afterEach,expect,test,vi} from 'vitest';
import {act,cleanup,fireEvent,render,screen,waitFor,within} from '@testing-library/react';
import OfferCampaignPanel from './OfferCampaignPanel';
import * as drafts from './services/productDrafts';
import * as sensitive from './services/sensitiveAction';
vi.mock('./services/sensitiveAction',()=>({requireSensitiveAction:vi.fn(async()=>true)}));

vi.mock('./services/productDrafts',()=>({
  loadWorkspace:vi.fn(),
  saveWorkspace:vi.fn(),
  emptyWorkspace:()=>({revision:0,catalog:[],campaigns:[]}),
  readProductImage:vi.fn()
}));

afterEach(()=>{cleanup();vi.clearAllMocks();localStorage.clear()});

test('keeps period recommendations in the calendar',async()=>{
  drafts.loadWorkspace.mockResolvedValue({revision:0,catalog:[],campaigns:[]});
  drafts.saveWorkspace.mockImplementation(async data=>({...data,revision:data.revision+1}));
  render(<OfferCampaignPanel/>);
  expect(screen.queryByRole('button',{name:'Preparar novembro'})).toBeNull();
  expect(screen.queryByText('Natal 2026')).toBeNull();
  fireEvent.click(await screen.findByRole('button',{name:'Calendário'}));
  fireEvent.click(screen.getByRole('button',{name:'Períodos prontos: Natal e Ano Novo'}));
  expect(screen.getByText('Natal 2026')).toBeTruthy();
});

test('apaga apenas o rascunho escolhido após confirmação',async()=>{
  const confirm=vi.spyOn(window,'confirm').mockReturnValue(true);
  drafts.loadWorkspace.mockResolvedValue({revision:0,catalog:[],campaigns:[
    {id:'one',title:'Rascunho um',items:[],remoteRevision:2},
    {id:'two',title:'Rascunho dois',items:[]},
  ]});
  drafts.saveWorkspace.mockImplementation(async data=>({...data,revision:data.revision+1}));
  try{
    render(<OfferCampaignPanel/>);
    fireEvent.click((await screen.findAllByRole('button',{name:'Apagar rascunho'}))[0]);
    expect(confirm).toHaveBeenCalledWith(expect.stringContaining('Rascunho um'));
    expect(screen.queryByRole('heading',{name:'Rascunho um'})).toBeNull();
    expect(screen.getByRole('heading',{name:'Rascunho dois'})).toBeTruthy();
    await waitFor(()=>expect(drafts.saveWorkspace).toHaveBeenCalledWith(expect.objectContaining({campaigns:expect.arrayContaining([expect.objectContaining({id:'one',pendingDelete:true}),expect.objectContaining({id:'two'})])}), expect.any(Function)));
  }finally{confirm.mockRestore();}
});

test('keeps catalogue and campaign navigation as separate pages',async()=>{
  drafts.loadWorkspace.mockResolvedValue({revision:0,catalog:[],campaigns:[{id:'campaign',title:'Esquenta Black Friday',theme_key:'black-friday',startDate:'2026-11-01',endDate:'2026-11-22',conditions:'Enquanto durarem os estoques.',items:[]}]});
  drafts.saveWorkspace.mockImplementation(async data=>({...data,revision:data.revision+1}));
  render(<OfferCampaignPanel/>);
  fireEvent.click(await screen.findByRole('button',{name:/Abrir campanha/}));
  expect(screen.getByRole('heading',{name:'Produtos da campanha'})).toBeTruthy();
  fireEvent.click(screen.getAllByRole('button',{name:/Escolher produtos do catálogo/})[0]);
  expect(screen.getByRole('heading',{name:'Produtos'})).toBeTruthy();
   expect(screen.getByText(/Adicionar à/)).toBeTruthy();
});

test('shows the launch process in review and keeps save feedback in a toast',async()=>{
  drafts.loadWorkspace.mockResolvedValue({revision:0,catalog:[],campaigns:[{id:'campaign',title:'Campanha',theme_key:'padrao',startDate:'2026-12-02',endDate:'2026-12-18',items:[]}]});
  render(<OfferCampaignPanel/>);
  fireEvent.click(await screen.findByRole('button',{name:/Abrir campanha/}));
  expect(document.querySelector('.offer-save--toast')).toBeTruthy();
  fireEvent.click(screen.getAllByRole('button',{name:'Conferir campanha'})[0]);
  expect(screen.getByRole('heading',{name:'Caminho para lançar a campanha'})).toBeTruthy();
  expect(screen.getByText('Enviar o rascunho após autorizar envios')).toBeTruthy();
  const steps=screen.getByRole('navigation',{name:'Etapas da campanha'});
  expect(within(steps).getByRole('button',{name:'4 Conferência'}).getAttribute('aria-current')).toBe('step');
  fireEvent.click(within(steps).getByRole('button',{name:'2 Tema visual'}));
  expect(screen.getByRole('heading',{name:'Tema visual'})).toBeTruthy();
  expect(screen.queryByText('Etapa 4 de 4 · Conferência')).toBeNull();
});

test('reports local saving and confirmed synchronization in the toast',async()=>{
  let phase, finish;
  drafts.loadWorkspace.mockResolvedValue({revision:0,catalog:[],campaigns:[{id:'campaign',title:'Campanha',theme_key:'padrao',startDate:'2026-12-02',endDate:'2026-12-18',items:[]}]});
  drafts.saveWorkspace.mockImplementation((data,onPhase)=>new Promise(resolve=>{
    phase=onPhase;
    onPhase('saved-local',1);
    finish=()=>resolve({...data,revision:1,campaigns:data.campaigns.map(campaign=>({...campaign,remoteRevision:1,syncError:''}))});
  }));
  render(<OfferCampaignPanel/>);
  fireEvent.click(await screen.findByRole('button',{name:/Abrir campanha/}));
  fireEvent.click(screen.getByRole('button',{name:'1 Período'}));
  fireEvent.change(screen.getByLabelText('Nome operacional'),{target:{value:'Campanha revisada'}});
  expect(screen.getByText('Alterações não salvas')).toBeTruthy();
  await waitFor(()=>expect(screen.getByText('Salvo neste computador')).toBeTruthy());
  await act(async()=>phase('syncing'));
  expect(screen.getByText('Sincronizando…')).toBeTruthy();
  await act(async()=>finish());
  expect(screen.getByText('Sincronizado')).toBeTruthy();
});

test('imports eligible campaign products from an exact GTIN list',async()=>{
  const ready={id:'product',revision:1,name:'Produto pronto',code:'P-1',barcode:'7897534800212',fragrances:[],identifierType:'gtin',brand:'Marca',content:'500 ml',category:'limpeza',image:'data:image/png;base64,x',imageSource:'Inteligência artificial',imageAuthorized:true,imageApproved:true};
  drafts.loadWorkspace.mockResolvedValue({revision:0,catalog:[ready],campaigns:[{id:'campaign',title:'Campanha',theme_key:'padrao',startDate:'2026-11-01',endDate:'2026-11-30',conditions:'Condições',items:[]}]});
  drafts.saveWorkspace.mockImplementation(async data=>({...data,revision:data.revision+1}));
  render(<OfferCampaignPanel/>);
  fireEvent.click(await screen.findByRole('button',{name:/Abrir campanha/}));
  fireEvent.click(screen.getAllByRole('button',{name:/Escolher produtos do catálogo/})[0]);
  fireEvent.click(screen.getByText('Incluir produtos por lista'));
  fireEvent.change(screen.getByLabelText('Lista de produtos'),{target:{value:'7897534800212\n0000000000000'}});
  expect(screen.getByText('Pronto')).toBeTruthy();
  expect(screen.getByText('Não encontrado')).toBeTruthy();
  fireEvent.click(screen.getByRole('button',{name:/Incluir 1 produto da lista/}));
  expect(await screen.findByRole('heading',{name:'Produtos da campanha'})).toBeTruthy();
});

test('blocks product saving while the selected image is processing',async()=>{
  let finishImage;
  drafts.readProductImage.mockImplementation(()=>new Promise(resolve=>{finishImage=resolve}));
  drafts.loadWorkspace.mockResolvedValue({revision:0,catalog:[],campaigns:[]});
  drafts.saveWorkspace.mockImplementation(async data=>({...data,revision:data.revision+1}));
  render(<OfferCampaignPanel/>);
  fireEvent.click(await screen.findByRole('button',{name:'Produtos'}));
  fireEvent.click(screen.getByRole('button',{name:'Cadastrar produto'}));
  const input=document.querySelector('input[type="file"]');
  fireEvent.change(input,{target:{files:[new File(['image'],'produto.png',{type:'image/png'})]}});
  expect(await screen.findByText('Processando imagem…')).toBeTruthy();
  expect(screen.getByRole('button',{name:'Aguardando imagem…'}).disabled).toBe(true);
  finishImage({image:'data:image/png;base64,x',imageWidth:1200,imageHeight:1200});
  await waitFor(()=>expect(screen.getByRole('button',{name:'Salvar produto'}).disabled).toBe(false));
});

test('preserves a product draft when leaving and discards it only with Cancel',async()=>{
  drafts.loadWorkspace.mockResolvedValue({revision:0,catalog:[],campaigns:[]});
  drafts.saveWorkspace.mockImplementation(async data=>({...data,revision:data.revision+1}));
  render(<OfferCampaignPanel/>);
  fireEvent.click(await screen.findByRole('button',{name:'Produtos'}));
  fireEvent.click(screen.getByRole('button',{name:'Cadastrar produto'}));
  fireEvent.change(screen.getByLabelText('Nome do produto'),{target:{value:'Rascunho preservado'}});
  fireEvent.click(document.querySelector('.offer-back'));
  expect(localStorage.getItem('bpv-product-form-draft-v1')).toContain('Rascunho preservado');
  fireEvent.click(screen.getByRole('button',{name:'Cadastrar produto'}));
  expect(screen.getByLabelText('Nome do produto').value).toBe('Rascunho preservado');
  fireEvent.click(screen.getByRole('button',{name:'Cancelar'}));
  expect(localStorage.getItem('bpv-product-form-draft-v1')).toBeNull();
});

test('shows campaigns and conflicts in the calendar',async()=>{
  drafts.loadWorkspace.mockResolvedValue({revision:0,catalog:[],campaigns:[
    {id:'one',title:'Primeira',theme_key:'padrao',startDate:'2026-11-01',endDate:'2026-11-10',conditions:'Condições',items:[{id:'i1',productId:'shared'}]},
    {id:'two',title:'Segunda',theme_key:'natal',startDate:'2026-11-08',endDate:'2026-11-15',conditions:'Condições',items:[{id:'i2',productId:'shared'}]}
  ]});
  drafts.saveWorkspace.mockImplementation(async data=>({...data,revision:data.revision+1}));
  render(<OfferCampaignPanel/>);
  fireEvent.click(await screen.findByRole('button',{name:'Calendário'}));
  expect(screen.getByRole('heading',{name:'Calendário de campanhas'})).toBeTruthy();
  expect(screen.getAllByText(/Conflito com/)).toHaveLength(2);
});

test('calendar offers a normal campaign or an explicit seasonal theme for December',async()=>{
  drafts.loadWorkspace.mockResolvedValue({revision:0,catalog:[],campaigns:[{id:'dec',title:'Existente',theme_key:'padrao',startDate:'2026-12-01',endDate:'2026-12-02',conditions:'Condições',items:[]}]});
  drafts.saveWorkspace.mockImplementation(async data=>({...data,revision:data.revision+1}));
  render(<OfferCampaignPanel/>);
  fireEvent.click(await screen.findByRole('button',{name:'Calendário'}));
  expect(screen.getByRole('option',{name:'Oferta normal da loja'})).toBeTruthy();
  expect(screen.getByRole('option',{name:/Natal \(sugestão do calendário\)/})).toBeTruthy();
  expect(screen.getByRole('option',{name:'Carnaval'})).toBeTruthy();
  fireEvent.click(screen.getByRole('button',{name:'Criar rascunho'}));
  await waitFor(()=>expect(drafts.saveWorkspace).toHaveBeenCalledWith(expect.objectContaining({campaigns:expect.arrayContaining([expect.objectContaining({startDate:'2026-12-01',theme_key:'padrao',campaignType:'weekly'})])}), expect.any(Function)));
});

test('prepares an unpublished Christmas 2026 draft without inventing offers',async()=>{
  drafts.loadWorkspace.mockResolvedValue({revision:0,catalog:[],campaigns:[]});
  drafts.saveWorkspace.mockImplementation(async data=>({...data,revision:data.revision+1}));
  render(<OfferCampaignPanel/>);
  fireEvent.click(await screen.findByRole('button',{name:'Calendário'}));
  fireEvent.click(screen.getByRole('button',{name:'Períodos prontos: Natal e Ano Novo'}));
  fireEvent.click(screen.getByRole('button',{name:'Preparar Natal 2026'}));
  await waitFor(()=>expect(drafts.saveWorkspace).toHaveBeenCalledWith(expect.objectContaining({campaigns:expect.arrayContaining([expect.objectContaining({templateKey:'natal-2026',title:'Natal à mesa',theme_key:'natal',startDate:'2026-12-01',endDate:'2026-12-25',items:[]})])}), expect.any(Function)));
});

test('calendar prepares New Year 2027 from a ready period without products',async()=>{
  drafts.loadWorkspace.mockResolvedValue({revision:0,catalog:[],campaigns:[]});
  drafts.saveWorkspace.mockImplementation(async data=>({...data,revision:data.revision+1}));
  render(<OfferCampaignPanel/>);
  fireEvent.click(await screen.findByRole('button',{name:'Calendário'}));
  fireEvent.click(screen.getByRole('button',{name:'Períodos prontos: Natal e Ano Novo'}));
  fireEvent.click(screen.getByRole('button',{name:'Preparar Ano Novo 2027'}));
  await waitFor(()=>expect(drafts.saveWorkspace).toHaveBeenCalledWith(expect.objectContaining({campaigns:expect.arrayContaining([expect.objectContaining({templateKey:'ano-novo-2027',title:'Ano Novo',theme_key:'ano-novo',startDate:'2026-12-26',endDate:'2027-01-01',items:[]})])}), expect.any(Function)));
  expect(screen.getByRole('button',{name:'1 Período'}).getAttribute('aria-current')).toBe('step');
});

test('calendar opens an existing Christmas period instead of duplicating it',async()=>{
  drafts.loadWorkspace.mockResolvedValue({revision:0,catalog:[],campaigns:[{id:'christmas',templateKey:'natal-2026',title:'Natal à mesa',theme_key:'natal',startDate:'2026-12-01',endDate:'2026-12-25',items:[]}]});
  render(<OfferCampaignPanel/>);
  fireEvent.click(await screen.findByRole('button',{name:'Calendário'}));
  fireEvent.click(screen.getByRole('button',{name:'Períodos prontos: Natal e Ano Novo'}));
  const card=screen.getByText('Natal 2026').closest('article');
  fireEvent.click(within(card).getByRole('button',{name:'Abrir rascunho'}));
  expect(screen.getByRole('heading',{name:'Natal à mesa'})).toBeTruthy();
  expect(drafts.saveWorkspace).not.toHaveBeenCalled();
});

test('moves between period and theme steps without changing the campaign',async()=>{
  drafts.loadWorkspace.mockResolvedValue({revision:0,catalog:[],campaigns:[{id:'c',title:'Natal à mesa',theme_key:'natal',startDate:'2026-12-01',endDate:'2026-12-25',conditions:'Condições',items:[]}]});
  render(<OfferCampaignPanel/>);
  fireEvent.click((await screen.findAllByRole('button',{name:/Abrir campanha/}))[0]);
  fireEvent.click(screen.getByRole('button',{name:'1 Período'}));
  expect(screen.getByLabelText(/Início da campanha/).value).toBe('2026-12-01');
  expect(screen.getByLabelText(/Fim da campanha/).value).toBe('2026-12-25');
  fireEvent.click(screen.getByRole('button',{name:'2 Tema visual'}));
  expect(screen.getByRole('textbox',{name:'Buscar tema'})).toBeTruthy();
  expect(screen.queryByRole('dialog',{name:'Escolher tema visual'})).toBeNull();
  expect(screen.queryByText('Simulação do tema no site')).toBeNull();
  expect(screen.queryByText('Importar tema JSON')).toBeNull();
  expect(screen.getByRole('button',{name:/Natal Comemorativas/}).getAttribute('aria-pressed')).toBe('true');
});

test('wizard validates dates, moves forward and back, and keeps the chosen theme',async()=>{
  drafts.loadWorkspace.mockResolvedValue({revision:0,catalog:[],campaigns:[]});
  drafts.saveWorkspace.mockImplementation(async data=>({...data,revision:data.revision+1}));
  render(<OfferCampaignPanel/>);
  fireEvent.click(await screen.findByRole('button',{name:'Calendário'}));
  fireEvent.click(screen.getByRole('button',{name:'Criar rascunho'}));
  expect(screen.getByRole('button',{name:'1 Período'}).getAttribute('aria-current')).toBe('step');
  fireEvent.click(screen.getByRole('button',{name:'Continuar para tema'}));
  expect(screen.getByRole('alert').textContent).toMatch(/início e fim válidos/);
  fireEvent.change(screen.getByLabelText(/Início da campanha/),{target:{value:'2026-12-01'}});
  fireEvent.change(screen.getByLabelText(/Fim da campanha/),{target:{value:'2026-12-25'}});
  fireEvent.click(screen.getByRole('button',{name:'Continuar para tema'}));
  expect(screen.getByRole('button',{name:'2 Tema visual'}).getAttribute('aria-current')).toBe('step');
  fireEvent.click(screen.getByRole('button',{name:/Natal Comemorativas/}));
  fireEvent.click(screen.getByRole('button',{name:'Continuar para produtos'}));
  expect(screen.getByRole('heading',{name:'Produtos da campanha'})).toBeTruthy();
  fireEvent.click(screen.getByRole('button',{name:'Etapa anterior'}));
  expect(screen.getByRole('button',{name:/Natal Comemorativas/}).getAttribute('aria-pressed')).toBe('true');
});

test('duplicates a campaign as a separate local draft',async()=>{
  drafts.loadWorkspace.mockResolvedValue({revision:0,catalog:[],campaigns:[{id:'old',title:'Natal',theme_key:'natal',startDate:'2026-12-01',endDate:'2026-12-25',conditions:'Condições',items:[{id:'item',productId:'p'}]}]});
  drafts.saveWorkspace.mockImplementation(async data=>({...data,revision:data.revision+1}));
  render(<OfferCampaignPanel/>);
  fireEvent.click(await screen.findByRole('button',{name:'Duplicar rascunho'}));
  await waitFor(()=>expect(drafts.saveWorkspace).toHaveBeenCalled());
  const campaigns=drafts.saveWorkspace.mock.lastCall[0].campaigns;
  expect(campaigns).toHaveLength(2);
  expect(campaigns[1]).toMatchObject({title:'Natal (cópia)',theme_key:'natal'});
  expect(campaigns[1].id).not.toBe('old');
  expect(campaigns[1].items[0].id).not.toBe('item');
});

test('paginates a long campaign list without hiding later campaigns',async()=>{
  const campaigns=Array.from({length:5},(_,index)=>({id:`c${index}`,title:`Campanha ${index+1}`,theme_key:'padrao',startDate:`2090-01-0${index+1}`,endDate:`2090-01-0${index+1}`,conditions:'Condições',items:[]}));
  drafts.loadWorkspace.mockResolvedValue({revision:0,catalog:[],campaigns});
  render(<OfferCampaignPanel/>);
  expect(await screen.findByText('Campanha 1')).toBeTruthy();
  expect(screen.queryByText('Campanha 5')).toBeNull();
  fireEvent.click(screen.getByRole('button',{name:'Próxima'}));
  expect(screen.getByText('Campanha 5')).toBeTruthy();
});

test('uses one product GTIN without requiring a variant',async()=>{
  drafts.loadWorkspace.mockResolvedValue({revision:0,catalog:[],campaigns:[]});
  drafts.saveWorkspace.mockImplementation(async data=>({...data,revision:data.revision+1}));
  render(<OfferCampaignPanel/>);
  fireEvent.click(await screen.findByRole('button',{name:'Produtos'}));
  fireEvent.click(screen.getByRole('button',{name:/Cadastrar produto/}));
  expect(screen.getByLabelText('GTIN do produto')).toBeTruthy();
  expect(screen.queryByLabelText('Variante 1')).toBeNull();
  expect(screen.getByText(/Variantes e códigos de barras/).textContent).toContain('Opcional');
  const source=screen.getByPlaceholderText('Selecione ou escreva outra origem');
  expect(source.getAttribute('list')).toBe('image-source-options');
  expect(document.querySelector('option[value="Inteligência artificial"]')).toBeTruthy();
});

test('saves a product pending photo review but blocks it from campaign selection',async()=>{
  const pendingProduct={
    id:'pending-product',revision:1,name:'Molho de tomate',code:'7896102503661',
    identifierType:'gtin',barcode:'7896102503661',fragrances:[],brand:'Quero',
    content:'240 g',category:'mercearia',image:'data:image/png;base64,photo',
    imageSource:'Inteligência artificial',imageAuthorized:true,imageApproved:false
  };
  drafts.loadWorkspace.mockResolvedValue({
    revision:0,
    catalog:[pendingProduct],
    campaigns:[{id:'campaign',title:'Campanha',theme_key:'padrao',startDate:'2026-11-04',endDate:'2026-11-10',conditions:'Enquanto durarem os estoques.',items:[]}]
  });
  drafts.saveWorkspace.mockImplementation(async data=>({...data,revision:data.revision+1}));
  render(<OfferCampaignPanel/>);

  fireEvent.click(await screen.findByRole('button',{name:'Produtos'}));
  fireEvent.click(screen.getByRole('button',{name:'Editar'}));
  fireEvent.click(screen.getByRole('button',{name:'Salvar produto'}));

  expect(await screen.findByRole('heading',{name:'Produtos'})).toBeTruthy();
  fireEvent.click(screen.getByRole('button',{name:/Campanhas/}));
  fireEvent.click(screen.getByRole('button',{name:/Abrir campanha/}));
  fireEvent.click(screen.getAllByRole('button',{name:/Escolher produtos do catálogo/})[0]);
  expect(screen.getByRole('checkbox',{name:'Selecionar Molho de tomate'}).disabled).toBe(true);
  expect(screen.getByText('Revisar cadastro')).toBeTruthy();
});

test('keeps the photo checked after a delayed authenticator confirmation',async()=>{
  let confirm;
  sensitive.requireSensitiveAction.mockImplementationOnce(()=>new Promise(resolve=>{confirm=resolve}));
  const pending={id:'pending',revision:1,name:'Produto teste',code:'P-1',barcode:'7897534800212',fragrances:[],identifierType:'gtin',brand:'Marca',content:'500 ml',category:'limpeza',image:'data:image/png;base64,x',imageSource:'Foto própria',imageAuthorized:true,imageApproved:false};
  drafts.loadWorkspace.mockResolvedValue({revision:0,catalog:[pending],campaigns:[]});drafts.saveWorkspace.mockImplementation(async data=>data);
  render(<OfferCampaignPanel/>);fireEvent.click(await screen.findByRole('button',{name:'Produtos'}));fireEvent.click(screen.getByRole('button',{name:'Editar'}));
  const checkbox=screen.getByLabelText('Conferi a foto deste produto');
  fireEvent.click(checkbox);expect(sensitive.requireSensitiveAction).toHaveBeenCalledTimes(1);
  confirm(true);
  await waitFor(()=>expect(checkbox.checked).toBe(true));
  expect(sensitive.requireSensitiveAction).toHaveBeenCalledTimes(1);
});

test('marks a product already in the campaign and prevents adding it twice',async()=>{
  const ready={id:'product',revision:1,name:'Produto pronto',code:'P-1',barcode:'7897534800212',fragrances:[],identifierType:'gtin',brand:'Marca',content:'500 ml',category:'limpeza',image:'data:image/png;base64,x',imageSource:'Foto própria',imageAuthorized:true,imageApproved:true};
  drafts.loadWorkspace.mockResolvedValue({revision:0,catalog:[ready],campaigns:[{id:'campaign',title:'Campanha',theme_key:'padrao',startDate:'2026-11-01',endDate:'2026-11-30',conditions:'Condições',items:[{id:'item',productId:'product',priceCents:100,unit:'un',expiresOn:'2026-12-01'}]}]});
  drafts.saveWorkspace.mockImplementation(async data=>({...data,revision:data.revision+1}));
  render(<OfferCampaignPanel/>);
  fireEvent.click(await screen.findByRole('button',{name:/Abrir campanha/}));
  fireEvent.click(screen.getAllByRole('button',{name:/Adicionar produtos/})[0]);
  expect(screen.getByText('Já adicionado')).toBeTruthy();
  expect(screen.getByRole('checkbox',{name:'Selecionar Produto pronto'}).disabled).toBe(true);
});

test('opens the image library for a campaign item without changing the catalog',async()=>{
  const product={id:'p',revision:1,name:'Produto com foto',code:'P-1',barcode:'7897534800212',fragrances:[],identifierType:'gtin',brand:'Marca',content:'500 ml',category:'limpeza',image:'data:image/png;base64,x',imageSource:'Foto própria',imageAuthorized:true,imageApproved:true};
  drafts.loadWorkspace.mockResolvedValue({revision:0,catalog:[product],campaigns:[{id:'c',title:'Campanha',theme_key:'padrao',startDate:'2090-01-01',endDate:'2090-01-02',conditions:'Condições',items:[{id:'i',productId:'p',priceCents:500,unit:'un',noExpiry:true}]}]});
  render(<OfferCampaignPanel/>);
  fireEvent.click(await screen.findByRole('button',{name:/Abrir campanha/}));
  fireEvent.click(screen.getByRole('button',{name:'Imagem da campanha'}));
  expect(screen.getByRole('dialog',{name:'Biblioteca e editor de imagens'})).toBeTruthy();
  expect(screen.getByLabelText('Atualizar também a imagem do catálogo').checked).toBe(false);
  fireEvent.click(screen.getByRole('button',{name:'Cancelar'}));
  expect(screen.queryByRole('dialog',{name:'Biblioteca e editor de imagens'})).toBeNull();
  expect(drafts.saveWorkspace).not.toHaveBeenCalled();
});

test('reviews one image and persists its approval immediately',async()=>{
  const pending={id:'pending',revision:1,name:'Produto pendente',code:'P-2',barcode:'7897534800213',fragrances:[],identifierType:'gtin',brand:'Marca',content:'500 ml',category:'limpeza',image:'data:image/png;base64,x',imageSource:'Foto própria',imageAuthorized:true,imageApproved:false};
  const second={...pending,id:'pending-2',name:'Segundo produto',code:'P-3',barcode:'7897534800214'};
  drafts.loadWorkspace.mockResolvedValue({revision:0,catalog:[pending,second],campaigns:[]});
  drafts.saveWorkspace.mockImplementation(async data=>({...data,revision:data.revision+1}));
  render(<OfferCampaignPanel/>);
  fireEvent.click(await screen.findByRole('button',{name:'Produtos'}));
  fireEvent.click(screen.getAllByRole('button',{name:'Conferir imagem'})[0]);
  expect(await screen.findByRole('heading',{name:'Conferir imagem'})).toBeTruthy();
  expect(screen.getByText(/Produto 1 de 2/)).toBeTruthy();
  expect(screen.getByRole('button',{name:/Próxima imagem/}).disabled).toBe(true);
  fireEvent.click(screen.getByRole('button',{name:'Aprovar esta imagem'}));
  await waitFor(()=>expect(drafts.saveWorkspace).toHaveBeenCalledWith(expect.objectContaining({catalog:expect.arrayContaining([expect.objectContaining({id:'pending',imageApproved:true})])}), expect.any(Function)));
  expect(await screen.findByText('Imagem conferida e salva neste computador.')).toBeTruthy();
  expect(screen.getByText('Conferida')).toBeTruthy();
  fireEvent.click(screen.getByRole('button',{name:/Próxima imagem/}));
  expect(screen.getByRole('heading',{name:/Segundo produto/})).toBeTruthy();
  expect(screen.getByText(/Produto 2 de 2/)).toBeTruthy();
  expect(screen.getByRole('button',{name:/Finalizar e salvar/}).disabled).toBe(true);
  fireEvent.click(screen.getByRole('button',{name:'Aprovar esta imagem'}));
  await waitFor(()=>expect(drafts.saveWorkspace).toHaveBeenCalledWith(expect.objectContaining({catalog:expect.arrayContaining([expect.objectContaining({id:'pending-2',imageApproved:true})])}), expect.any(Function)));
  expect(screen.getByRole('button',{name:/Finalizar e salvar/}).disabled).toBe(false);
  fireEvent.click(screen.getByRole('button',{name:/Finalizar e salvar/}));
  expect(screen.queryByRole('heading',{name:'Conferir imagem'})).toBeNull();
  expect(screen.getByRole('button',{name:'Produtos'})).toBeTruthy();
});

test('paginates the product catalogue eight at a time',async()=>{
  const catalog=Array.from({length:9},(_,index)=>({id:`p${index+1}`,revision:1,name:`Produto ${index+1}`,code:`00${index+1}`,identifierType:'plu',noGtinReason:'Produto interno',fragrances:[],brand:'Marca',content:'1 un',category:'mercearia',image:'',imageSource:'',imageAuthorized:false,imageApproved:false}));
  drafts.loadWorkspace.mockResolvedValue({revision:0,catalog,campaigns:[]});drafts.saveWorkspace.mockImplementation(async data=>data);
  render(<OfferCampaignPanel/>);fireEvent.click(await screen.findByRole('button',{name:'Produtos'}));
  expect(screen.getByText(/Produto 8/)).toBeTruthy();expect(screen.queryByText(/Produto 9/)).toBeNull();
  fireEvent.click(screen.getByRole('button',{name:'Próxima'}));
  expect(screen.getByText(/Produto 9/)).toBeTruthy();expect(screen.getByText('Página 2 de 2')).toBeTruthy();
});

test('reopens edited prices and creates another campaign reusing the same catalogue product',async()=>{
 const product={id:'p',revision:1,name:'Produto reutilizável',code:'P-1',barcode:'7897534800212',fragrances:[],identifierType:'gtin',brand:'Marca',content:'500 ml',category:'limpeza',image:'data:image/png;base64,x',imageSmall:'data:image/png;base64,x',imageSource:'Foto própria',imageAuthorized:true,imageApproved:true};
 let stored={revision:3,catalog:[product],campaigns:[{id:'c',title:'Campanha existente',theme_key:'padrao',startDate:'2090-01-01',endDate:'2090-01-02',conditions:'Condições',items:[{id:'i',productId:'p',priceCents:500,unit:'un',noExpiry:true,expiresOn:''}]}]};
 drafts.loadWorkspace.mockImplementation(async()=>structuredClone(stored));
 drafts.saveWorkspace.mockImplementation(async data=>{stored=structuredClone({...data,revision:data.revision+1});return stored;});
 const first=render(<OfferCampaignPanel/>);
 fireEvent.click(await screen.findByRole('button',{name:/Abrir campanha/}));
 fireEvent.change(screen.getByLabelText('Nome operacional'),{target:{value:'Campanha editada'}});
 fireEvent.change(screen.getByLabelText('Preço de Produto reutilizável'),{target:{value:'1299'}});
 await waitFor(()=>expect(stored.campaigns[0]).toMatchObject({title:'Campanha editada',items:[{id:'i',productId:'p',priceCents:1299,noExpiry:true}]}));
 first.unmount();render(<OfferCampaignPanel/>);
 fireEvent.click(await screen.findByRole('button',{name:/Abrir campanha/}));
 expect(screen.getByLabelText('Preço de Produto reutilizável').value).toBe('12,99');
 expect(screen.getByLabelText('Produto sem vencimento').checked).toBe(true);
 fireEvent.click(screen.getAllByRole('button',{name:/^Campanhas$/})[0]);
   fireEvent.click(screen.getByRole('button',{name:'Calendário'}));
  fireEvent.click(screen.getByRole('button',{name:'Criar rascunho'}));
 fireEvent.change(screen.getByLabelText(/Início da campanha/),{target:{value:'2090-02-01'}});
 fireEvent.change(screen.getByLabelText(/Fim da campanha/),{target:{value:'2090-02-02'}});
 fireEvent.click(screen.getByRole('button',{name:'Continuar para tema'}));
 fireEvent.click(screen.getByRole('button',{name:'Continuar para produtos'}));
 fireEvent.click(screen.getByRole('button',{name:'Adicionar produtos'}));
 fireEvent.click(screen.getByRole('checkbox',{name:'Selecionar Produto reutilizável'}));
 fireEvent.click(screen.getByRole('button',{name:/Incluir selecionados/}));
 await waitFor(()=>expect(stored.campaigns).toHaveLength(2));
 await waitFor(()=>expect(stored.campaigns[1].items).toHaveLength(1));
 expect(stored.catalog).toEqual([product]);
 expect(stored.campaigns[0].items[0].priceCents).toBe(1299);
 expect(stored.campaigns[1].items[0]).toMatchObject({productId:'p',priceCents:0});
});

test('reuses products from a previous campaign with price and lot expiry without changing the source',async()=>{
 const products=[
  {id:'p1',revision:1,name:'Produto com validade',code:'P-1',barcode:'7897534800212',fragrances:[],identifierType:'gtin',brand:'Marca',content:'500 ml',category:'limpeza',image:'data:image/png;base64,x',imageSmall:'data:image/png;base64,x',imageSource:'Foto própria',imageAuthorized:true,imageApproved:true},
  {id:'p2',revision:1,name:'Produto sem validade',code:'P-2',barcode:'7897534800229',fragrances:[],identifierType:'gtin',brand:'Marca',content:'1 un',category:'limpeza',image:'data:image/png;base64,x',imageSmall:'data:image/png;base64,x',imageSource:'Foto própria',imageAuthorized:true,imageApproved:true},
 ];
 const sourceItems=[
  {id:'old-1',productId:'p1',priceCents:1299,unit:'un',expiresOn:'2090-03-31',noExpiry:false,conditions:'Limite de 2 unidades'},
  {id:'old-2',productId:'p2',priceCents:750,unit:'pacote',expiresOn:'',noExpiry:true,conditions:''},
 ];
 let stored={revision:1,catalog:products,campaigns:[
  {id:'old',title:'Campanha anterior',theme_key:'padrao',startDate:'2090-01-01',endDate:'2090-01-15',conditions:'Condições',items:sourceItems},
  {id:'new',title:'Campanha nova',theme_key:'padrao',startDate:'2090-02-01',endDate:'2090-02-15',conditions:'Condições',items:[]},
 ]};
 drafts.loadWorkspace.mockImplementation(async()=>structuredClone(stored));
 drafts.saveWorkspace.mockImplementation(async data=>{stored=structuredClone({...data,revision:data.revision+1});return stored;});
 render(<OfferCampaignPanel/>);
 const openButtons=await screen.findAllByRole('button',{name:/Abrir campanha/});
 fireEvent.click(openButtons[1]);
 fireEvent.change(screen.getByLabelText('Campanha de origem'),{target:{value:'old'}});
 fireEvent.click(screen.getByRole('button',{name:'Reaproveitar produtos'}));
 await waitFor(()=>expect(stored.campaigns[1].items).toHaveLength(2));
 expect(stored.campaigns[1].items).toEqual([
  expect.objectContaining({productId:'p1',priceCents:1299,unit:'un',expiresOn:'2090-03-31',noExpiry:false,conditions:'Limite de 2 unidades'}),
  expect.objectContaining({productId:'p2',priceCents:750,unit:'pacote',expiresOn:'',noExpiry:true}),
 ]);
 expect(stored.campaigns[1].items[0].id).not.toBe('old-1');
 expect(stored.campaigns[0].items).toEqual(sourceItems);
 expect(screen.getByText(/2 produtos copiados com preço e vencimento/)).toBeTruthy();
});
