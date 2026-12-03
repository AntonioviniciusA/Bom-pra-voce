import {useState} from 'react';
import {seasonalThemes} from '../../bom-pra-voce-novo/src/Components/Tabloide/seasonalThemes';
import {exportThemeProfile,validateThemeProfile} from './services/themeProfiles';
import ImageLibraryEditor from './ImageLibraryEditor';
import './ThemeManager.css';

const artSlots = [
  ['desktopArt', 'PC e notebook'],
  ['mobileArt', 'Tablet e mobile'],
  ['storyArt', 'Story e arte 9:16'],
  ['flyerArt', 'Fundo do panfleto A4'],
];
const newProfile = baseKey => ({id:crypto.randomUUID(),name:'Novo tema',baseKey,accent:'#4800bd',background:'#fffdf7',desktopArt:'',mobileArt:'',storyArt:'',flyerArt:'',revision:1});
function download(name,content){const url=URL.createObjectURL(new Blob([content],{type:'application/json'}));const link=document.createElement('a');link.href=url;link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(url),30000);}

export default function ThemeManager({themes=[],selectedId,onSave,onApply,onDelete,assets=[],catalog=[],onAddAsset}) {
  const [draft,setDraft]=useState(null),[artSlot,setArtSlot]=useState(null),[message,setMessage]=useState('');
  function edit(profile){setDraft({...profile});setMessage('');}
  function save(){
    try {
      const previous=themes.find(theme=>theme.id===draft?.id);
      const profile=validateThemeProfile({...draft,revision:previous?previous.revision+1:1});
      onSave(profile);setDraft(profile);
      setMessage('Tema salvo na biblioteca. A campanha só muda ao escolher Aplicar nesta campanha.');
    } catch(error){setMessage(error.message);}
  }
  function duplicate(profile){edit({...profile,id:crypto.randomUUID(),name:`${profile.name} (cópia)`,revision:1});}
  return <section className="theme-manager" aria-labelledby="theme-manager-title">
    <header><div><h3 id="theme-manager-title">Meus temas</h3><p>O tema aplicado controla a vitrine, a arte do produto e o panfleto. Logo, produtos recortados, preços e proporções permanecem protegidos.</p></div><button type="button" onClick={()=>edit(newProfile('padrao'))}>Criar tema</button></header>
    <div className="theme-manager__list">{themes.map(profile=><article key={profile.id}>
      <strong>{profile.name}</strong><span>Base: {seasonalThemes.find(theme=>theme.key===profile.baseKey)?.label||profile.baseKey}</span>
      <div><button type="button" onClick={()=>edit(profile)}>Editar</button><button type="button" onClick={()=>duplicate(profile)}>Duplicar</button><button type="button" onClick={()=>download(`tema-${profile.name.replace(/[^a-z0-9-]/gi,'-')}.json`,exportThemeProfile(profile))}>Exportar</button><button type="button" onClick={()=>onApply(profile)}>{selectedId===profile.id?'Aplicado':'Aplicar nesta campanha'}</button><button type="button" onClick={()=>onDelete(profile.id)}>Remover</button></div>
    </article>)}</div>
    {draft&&<div className="theme-manager__editor">
      <h4>Áreas editáveis do tema</h4>
      <label>Nome<input value={draft.name} maxLength={80} onChange={event=>setDraft({...draft,name:event.target.value})}/></label>
      <label>Tema base protegido<select value={draft.baseKey} onChange={event=>setDraft({...draft,baseKey:event.target.value})}>{seasonalThemes.map(theme=><option key={theme.key} value={theme.key}>{theme.label}</option>)}</select></label>
      <div className="theme-manager__colors"><label>Cor de destaque<input type="color" value={draft.accent} onChange={event=>setDraft({...draft,accent:event.target.value})}/></label><label>Fundo<input type="color" value={draft.background} onChange={event=>setDraft({...draft,background:event.target.value})}/></label></div>
      <p>O panfleto A4 usa a cor de destaque atrás dos produtos. A arte A4 é apenas decorativa: não inclua logo, textos, preços ou fotos de produtos nela.</p>
      <div className="theme-manager__art">{artSlots.map(([slot,label])=><div key={slot}>
        <strong>{label}</strong>{draft[slot]&&<img src={draft[slot]} alt="Prévia decorativa"/>}
        <button type="button" onClick={()=>setArtSlot(slot)}>Escolher ou editar arte</button>
        {draft[slot]&&<button type="button" onClick={()=>setDraft({...draft,[slot]:''})}>Remover arte</button>}
      </div>)}</div>
      <div className="theme-manager__actions"><button type="button" onClick={()=>setDraft(null)}>Cancelar edição</button><button type="button" onClick={save}>Salvar tema</button></div>
    </div>}
    {message&&<p role="status">{message}</p>}
    {artSlot&&<ImageLibraryEditor assets={assets} catalog={catalog} current={draft?.[artSlot]?{image:draft[artSlot]}:null} onAdd={onAddAsset} onApply={image=>setDraft(current=>({...current,[artSlot]:image.image}))} onClose={()=>setArtSlot(null)}/>}
  </section>;
}
