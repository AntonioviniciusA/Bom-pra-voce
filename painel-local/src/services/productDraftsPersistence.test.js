import {afterEach,expect,test,vi} from 'vitest';
import {waitFor} from '@testing-library/react';
import {saveWorkspace} from './productDrafts';
import {productCampaignDraftRequest} from './adminApi';

vi.mock('./adminApi',()=>({
  productCampaignDraftRequest:vi.fn(),
  productCatalogRequest:vi.fn(),
  uploadCampaignImage:vi.fn(),
}));
vi.mock('./developmentWrites',()=>({developmentWriteAllowed:()=>true}));

const previousIndexedDB=globalThis.indexedDB;
afterEach(()=>{
  globalThis.indexedDB=previousIndexedDB;
  vi.clearAllMocks();
});

function memoryIndexedDB(initial){
  let data=structuredClone(initial);
  return {
    get data(){return data;},
    open(){
      const request={};
      queueMicrotask(()=>{
        request.result={
          close(){},
          transaction(_name,mode){
            const transaction={
              abort(){queueMicrotask(()=>transaction.onabort?.());},
              objectStore(){return {
                get(){
                  const result={};
                  queueMicrotask(()=>{
                    result.result=structuredClone(data);
                    result.onsuccess?.();
                    if(mode==='readonly')queueMicrotask(()=>transaction.oncomplete?.());
                  });
                  return result;
                },
                put(next){data=structuredClone(next);queueMicrotask(()=>transaction.oncomplete?.());},
              };},
            };
            return transaction;
          },
        };
        request.onsuccess?.();
      });
      return request;
    },
  };
}

test('persists the draft locally before remote synchronization and preserves it when sending is blocked',async()=>{
  const database=memoryIndexedDB({revision:0,catalog:[],campaigns:[]});
  globalThis.indexedDB=database;
  let rejectRemote;
  productCampaignDraftRequest.mockImplementation(()=>new Promise((_resolve,reject)=>{rejectRemote=reject;}));
  const phases=[];
  const operation=saveWorkspace({revision:0,catalog:[],campaigns:[{id:'draft',title:'Campanha',items:[]}]},phase=>phases.push(phase));
  await waitFor(()=>expect(rejectRemote).toBeTypeOf('function'));
  expect(database.data).toMatchObject({revision:1,campaigns:[{id:'draft',title:'Campanha'}]});
  expect(phases).toEqual(['saved-local','syncing']);
  rejectRemote(Object.assign(new Error('Envio bloqueado'),{code:'SEND_NOT_AUTHORIZED'}));
  const result=await operation;
  expect(result.campaigns[0].syncError).toMatch(/salvo somente neste computador/i);
  expect(database.data.campaigns[0].syncError).toBe(result.campaigns[0].syncError);
});
