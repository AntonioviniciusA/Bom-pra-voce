import {optimizeProductImage} from './productImages';
import {logPanelError} from './diagnostics';
import {productCatalogRequest,productCampaignDraftRequest,uploadCampaignImage} from './adminApi';
import {developmentWriteAllowed} from './developmentWrites';
const DB='bpv-product-offers-local-v1';
let draftUnsupportedUntil=0;
const unsupportedDraftApi=error=>error?.status===400&&['INVALID_REQUEST','INVALID_ACTION'].includes(error?.remoteCode);
const unsupportedDraftMessage='Rascunho salvo somente neste computador. A sincronização aguarda atualização do servidor.';
function open(){return new Promise((resolve,reject)=>{const req=indexedDB.open(DB,1);req.onupgradeneeded=()=>req.result.createObjectStore('workspace');req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(new Error('Não foi possível abrir os rascunhos locais.'));});}
export const emptyWorkspace=()=>({revision:0,catalog:[],campaigns:[],media:[],themes:[]});
async function localWorkspace(){const db=await open();return new Promise((resolve,reject)=>{const tx=db.transaction('workspace','readonly');const req=tx.objectStore('workspace').get('data');req.onsuccess=()=>resolve(req.result||emptyWorkspace());req.onerror=()=>reject(req.error);tx.oncomplete=()=>db.close();});}
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const draftFields=['id','title','campaignType','theme_key','themeProfile','startDate','endDate','conditions','priority','templateKey','items'];
const draftPayload=campaign=>Object.fromEntries(draftFields.filter(key=>campaign[key]!==undefined).map(key=>[key,campaign[key]]));
const draftHash=campaign=>JSON.stringify(draftPayload(campaign));
export function mergeCampaignDrafts(localCampaigns,remoteDrafts){
 const byId=new Map(localCampaigns.map(c=>[c.id,c]));
 for(const draft of remoteDrafts){
  const current=byId.get(draft.id);
  if(current?.pendingDelete)continue;
  const clean={...draft,remoteHash:draftHash(draft),syncError:''};
  if(!current||current.remoteHash===draftHash(current)||draftHash(current)===draftHash(draft))byId.set(draft.id,clean);
  else if((current.remoteRevision||0)<draft.remoteRevision)byId.set(draft.id,{...current,syncError:'Conflito no servidor: compare este rascunho antes de sincronizar.'});
 }
 return [...byId.values()];
}
export function mergeProductChanges(base,local,remote){
 const merged={...remote},conflicts=[];
 for(const key of new Set([...Object.keys(base||{}),...Object.keys(local||{}),...Object.keys(remote||{})])){
  if(['remoteRevision','revision'].includes(key))continue;
  const localChanged=!same(local?.[key],base?.[key]);
  const remoteChanged=!same(remote?.[key],base?.[key]);
  if(localChanged&&remoteChanged&&!same(local?.[key],remote?.[key]))conflicts.push(key);
  else if(localChanged)merged[key]=local[key];
 }
 return {...merged,revision:local.revision,remoteRevision:remote.remoteRevision,conflicts};
}
async function saveRemoteProduct(product,base){
 const action=base&&product.remoteRevision?'product_patch':'product_save';
 try{return await productCatalogRequest(action,product,product.remoteRevision||0,undefined,base)}catch(error){
  if(error?.status!==409)throw error;
  const current=(await productCatalogRequest('product_list')).find(item=>item.id===product.id);
  if(!current)throw error;
  const reconciled=mergeProductChanges(base||product,product,current);
  if(reconciled.conflicts.length){const conflict=new Error('Este produto também foi alterado em outro computador. Reabra o produto para comparar antes de salvar.');conflict.code='PRODUCT_MERGE_CONFLICT';conflict.fields=reconciled.conflicts;throw conflict;}
  const {conflicts,...retry}=reconciled;
  return productCatalogRequest('product_patch',retry,current.remoteRevision||0,undefined,current);
 }
}
export async function loadWorkspace(){
 const local=await localWorkspace();
 let campaigns=local.campaigns;
 try{
  if(Date.now()<draftUnsupportedUntil)throw Object.assign(new Error(unsupportedDraftMessage),{code:'DRAFT_API_UNAVAILABLE'});
  const remote=await productCampaignDraftRequest('list');
  campaigns=mergeCampaignDrafts(campaigns,remote);
 }catch(error){if(unsupportedDraftApi(error))draftUnsupportedUntil=Date.now()+5*60*1000;if(unsupportedDraftApi(error)||error?.code==='DRAFT_API_UNAVAILABLE')campaigns=campaigns.map(campaign=>({...campaign,syncError:unsupportedDraftMessage}));else logPanelError('campaign-drafts-load',error);}
 try {
  const remote=await productCatalogRequest('product_list');
  const pending=local.catalog.filter(p=>(p.remoteRevision||0)<(p.revision||0));
  const synchronized=[];
  for(const product of pending){
   try{const saved=await productCatalogRequest('product_save',product,product.remoteRevision||0);synchronized.push({...product,...saved,revision:product.revision});}
   catch(error){if(error?.code!=='SEND_NOT_AUTHORIZED')throw error;synchronized.push({...product,syncError:'Produto salvo somente neste computador. Autorize envios para sincronizar.'});}
  }
  const catalog=[...remote.filter(p=>!synchronized.some(localProduct=>localProduct.id===p.id)),...synchronized];
  return {...local,campaigns,catalog};
 } catch(error) {
  logPanelError('product-catalog-load',error);
  return {...local,campaigns};
 }
}
async function writeLocalWorkspace(data,expectedRevision,nextRevision){
 const db=await open();
 return new Promise((resolve,reject)=>{
  const tx=db.transaction('workspace','readwrite'),store=tx.objectStore('workspace');
  const req=store.get('data');let next,error;
  req.onsuccess=()=>{
   if((req.result?.revision||0)!==expectedRevision){error=new Error('Este rascunho foi alterado em outra janela. Recarregue antes de salvar.');tx.abort();return;}
   next={...data,revision:nextRevision};store.put(next,'data');
  };
  tx.oncomplete=()=>{db.close();resolve(next);};
  tx.onabort=tx.onerror=()=>{db.close();reject(error||new Error('Não foi possível salvar. Verifique o espaço disponível.'));};
 });
}
export async function saveWorkspace(data,onPhase){
 const base=await localWorkspace();
 const local=await writeLocalWorkspace(data,data.revision,data.revision+1);
 onPhase?.('saved-local',local.revision);
 try{
 for(const campaign of data.campaigns){
  if(campaign.pendingDelete){
   if(!campaign.remoteRevision){campaign.deleteConfirmed=true;continue;}
   try{await productCampaignDraftRequest('delete',campaign,campaign.remoteRevision);campaign.deleteConfirmed=true;campaign.syncError='';}
   catch(error){campaign.syncError=error?.status===409?'Conflito ao apagar: recarregue e confira o rascunho.':'Exclusão pendente no servidor. Autorize envios e tente novamente.';}
   continue;
  }
  if(campaign.remoteHash===draftHash(campaign))continue;
  if(Date.now()<draftUnsupportedUntil){campaign.syncError=unsupportedDraftMessage;continue;}
  try{
   if(developmentWriteAllowed())onPhase?.('syncing');
   const items=[];
   for(const item of campaign.items){
    if(item.imageOverride?.image?.startsWith('data:')){
     const uploaded=await uploadCampaignImage(item.imageOverride);
     items.push({...item,imageOverride:{...item.imageOverride,...uploaded}});
    }else items.push(item);
   }
   let themeProfile=campaign.themeProfile;
   if(themeProfile){
    themeProfile={...themeProfile};
    for(const slot of ['desktopArt','mobileArt','storyArt','flyerArt'])if(themeProfile[slot]?.startsWith('data:'))themeProfile[slot]=(await uploadCampaignImage({image:themeProfile[slot]})).image;
   }
   const remoteDraft={...draftPayload(campaign),items,...(themeProfile?{themeProfile}:{})};
   const result=await productCampaignDraftRequest('save',remoteDraft,campaign.remoteRevision||0);
   Object.assign(campaign,{items,themeProfile,remoteRevision:result.remoteRevision,remoteHash:draftHash(remoteDraft),syncError:''});
  }catch(error){
   if(unsupportedDraftApi(error))draftUnsupportedUntil=Date.now()+5*60*1000;
   else if(error?.code!=='SEND_NOT_AUTHORIZED')logPanelError('campaign-drafts-save',error);
   campaign.syncError=unsupportedDraftApi(error)?unsupportedDraftMessage:error?.code==='SEND_NOT_AUTHORIZED'?'Rascunho salvo somente neste computador. Autorize envios para sincronizar.':error?.status===409?'Conflito no servidor: compare este rascunho antes de sincronizar.':'Rascunho salvo somente neste computador. Sincronização pendente.';
  }
 }
 const catalog=[];
 for(const product of data.catalog){
  if((product.remoteRevision||0)<(product.revision||0)){
   try{if(developmentWriteAllowed())onPhase?.('syncing');const saved=await saveRemoteProduct(product,base.catalog.find(item=>item.id===product.id));Object.assign(product,saved,{revision:product.revision});}
   catch(error){if(error?.code!=='SEND_NOT_AUTHORIZED')throw error;product.syncError='Produto salvo somente neste computador. Autorize envios para sincronizar.';}
   catalog.push(product);
  }else catalog.push(product);
 }
 const synchronized={...data,catalog,campaigns:data.campaigns.filter(campaign=>!campaign.deleteConfirmed)};
 return writeLocalWorkspace(synchronized,local.revision,local.revision);
 }catch(error){
  error.localRevision=local.revision;
  throw error;
 }
}
export async function readProductImage(file){
 try {
  const images=await optimizeProductImage(file);
  return {...images,imageRevision:crypto.randomUUID(),imageApproved:false,imageAuthorized:false,imageSource:''};
 } catch(error) {logPanelError('product-image-read',error);throw error;}
}
