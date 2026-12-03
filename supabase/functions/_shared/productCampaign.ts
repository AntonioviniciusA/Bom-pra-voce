import {isProductImageUrl} from './productImages.ts';
import { HttpError } from './http.ts';

const categories = ['hortifruti','acougue','mercearia','bebidas','limpeza','higiene','padaria','frios','utilidades'];
const themes = ['padrao','verao','volta-a-rotina','carnaval','volta-as-aulas','consumidor','pascoa','maes','festa-junina','namorados','ferias','inverno','pais','primavera','setembro-amarelo','criancas','outubro-rosa','black-friday','natal','ano-novo','aniversario-loja'];
const campaignTypes = ['weekly','seasonal','commercial','institutional'];
const themeArtSlots = ['desktopArt','mobileArt','storyArt','flyerArt'];
const luminance=(value:string)=>[1,3,5].map(index=>parseInt(value.slice(index,index+2),16)/255).map(channel=>channel<=.04045?channel/12.92:((channel+.055)/1.055)**2.4).reduce((sum,channel,index)=>sum+channel*[.2126,.7152,.0722][index],0);
function fail(message: string): never { throw new HttpError(422,'INVALID_CAMPAIGN',message); }
function string(value: unknown, max: number, required = true): string {
  if (typeof value !== 'string' || value.length > max || (required && !value.trim())) fail('Revise os textos da campanha e dos produtos.');
  return value.trim();
}
function date(value: unknown): string {
  const text = string(value,10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text) || !Number.isFinite(Date.parse(text)) || new Date(text).toISOString().slice(0,10) !== text) fail('PerÃ­odo invÃ¡lido.');
  return text;
}
export function validateThemeProfile(input:any,baseUrl:string){
  if(input==null)return null;
  if(typeof input!=='object'||Array.isArray(input)||Object.keys(input).some(key=>!['id','name','baseKey','accent','background','desktopArt','mobileArt','storyArt','flyerArt','revision'].includes(key)))fail('Tema personalizado inválido.');
  const name=string(input.name,80),id=string(input.id,80),baseKey=string(input.baseKey,40);
  if(!themes.includes(baseKey)||!/^#[0-9a-fA-F]{6}$/.test(input.accent)||!/^#[0-9a-fA-F]{6}$/.test(input.background)||!Number.isSafeInteger(input.revision)||input.revision<1)fail('Revise o tema personalizado.');
  if(luminance(input.accent)>.18||luminance(input.background)<.65)fail('O tema precisa de destaque escuro e fundo claro.');
  const arts=Object.fromEntries(themeArtSlots.map(slot=>[slot,input[slot]?string(input[slot],2048):'']));
  if(Object.values(arts).some(url=>url&&!isProductImageUrl(url,baseUrl)))fail('Arte do tema inválida.');
  return {id,name,baseKey,accent:input.accent.toLowerCase(),background:input.background.toLowerCase(),revision:input.revision,...arts};
}
export function gtin(value: string): boolean {
  if (!/^(\d{8}|\d{12}|\d{13}|\d{14})$/.test(value)) return false;
  const digits = [...value].map(Number), check = digits.pop();
  return (10 - digits.reverse().reduce((s,n,i)=>s+n*(i%2 ? 1 : 3),0)%10)%10 === check;
}
// Only this allowlisted snapshot reaches the database/public response.
export function validateProductCampaign(input: any, baseUrl = '', options: {requireImageApproval?: boolean} = {}) {
  const requireImageApproval = options.requireImageApproval !== false;
  if (!input || !Array.isArray(input.items) || !input.items.length || input.items.length > 100) fail('Inclua entre 1 e 100 produtos.');
  const startDate = date(input.startDate), endDate = date(input.endDate);
  if (endDate < startDate) fail('O fim deve ser igual ou posterior ao inÃ­cio.');
  const starts_at = `${startDate}T00:00:00-03:00`;
  const ends_at = new Date(Date.parse(`${endDate}T00:00:00-03:00`)+86400000).toISOString();
  if (Date.parse(ends_at) <= Date.now()) fail('A campanha jÃ¡ terminou.');
  if (!themes.includes(input.theme_key)) fail('Tema invÃ¡lido.');
  const ids = new Set(), codes = new Set(), barcodes = new Set();
  const items = input.items.map((item: any) => {
    const p = item?.product;
    if (!p || !Number.isSafeInteger(item.priceCents) || item.priceCents <= 0 || item.priceCents > 99999999 || !['un','kg','L','pacote'].includes(item.unit)) fail('Confira produto, preÃ§o e unidade.');
    const id = string(item.id,80), productId = string(p.id,80), code = string(p.code,60);
    const explicitFragrances = Array.isArray(p.fragrances) ? p.fragrances : [];
    if(explicitFragrances.length>8) fail('Informe no máximo 8 fragrâncias por produto.');
    const fragrances = explicitFragrances.length ? explicitFragrances : [{name:'',barcode:p.barcode ?? ''}];
    const checkedFragrances=fragrances.map((f:any)=>({name:string(f?.name ?? '',120,explicitFragrances.length>0),barcode:string(f?.barcode ?? '',14,p.identifierType==='gtin')}));
    const barcode=checkedFragrances[0].barcode;
    if (ids.has(productId) || codes.has(code)) fail('HÃ¡ produtos ou cÃ³digos duplicados.');
    ids.add(productId); codes.add(code);
    if (!['gtin','plu'].includes(p.identifierType) || (p.identifierType === 'gtin' && checkedFragrances.some(f=>!gtin(f.barcode)))) fail('Confira a identificaÃ§Ã£o do produto.');
    for(const f of checkedFragrances){if(f.barcode){const normalized=f.barcode.padStart(14,'0');if(barcodes.has(normalized))fail('Há códigos de barras repetidos.');barcodes.add(normalized);}}
    const noGtinReason = string(p.noGtinReason ?? '',200,p.identifierType === 'plu');
    if (!categories.includes(p.category) || (requireImageApproval && p.imageApproved !== true) || p.imageAuthorized !== true || !Number.isSafeInteger(p.revision) || p.revision < 1) fail('Revise e aprove a imagem e a categoria do produto.');
    const imageSource = string(p.imageSource,500);
    const image = string(p.image,2800000);
    if (!/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/.test(image) && !isProductImageUrl(image,baseUrl)) fail('Anexe uma foto JPG, PNG ou WebP para publicar.');
    const imageSmall = p.imageSmall ? string(p.imageSmall,2048) : '';
    if(imageSmall && !isProductImageUrl(imageSmall,baseUrl)) fail('Miniatura inválida.');
    const noExpiry=item.noExpiry===true;
    const expiresOn=noExpiry?'':date(item.expiresOn);
    if(!noExpiry&&expiresOn<startDate)fail('O lote vence antes do início da campanha.');
    return {id,priceCents:item.priceCents,unit:item.unit,noExpiry,...(noExpiry?{}:{expiresOn}),conditions:string(item.conditions ?? '',500,false),product:{id:productId,revision:p.revision,name:string(p.name,120),code,barcode,fragrances:explicitFragrances.length?checkedFragrances:[],identifierType:p.identifierType,noGtinReason,brand:string(p.brand ?? '',120,false),variant:string(p.variant ?? '',120,false),content:string(p.content ?? '',120,false),category:p.category,image,...(imageSmall?{imageSmall}:{}),imageRevision:string(p.imageRevision ?? `revision-${p.revision}`,80),imageSource,imageApproved:requireImageApproval?true:p.imageApproved===true,imageAuthorized:true}};
  });
  const campaignType=campaignTypes.includes(input.campaignType)?input.campaignType:'seasonal';
  const priority=input.priority ?? 50;
  if(!Number.isSafeInteger(priority)||priority<0||priority>100)fail('A prioridade deve estar entre 0 e 100.');
  const themeProfile=validateThemeProfile(input.themeProfile,baseUrl);
  if(themeProfile&&themeProfile.baseKey!==input.theme_key)fail('Tema base incompatível com a campanha.');
  return {title:string(input.title,120),campaignType,priority,theme_key:input.theme_key,...(themeProfile?{themeProfile}:{}),startDate,endDate,starts_at,ends_at,conditions:string(input.conditions,500),items};
}

export function validateCatalogProduct(input: any, baseUrl = '') {
  const date='2099-12-31';
  return validateProductCampaign({title:'Catálogo',theme_key:'padrao',startDate:date,endDate:date,conditions:'Cadastro permanente',items:[{id:input?.id,priceCents:1,unit:'un',expiresOn:date,conditions:'',product:input}]},baseUrl,{requireImageApproval:false}).items[0].product;
}
