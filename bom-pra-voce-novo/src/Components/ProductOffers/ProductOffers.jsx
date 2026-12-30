import {useCampaignFrame} from './campaignFrame';
import {lotExpiry} from './lotExpiry';
import {mobileFrame} from './mobileFrame';
import ProductPhoto from './ProductPhoto';
import StoryButton from './StoryButton';
import ShareDownloadMenu from './ShareDownloadMenu';
import {siteUrl} from '../../Data/seo';
import {lazy,Suspense,useEffect,useMemo,useRef,useState} from 'react';
import {Search,Share2,LayoutGrid,Beef,Milk,SprayCan,House,Info,Menu,Megaphone,ShoppingCart} from 'lucide-react';
import {seasonalTheme} from '../Tabloide/seasonalThemes';
import Logo from '../../images/Logo.png';

import blackFridaySparks from '../../images/offer-themes/black-friday/black-friday-raios-finos.webp';
import {productBarcodes,productFragrances} from './productIdentity';
import './ProductOffers.css';
import './SeasonalFrames.css';
import './SeasonalRemaining.css';
import './OfferControls.css';
import './OfferPresentation.css';
import './DesktopSectionFrames.css';
import './ContinuousFrame.css';
import './SeasonalLayout.css';
import {formatCampaignPeriod} from './campaignPeriod';
const groups=[{key:'all',label:'Todas',Icon:LayoutGrid},{key:'meat',label:'Açougue e congelados',Icon:Beef,categories:['acougue','frios']},{key:'grocery',label:'Mercearia e bebidas',Icon:Milk,categories:['mercearia','bebidas','hortifruti','padaria']},{key:'cleaning',label:'Limpeza e beleza',Icon:SprayCan,categories:['limpeza','higiene']},{key:'home',label:'Casa e bebê',Icon:House,categories:['utilidades']}];
const MOBILE_QUERY='(max-width: 767px)';
const OfferStories=lazy(()=>import(/* webpackChunkName: "mobile-offer-stories" */ './OfferStories'));
function useProductsPerPage(){
 const [mobile,setMobile]=useState(()=>typeof window!=='undefined'&&!!window.matchMedia?.(MOBILE_QUERY).matches);
 useEffect(()=>{
  const media=window.matchMedia?.(MOBILE_QUERY);
  if(!media)return;
  const update=()=>setMobile(media.matches);
  update();media.addEventListener('change',update);
  return()=>media.removeEventListener('change',update);
 },[]);
 return {pageSize:mobile?1:8,isMobile:mobile};
}
const day=value=>value?.split('-').reverse().join('/');
function CampaignTitle({theme,title}){
 if(theme==='criancas'&&title==='Momentos em família')return <>Momentos<br/><em>em família</em></>;
 if(theme==='black-friday'&&['Seleção Black Friday','Esquenta Black Friday','Semana Black Friday'].includes(title))return <><span className="season-title-lead">{title.replace(' Black Friday','')}</span><em>Black Friday<ShoppingCart className="black-friday-cart" strokeWidth={2} aria-hidden="true"/></em></>;
 if(theme==='natal'&&title==='Natal à mesa')return <>Natal <em>à mesa</em></>;
 if(theme==='ano-novo'&&title==='Um novo ano de economia')return <><span className="season-title-ribbon">Um novo ano</span><em>de economia</em></>;
 const words=(title||'Ofertas da semana').split(' '),last=words.pop();return <>{words.join(' ')} <em>{last}</em></>;
}
const mobilePeriod=(start,end)=>start&&end?'De '+(start.slice(0,7)===end.slice(0,7)?start.slice(8):day(start))+' a '+day(end):'Período a definir';
function Photo({product,featured=false,cutout=false}){const[failed,setFailed]=useState(false);return <div className="product-offer__photo">{product.image&&!failed?featured?<ProductPhoto loading="eager" product={product} cutout={cutout} sizes="(max-width: 480px) 85vw, 420px" onError={()=>setFailed(true)}/>:<img src={product.imageSmall||product.image} srcSet={product.imageSmall?`${product.imageSmall} 480w, ${product.image} 1200w`:undefined} sizes={featured?'(max-width: 400px) 34vw, 180px':'(max-width: 600px) 45vw, 240px'} alt={product.name} loading={featured?'eager':'lazy'} decoding="async" onError={()=>setFailed(true)}/>:<span>Foto do produto<br/><small>Aguardando cadastro e revisão</small></span>}</div>}
function Price({cents,unit}){if(!Number.isSafeInteger(cents)||cents<=0)return <div className="product-offer__price product-offer__price--pending"><span>Preço a definir</span></div>;const [whole,fraction]=(cents/100).toFixed(2).split('.');return <div className="product-offer__price" aria-label={`${whole} reais e ${fraction} centavos por ${unit}`}><span>R$</span><strong>{whole}<sup>,{fraction}</sup></strong><small>/{unit}</small></div>}
function OfferDetails({campaign,item,mobile=false,compact=false,labeled=false}){const Icon=compact||labeled?Info:Menu;return <details className="product-offer__details"><summary aria-label={`Detalhes de ${item.product.name}`}><Icon aria-hidden="true"/><span className={labeled?undefined:"sr-only"}>Detalhes</span></summary><div><p>Código interno: {item.product.code||'A definir'}</p>{productFragrances(item.product).filter(f=>f.barcode).map((f,index)=><p key={`${f.barcode}-${index}`}>GTIN{f.name?` ${f.name}`:''}: {f.barcode}</p>)}<p>Oferta: {(mobile?mobilePeriod:formatCampaignPeriod)(campaign.startDate,campaign.endDate)}</p><p>{item.conditions||campaign.conditions||'Condições a definir'}</p></div></details>}
function OfferCard({campaign,item,preview,floating}) {
 const {product}=item;
 const fragrances=productFragrances(product).map(variant=>variant.name).filter(Boolean);
 return <article className="product-offer">
  {!floating&&<StoryButton campaign={campaign} item={item} preview={preview}/>}
  <Photo key={`${product.id}:${product.imageRevision}`} product={product}/>
  <div className="product-offer__body">
   {product.brand&&<span className="product-offer__brand">{product.brand}</span>}
   <h3 data-long-name={product.name?.length>36 || undefined}>{product.name}</h3>
   {!!fragrances.length&&<p className="product-offer__variants">Fragrâncias: {fragrances.join(' / ')}</p>}
   {product.content&&<p className="product-offer__content">Embalagem: {product.content}</p>}
   <Price cents={item.priceCents} unit={item.unit}/>
   {!item.noExpiry && <div className="offer-lot-expiry">{lotExpiry(item)}</div>}
   {!floating&&<OfferDetails campaign={campaign} item={item}/>}
  </div>
  {floating&&<div className="product-offer__floating-actions">
   <OfferDetails campaign={campaign} item={item} labeled/>
   <StoryButton campaign={campaign} item={item} preview={preview}/>
  </div>}
 </article>;
}
function MobileOffer({campaign,item,preview,onOpen,hasFilters}) {
 return <div className="product-offers__mobile-feature">
  {item ? <article className="product-offer">
   <StoryButton campaign={campaign} item={item} preview={preview}/>
   <Photo key={item.product.id} product={item.product} featured cutout={mobileFrame(campaign)==="natal"}/>
   <div className="product-offer__body">
    {item.product.brand&&<span className="product-offer__brand">{item.product.brand}</span>}
    <h3>{item.product.name}</h3>
    {item.product.content&&<p className="product-offer__content">{item.product.content}</p>}
    <Price cents={item.priceCents} unit={item.unit}/>
   {!item.noExpiry && <div className="offer-lot-expiry">{lotExpiry(item)}</div>}

    <button type="button" className="product-offers__open-stories" onClick={onOpen}>{hasFilters?'Ver resultados nos stories':'Ver todas as ofertas nos stories'}</button>
    <OfferDetails campaign={campaign} item={item} mobile/>
   </div>
  </article> : <p className="product-offers__empty" role="status">{campaign.items.length?'Nenhum produto corresponde aos filtros.':campaign.emptyMessage||'Nenhuma oferta disponível no momento.'}</p>}
 </div>;
}
function CampaignAwareness({theme}) {
  return <aside className="product-offers__awareness" aria-label={`Comunicação institucional: ${theme.label}`}>
    <img src={theme.mobile} alt="" width="48" height="48" />
    <strong>{theme.label}</strong>
    {theme.key==='outubro-rosa'&&<a href="https://www.gov.br/inca/pt-br/assuntos/cancer/tipos/mama/versao-para-populacao/deteccao-precoce" target="_blank" rel="noopener noreferrer">Informações do INCA <span className="sr-only">(nova aba)</span></a>}
  </aside>;
}
function StoriesLoading(){return <div className="offer-stories-loading" role="status" aria-label="Carregando categorias de ofertas"><div className="offer-stories-loading__rail" aria-hidden="true">{Array.from({length:4},(_,index)=><span key={index}/>)}</div><small>Carregando ofertas…</small></div>}
export default function ProductOffers({campaign,preview=false,previewMobile,onVisualReady,previewDocument,previewMobileFilters=false,desktopLayout="floating"}){
 const sectionRef=useRef(null);
 const[category,setCategory]=useState('all'),[query,setQuery]=useState(''),[page,setPage]=useState(1);const theme=seasonalTheme(campaign.themeProfile?.baseKey||campaign.theme_key);
 const [sharedProduct,setSharedProduct]=useState(()=>{const params=new URLSearchParams(window.location.search);return params.get('campanha')===campaign.id?params.get('produto'):null;});
 const filtered=useMemo(()=>{const q=query.trim().toLocaleLowerCase('pt-BR'),group=groups.find(c=>c.key===category);const exact=campaign.items.filter(i=>i.product.code?.toLocaleLowerCase('pt-BR')===q||productBarcodes(i.product).includes(q));return (q&&exact.length?exact:campaign.items).filter(({product:p})=>(!sharedProduct||p.id===sharedProduct)&&(category==='all'||group?.categories.includes(p.category))&&(!q||exact.length||[p.name,p.brand,p.code,p.content,...productFragrances(p).flatMap(f=>[f.name,f.barcode])].some(v=>v?.toLocaleLowerCase('pt-BR').includes(q))));},[campaign,category,query,sharedProduct]);
 useEffect(()=>{
  if(preview||new URLSearchParams(window.location.search).get('campanha')!==campaign.id)return;
  const frame=requestAnimationFrame(()=>document.getElementById(`promocoes-${campaign.id}`)?.scrollIntoView?.({block:'start'}));
  return()=>cancelAnimationFrame(frame);
 },[campaign.id,preview]);
 const responsive=useProductsPerPage();const isMobile=previewMobile===undefined?responsive.isMobile:previewMobile;const pageSize=isMobile?1:8;const previewStories=preview&&Boolean(previewDocument);const mobileStories=isMobile&&(!preview||previewStories);
 const floatingDesktop=!isMobile&&theme&&!campaign.themeProfile&&desktopLayout==="floating";
 const showPreviewFilters=preview&&mobileStories&&previewMobileFilters;
 function openFirstStory(){
  const stories=sectionRef.current?.querySelector('.offer-stories, .offer-stories-loading');
  const first=stories?.querySelector('.offer-stories__rail button');
  if(first)first.click();
  else stories?.scrollIntoView?.({block:'nearest'});
 }
 const newYearGrid=floatingDesktop&&theme.key==='ano-novo';
 const [order,setOrder]=useState('campaign');
 const ordered=useMemo(()=>{
   if(!newYearGrid||order==='campaign')return filtered;
   if(order==='name')return [...filtered].sort((a,b)=>a.product.name.localeCompare(b.product.name,'pt-BR',{numeric:true}));
   const price=item=>Number.isSafeInteger(item.priceCents)&&item.priceCents>0?item.priceCents:Infinity;
   return [...filtered].sort((a,b)=>price(a)-price(b));
 },[filtered,newYearGrid,order]);
 const pageCount=Math.max(1,Math.ceil(filtered.length/pageSize)),paged=ordered.slice((page-1)*pageSize,page*pageSize);
 useEffect(()=>setPage(1),[category,query,campaign.id,campaign.revision,pageSize]);
 useEffect(()=>{if(page>pageCount)setPage(current=>Math.min(current,pageCount));},[page,pageCount]);
 useEffect(()=>{
  if(preview||isMobile||!onVisualReady)return undefined;
  let cancelled=false;
  const frame=requestAnimationFrame(()=>{
   const images=[...sectionRef.current.querySelectorAll('img')].filter(image=>image.getBoundingClientRect().top<window.innerHeight+160);
   const settled=images.map(image=>image.complete?(image.decode?.().catch(()=>{})||Promise.resolve()):new Promise(resolve=>{image.addEventListener('load',resolve,{once:true});image.addEventListener('error',resolve,{once:true});}));
   Promise.race([Promise.all(settled),new Promise(resolve=>setTimeout(resolve,1600))]).then(()=>{if(!cancelled)onVisualReady();});
  });
  return()=>{cancelled=true;cancelAnimationFrame(frame);};
 },[campaign.id,campaign.revision,isMobile,onVisualReady,page,preview]);
 const profile=campaign.themeProfile;
 const source=(isMobile ? theme?.portrait : theme?.landscape) || theme?.frame;
 const surface=useCampaignFrame(!profile && source,isMobile,theme?.key);
 const themeStyle=profile ? {
  '--ink':profile.accent,
  '--theme-background':profile.background,
 } : theme?.frame ? {'--campaign-frame':`url("${surface || source}")`} : undefined;
 const shareLink=new URL('/',siteUrl);shareLink.searchParams.set('campanha',campaign.id);shareLink.hash=`promocoes-${campaign.id}`;

 return <section ref={sectionRef} className={`product-offers product-offers--public${preview?' product-offers--preview':''}`} id={campaign.id ? `promocoes-${campaign.id}` : "promocoes"} data-theme={(isMobile ? mobileFrame(campaign) : theme?.key)||'padrao'} data-light-frame={theme?.lightFrame&&!profile?'true':undefined} data-has-frame={theme?.frame&&!profile?'true':undefined} data-desktop-layout={floatingDesktop?"floating":desktopLayout==="legacy"?"legacy":undefined} data-mobile-stories={mobileStories?'true':undefined} data-custom-theme={campaign.themeProfile?'true':undefined} style={themeStyle} aria-labelledby={`product-offers-title-${campaign.id||"empty"}`}><div className="product-offers__inner">
 <header className="product-offers__heading">{theme&&!theme.institutional&&(!theme.frame||profile?.desktopArt||profile?.mobileArt)&&((!isMobile&&!floatingDesktop)||(campaign.themeProfile?.mobileArt&&isMobile))&&<img className="product-offers__theme-art" src={isMobile?campaign.themeProfile.mobileArt:campaign.themeProfile?.desktopArt||theme.desktop} alt="" loading="lazy" decoding="async"/>}<img className="product-offers__logo" src={Logo} alt="Bom pra você Supermercado" decoding="async"/><div className="product-offers__headline">{!isMobile&&!floatingDesktop&&theme?.key==="black-friday"&&<div className="black-friday-ornaments" aria-hidden="true"><img className="black-friday-sparks" src={blackFridaySparks} width="64" height="64" alt="" draggable="false" loading="lazy" decoding="async"/></div>}<h2 id={`product-offers-title-${campaign.id||"empty"}`}>{theme?.frame&&!profile ? campaign.title : <CampaignTitle theme={theme?.key} title={campaign.title}/>}</h2><p>{(mobileStories?mobilePeriod:formatCampaignPeriod)(campaign.startDate,campaign.endDate)}</p></div></header>
 {mobileStories&&<Suspense fallback={<StoriesLoading/>}><OfferStories campaign={campaign} items={filtered} onVisualReady={onVisualReady} previewDocument={previewDocument}/></Suspense>}
 {mobileStories&&<MobileOffer campaign={campaign} item={filtered[0]} preview={preview} onOpen={openFirstStory} hasFilters={showPreviewFilters&&(query||category!=='all')}/>}
 {theme?.institutional&&<CampaignAwareness theme={theme}/>}
 {(!isMobile||(preview&&!previewStories)||showPreviewFilters)&&<div className={`product-offers__toolbar${showPreviewFilters?' product-offers__toolbar--preview-mobile':''}`}><label className="product-offers__search"><Search size={23} aria-hidden="true"/><span className="sr-only">Buscar produto ou código</span><input value={query} onChange={e=>{setSharedProduct(null);setQuery(e.target.value)}} placeholder="Buscar produtos…"/></label>
 <div className="product-offers__categories" role="group" aria-label="Categorias">{groups.map(({key,label,Icon})=><button key={key} type="button" aria-pressed={category===key} onClick={()=>{setSharedProduct(null);setCategory(key)}}><Icon aria-hidden="true"/><span>{label}</span></button>)}</div>
 </div>}

 {(!isMobile||(preview&&!previewStories))&&<>
 {(query||category!=='all'||sharedProduct)&&<p className="product-offers__count" role="status">{filtered.length} produtos <button onClick={()=>{setQuery('');setCategory('all');setSharedProduct(null)}}>Limpar filtros</button></p>}
 {newYearGrid&&filtered.length>1&&<div className="virada-order">
   <span aria-live="polite">{(page-1)*pageSize+1}–{Math.min(page*pageSize,filtered.length)} de {filtered.length} produtos</span>
   <label>Ordenar por <select value={order} onChange={event=>{setOrder(event.target.value);setPage(1)}}>
     <option value="campaign">Ordem da campanha</option>
     <option value="price">Menor preço</option>
     <option value="name">Nome de A a Z</option>
   </select></label>
 </div>}
 <div className="product-offers__grid">{paged.map(item=><OfferCard key={item.id} campaign={campaign} item={item} preview={preview} floating={floatingDesktop}/>)}</div>
 {pageCount>1&&(preview||!isMobile)&&<nav className="product-offers__pagination" aria-label="Paginação dos produtos"><button type="button" disabled={page===1} onClick={()=>setPage(value=>value-1)}>Anterior</button><span aria-live="polite">Página {page} de {pageCount}</span><button type="button" disabled={page===pageCount} onClick={()=>setPage(value=>value+1)}>Próxima</button></nav>}

 {!filtered.length&&<div className="product-offers__empty"><p>{campaign.items.length?(sharedProduct?'Este produto não está mais disponível nesta campanha. Limpe os filtros para ver as ofertas atuais.':'Nenhum produto corresponde aos filtros.'):(campaign.emptyMessage||'Inclua os produtos da campanha para conferir a composição.')}</p></div>}
 <footer className="product-offers__footer">{!theme?.institutional&&theme?.key!=="criancas"&&<Megaphone className="product-offers__megaphone" aria-hidden="true"/>}<div className="product-offers__invitation"><p>Não guarde o segredo da economia.</p><strong>Compartilhe!</strong></div><ShareDownloadMenu campaign={campaign} items={campaign.items} shareUrl={preview?undefined:shareLink.href} triggerClassName="product-offers__share-all" triggerLabel="Compartilhar ofertas" disabled={!campaign.items.length} triggerContent={<><Share2 size={24} aria-hidden="true"/><span>Compartilhar ofertas</span></>}/><small className="product-offers__disclaimer">{preview?'Prévia local · produtos e preços ainda não publicados.':campaign.conditions}</small></footer></>}</div></section>
}
