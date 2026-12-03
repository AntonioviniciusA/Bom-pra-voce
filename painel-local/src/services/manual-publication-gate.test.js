import {afterEach,expect,test,vi} from 'vitest';
vi.mock('@supabase/supabase-js',()=>({createClient:()=>({auth:{getSession:async()=>({data:{session:{access_token:'test'}}})}})}));
vi.mock('./config',()=>({apiConfig:()=>({ready:true,url:'https://test.supabase.co',key:'public'}),AdminApiError:class extends Error{constructor(code,message,status=0){super(message);this.code=code;this.status=status;}}}));
vi.mock('./authStorage',()=>({developmentModeEnabled:()=>true,authStorage:{},setRememberDevice:vi.fn()}));
import {productCampaignRequest,productCampaignDraftRequest} from './adminApi';
import {registerSensitiveActionHandler,requirePublicationPermit,revokePublicationPermit} from './sensitiveAction';

const image=`https://test.supabase.co/storage/v1/object/public/promotion-public/products/assets/${'a'.repeat(43)}.webp`;
const campaign={id:'c',title:'Semana',theme_key:'padrao',startDate:'2090-01-01',endDate:'2090-01-02',conditions:'Enquanto durarem os estoques',items:[{id:'i',priceCents:599,unit:'un',noExpiry:true,product:{id:'p',revision:1,name:'Produto',code:'001',identifierType:'plu',noGtinReason:'Interno',category:'utilidades',image,imageSmall:image,imageRevision:'r1',imageSource:'Própria',imageApproved:true,imageAuthorized:true}}]};
afterEach(()=>{vi.unstubAllGlobals();});

test('MFA permits manual publication while automatic writes remain blocked',async()=>{
 const unregister=registerSensitiveActionHandler(async()=>true);
 const permit=await requirePublicationPermit('c');
 vi.stubGlobal('fetch',vi.fn(async()=>({ok:true,status:200,json:async()=>({id:'c',revision:1,state:'published'})})));
 try{
  await expect(productCampaignRequest('publish',campaign,0,undefined,undefined,permit)).resolves.toMatchObject({revision:1});
  expect(fetch).toHaveBeenCalledTimes(1);
  await expect(productCampaignDraftRequest('save',campaign)).rejects.toMatchObject({code:'SEND_NOT_AUTHORIZED'});
  await expect(productCampaignRequest('publish',{...campaign,id:'other'},0,undefined,undefined,permit)).rejects.toMatchObject({code:'PUBLICATION_MFA_EXPIRED'});
  revokePublicationPermit(permit);
  await expect(productCampaignRequest('publish',campaign,0,undefined,undefined,permit)).rejects.toMatchObject({code:'PUBLICATION_MFA_EXPIRED'});
  expect(fetch).toHaveBeenCalledTimes(1);
 }finally{unregister();revokePublicationPermit(permit);}
});
