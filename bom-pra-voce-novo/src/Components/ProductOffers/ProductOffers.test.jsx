import {act,fireEvent,render,screen,within} from '@testing-library/react';
import ProductOffers from './ProductOffers';
jest.mock('./StoryButton',()=>({item,preview})=><button type="button" disabled={preview} aria-label={`Compartilhar ${item.product.name}`}>Compartilhar</button>);
const campaign={id:'c',title:'Semana',theme_key:'outubro-rosa',startDate:'2026-10-01',endDate:'2026-10-31',items:[{id:'i1',priceCents:599,unit:'kg',product:{id:'p1',name:'Produto A',code:'001',category:'hortifruti'}},{id:'i2',priceCents:1399,unit:'un',product:{id:'p2',name:'Produto B',code:'002',category:'limpeza'}}]};
test('filters by category and code without replacing item identity',()=>{render(<ProductOffers campaign={campaign} preview/>);fireEvent.click(screen.getByRole('button',{name:'Limpeza e beleza',exact:true}));expect(screen.queryByText('Produto A')).not.toBeInTheDocument();expect(screen.getByText('Produto B')).toBeInTheDocument();fireEvent.click(screen.getByRole('button',{name:'Limpar filtros'}));fireEvent.change(screen.getByRole('textbox',{name:'Buscar produto ou código'}),{target:{value:'001'}});expect(screen.getByText('Produto A')).toBeInTheDocument();expect(screen.queryByText('Produto B')).not.toBeInTheDocument();expect(screen.getByRole('complementary',{name:'Comunicação institucional: Outubro Rosa'})).toBeInTheDocument();fireEvent.click(screen.getByRole('button',{name:'Compartilhar ofertas'}));expect(screen.getByRole('dialog',{name:'Opções para as ofertas'})).toBeInTheDocument();expect(screen.queryByRole('button',{name:'Copiar link'})).not.toBeInTheDocument();});
test('shows brand, both fragrances, package content and lot expiry without mixing it with the offer period',()=>{
 const product={id:'p',name:'Desodorante Aerossol',brand:'Giovanna Baby',content:'150 ml',code:'001',category:'higiene',fragrances:[{name:'Classic',barcode:'7896044949510'},{name:'Blue',barcode:'00012345600012'}]};
 const offer={...campaign,items:[{id:'i',priceCents:1999,unit:'un',expiresOn:'2026-12-15',product}]};
 render(<ProductOffers campaign={offer} preview/>);
 expect(screen.getByText('Giovanna Baby')).toBeInTheDocument();
 expect(screen.getByText('Fragrâncias: Classic / Blue')).toBeInTheDocument();
 expect(screen.getByText('Embalagem: 150 ml')).toBeInTheDocument();
 expect(screen.getByLabelText('Detalhes de Desodorante Aerossol').parentElement).not.toHaveAttribute('open');
 expect(screen.getByText('Validade: 15/12/2026')).toBeVisible();
 fireEvent.click(screen.getByText('Detalhes'));
 expect(screen.getByText('GTIN Classic: 7896044949510')).toBeInTheDocument();
 expect(screen.getByText('GTIN Blue: 00012345600012')).toBeInTheDocument();
 expect(screen.getByText('Validade: 15/12/2026')).toBeInTheDocument();
 expect(screen.getByText('Oferta: De 01/10 a 31/10')).toBeInTheDocument();
});
test('shows details as an accessible icon in the upper corner of the offer',()=>{
 render(<ProductOffers campaign={campaign} preview/>);
 const control=screen.getByLabelText('Detalhes de Produto A');
 expect(control.tagName).toBe('SUMMARY');
 expect(control.querySelector('svg')).toBeTruthy();
 fireEvent.click(control);
 expect(screen.getByText('Código interno: 001')).toBeInTheDocument();
});
test('shows eight products per page and resets pagination after a search',()=>{
 const items=Array.from({length:9},(_,index)=>({id:`i${index+1}`,priceCents:100,unit:'un',product:{id:`p${index+1}`,name:`Produto ${index+1}`,code:`00${index+1}`,category:'mercearia'}}));
 render(<ProductOffers campaign={{...campaign,items}} preview/>);
 expect(screen.getByText('Produto 8')).toBeInTheDocument();
 expect(screen.queryByText('Produto 9')).not.toBeInTheDocument();
 fireEvent.click(screen.getByRole('button',{name:'Próxima'}));
 expect(screen.getByText('Página 2 de 2')).toBeInTheDocument();
 expect(screen.getByText('Produto 9')).toBeInTheDocument();
 fireEvent.change(screen.getByRole('textbox',{name:'Buscar produto ou código'}),{target:{value:'Produto 1'}});
 expect(screen.getByText('Produto 1')).toBeInTheDocument();
 expect(screen.queryByText('Página 2 de 2')).not.toBeInTheDocument();
});



test('paginates one product in the mobile preview and adjusts when the viewport changes',()=>{
 const original=window.matchMedia;
 let change;
 const media={matches:true,addEventListener:jest.fn((event,listener)=>{change=listener}),removeEventListener:jest.fn()};
 window.matchMedia=jest.fn(()=>media);
 const items=Array.from({length:9},(_,index)=>({id:`mobile-${index}`,priceCents:100,unit:'un',product:{id:`p${index}`,name:`Oferta ${index+1}`,code:`00${index+1}`,category:'mercearia'}}));
 let view;
 try{
  view=render(<ProductOffers campaign={{...campaign,items}} preview/>);
  expect(screen.getAllByRole('article')).toHaveLength(1);
  expect(screen.getByText('Página 1 de 9')).toBeInTheDocument();
  expect(screen.queryByText('Oferta 2')).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button',{name:'Próxima'}));
  expect(screen.getByText('Oferta 2')).toBeInTheDocument();
  expect(screen.getAllByRole('article')).toHaveLength(1);
  act(()=>{media.matches=false;change();});
  expect(screen.getByText('Página 1 de 2')).toBeInTheDocument();
  expect(screen.getAllByRole('article')).toHaveLength(8);
  act(()=>{media.matches=true;change();});
  expect(screen.getAllByRole('article')).toHaveLength(1);
  fireEvent.change(screen.getByRole('textbox',{name:'Buscar produto ou código'}),{target:{value:'009'}});
  expect(screen.getByText('Oferta 9')).toBeInTheDocument();
  expect(screen.getAllByRole('article')).toHaveLength(1);
 }finally{view?.unmount();window.matchMedia=original;}
 expect(media.removeEventListener).toHaveBeenCalledWith('change',change);
});

test('shared product link opens the requested product and can clear the filter',()=>{
 window.history.replaceState({},'', '/?campanha=c&produto=p2#promocoes-c');
 try{render(<ProductOffers campaign={campaign}/>);expect(screen.getByRole('heading',{name:'Produto B'})).toBeInTheDocument();expect(screen.queryByRole('heading',{name:'Produto A'})).not.toBeInTheDocument();fireEvent.click(screen.getByRole('button',{name:'Limpar filtros'}));expect(screen.getByRole('heading',{name:'Produto A'})).toBeInTheDocument();}
 finally{window.history.replaceState({},'', '/');}
});
test('keeps the artwork share action in the top product control',()=>{
 render(<ProductOffers campaign={campaign}/>);
 expect(screen.getByRole('button',{name:'Compartilhar Produto B'})).toBeEnabled();
 expect(screen.queryByText('Preparar arte para compartilhar')).not.toBeInTheDocument();
});

test('places the full featured mobile offer before the filters and updates it on search',async()=>{
 const [first,second]=campaign.items;
 const items=[
  {...first,product:{...first.product,image:'/produto-a.png'}},
  {...second,product:{...second.product,image:'/produto-b.png'}},
 ];
 await act(async()=>{
  render(<ProductOffers campaign={{...campaign,items}} preview previewMobile previewDocument={document} previewMobileFilters/>);
 });
 const offer=screen.getByRole('article');
 expect(within(offer).getByRole('img',{name:'Produto A'})).toHaveAttribute('loading','eager');
 expect(within(offer).getByRole('heading',{name:'Produto A'})).toBeInTheDocument();
 expect(within(offer).getByLabelText('5 reais e 99 centavos por kg')).toBeInTheDocument();
 const search=screen.getByRole('textbox',{name:'Buscar produto ou código'});
 expect(offer.compareDocumentPosition(search)&Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
 fireEvent.change(search,{target:{value:'002'}});
 expect(within(offer).getByRole('heading',{name:'Produto B'})).toBeInTheDocument();
 expect(within(offer).getByLabelText('13 reais e 99 centavos por un')).toBeInTheDocument();
 expect(within(offer).getByRole('button',{name:'Ver resultados nos stories'})).toBeInTheDocument();
});

test('ordena a vitrine de Ano-Novo antes de paginar e preserva a campanha',()=>{
 const items=Array.from({length:9},(_,i)=>({...campaign.items[0],id:String(i),priceCents:i?1000-i:0,product:{...campaign.items[0].product,id:String(i),name:'Item '+(i+1)}}));
 render(<ProductOffers campaign={{...campaign,theme_key:'ano-novo',items}} preview/>);
 fireEvent.click(screen.getByText('Próxima'));
 const select=screen.getByRole('combobox',{name:/Ordenar por/});
 fireEvent.change(select,{target:{value:'price'}});
 expect(screen.getAllByRole('article')[0]).toHaveTextContent('Item 9');
 expect(screen.queryByText('Item 1')).toBeNull();
 fireEvent.change(select,{target:{value:'name'}});
 expect(screen.getAllByRole('article')[0]).toHaveTextContent('Item 1');
 expect(items[0].priceCents).toBe(0);
});

test('keeps the New Year artwork on both mobile and desktop',async()=>{
 const offer={...campaign,theme_key:'ano-novo',title:'Ano Novo',startDate:'2026-12-26',endDate:'2027-01-01'};
 const {container,rerender}=render(<ProductOffers campaign={offer} preview previewMobile previewDocument={document}/>);
 expect(container.querySelector('section')).toHaveAttribute('data-theme','ano-novo');
 expect(screen.getByRole('heading',{name:'Ano Novo'})).toBeInTheDocument();
 expect(screen.getByText('De 26/12/2026 a 01/01/2027')).toBeInTheDocument();
 expect(screen.queryByRole('textbox')).toBeNull();
 await screen.findByText('Ver todas as ofertas nos stories');
 rerender(<ProductOffers campaign={offer} preview previewMobile={false}/>);
 expect(container.querySelector('section')).toHaveAttribute('data-theme','ano-novo');
 expect(container.querySelector('section')).toHaveAttribute('data-desktop-layout','floating');
 expect(screen.getByText('De 26/12 a 01/01')).toBeInTheDocument();
});
