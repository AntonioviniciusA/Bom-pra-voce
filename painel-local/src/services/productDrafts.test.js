import {describe,expect,test} from 'vitest';
import {mergeProductChanges,mergeCampaignDrafts} from './productDrafts';

describe('conciliação do catálogo de produtos',()=>{
 test('preserva a categoria editada localmente quando outro campo mudou no servidor',()=>{
  const base={id:'p1',revision:2,remoteRevision:4,name:'Produto',category:'mercearia',brand:'Marca antiga'};
  const local={...base,revision:3,category:'higiene'};
  const remote={...base,remoteRevision:5,brand:'Marca atualizada'};
  const result=mergeProductChanges(base,local,remote);
  expect(result).toMatchObject({category:'higiene',brand:'Marca atualizada',revision:3,remoteRevision:5,conflicts:[]});
 });

 test('não sobrescreve quando o mesmo campo mudou de formas diferentes',()=>{
  const base={id:'p1',revision:2,remoteRevision:4,category:'mercearia'};
  const result=mergeProductChanges(base,{...base,revision:3,category:'higiene'},{...base,remoteRevision:5,category:'limpeza'});
  expect(result.conflicts).toEqual(['category']);
 });
});

test('recovers remote drafts without replacing unsynchronized local edits',()=>{
 const local=[{id:'one',title:'Edição local',remoteRevision:1,remoteHash:'older',items:[]}];
 const remote=[{id:'one',title:'Edição remota',remoteRevision:2,items:[]},{id:'two',title:'Outra campanha',remoteRevision:1,items:[]}];
 const merged=mergeCampaignDrafts(local,remote);
 expect(merged[0].title).toBe('Edição local');
 expect(merged[0].syncError).toMatch(/Conflito/);
 expect(merged[1].title).toBe('Outra campanha');
});
test('does not restore a remotely listed draft marked for deletion locally',()=>{
 const local=[{id:'one',title:'Remover',remoteRevision:2,pendingDelete:true,items:[]}];
 expect(mergeCampaignDrafts(local,[{id:'one',title:'Remoto',remoteRevision:2,items:[]}])[0].pendingDelete).toBe(true);
});
