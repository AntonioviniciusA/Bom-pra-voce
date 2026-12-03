import {seasonalThemes} from '../../../bom-pra-voce-novo/src/Components/Tabloide/seasonalThemes';

const baseKeys=new Set(seasonalThemes.map(theme=>theme.key));
const color=/^#[0-9a-fA-F]{6}$/;
const image=value=>typeof value==='string'&&(!value||/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/.test(value)&&value.length<=2800000||/^https:\/\/[a-z0-9-]+\.supabase\.co\/storage\/v1\/object\/public\/promotion-public\/products\/assets\/[A-Za-z0-9_-]{43}\.(?:png|webp|jpg)$/.test(value));
const luminance=value=>[1,3,5].map(index=>parseInt(value.slice(index,index+2),16)/255).map(channel=>channel<=.04045?channel/12.92:((channel+.055)/1.055)**2.4).reduce((sum,channel,index)=>sum+channel*[.2126,.7152,.0722][index],0);

export function validateThemeProfile(input){
  if(!input||typeof input!=='object'||Array.isArray(input))throw new Error('Tema inválido.');
  const allowed=new Set(['id','name','baseKey','accent','background','desktopArt','mobileArt','storyArt','flyerArt','revision']);
  if(Object.keys(input).some(key=>!allowed.has(key)))throw new Error('O arquivo contém áreas fora do template protegido.');
  const name=String(input.name||'').trim();
  if(!name||name.length>80||!baseKeys.has(input.baseKey)||!color.test(input.accent)||!color.test(input.background)||!['desktopArt','mobileArt','storyArt','flyerArt'].every(key=>image(input[key]||'')))throw new Error('Revise nome, tema base, cores e imagens do tema.');
  if(luminance(input.accent)>.18||luminance(input.background)<.65)throw new Error('Use uma cor de destaque escura e um fundo claro para manter a leitura dos preços e títulos.');
  return {id:typeof input.id==='string'&&/^[a-zA-Z0-9-]{8,80}$/.test(input.id)?input.id:crypto.randomUUID(),name,baseKey:input.baseKey,accent:input.accent.toLowerCase(),background:input.background.toLowerCase(),desktopArt:input.desktopArt||'',mobileArt:input.mobileArt||'',storyArt:input.storyArt||'',flyerArt:input.flyerArt||'',revision:Number.isSafeInteger(input.revision)&&input.revision>0?input.revision:1};
}

export function exportThemeProfile(profile){return JSON.stringify({format:'bpv-theme-v1',theme:validateThemeProfile(profile)},null,2);}
export function importThemeProfile(text){const parsed=JSON.parse(text);if(parsed?.format!=='bpv-theme-v1')throw new Error('Formato de tema não reconhecido.');return {...validateThemeProfile(parsed.theme),id:crypto.randomUUID(),revision:1};}
