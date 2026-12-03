import logoUrl from '../../images/Logo.png';
import neonBackgroundUrl from '../../images/offer-themes/black-friday/explosao-neon-roxa-dourada.png';
import christmasFrameUrl from '../../images/offer-themes/natal/moldura-natalina-original.png';
import newYearDecorationUrl from '../../images/offer-themes/ano-novo/originais/story.webp';
import priceBrushUrl from '../../images/offer-themes/compartilhados/preco-pincel-v2.webp';
import regularFontUrl from '../../fonts/BarlowCondensed-Bold.ttf';
import heavyFontUrl from '../../fonts/BarlowCondensed-Black.ttf';
async function load(url){const response=await fetch(url);if(!response.ok)throw new Error('Foto indisponível.');return createImageBitmap(await response.blob());}
function contain(ctx,image,x,y,w,h){const scale=Math.min(w/image.width,h/image.height);ctx.drawImage(image,x+(w-image.width*scale)/2,y+(h-image.height*scale)/2,image.width*scale,image.height*scale);}
function squareLogo(ctx,logo,x,y,size){
  ctx.fillStyle='#230035';ctx.beginPath();ctx.roundRect(x,y,size,size,26);ctx.fill();
  ctx.strokeStyle='#fff200';ctx.lineWidth=7;ctx.stroke();
  contain(ctx,logo,x+12,y+12,size-24,size-24);
}
async function loadOfferFonts(){if(typeof FontFace!=='function'||!document.fonts)return;for(const [url,weight] of [[regularFontUrl,'700'],[heavyFontUrl,'900']]){const face=await new FontFace('Offer Condensed',`url(${url})`,{weight}).load();if(![...document.fonts].some(item=>item.family===face.family&&item.weight===face.weight))document.fonts.add(face);}}
function centered(ctx,value,y,size,color='#fff'){ctx.fillStyle=color;ctx.font=`900 ${size}px 'Offer Condensed', Arial, sans-serif`;ctx.textAlign='center';ctx.textBaseline='top';ctx.fillText(value,540,y);ctx.textAlign='left';}
export function text(ctx,value,x,y,width,height,size=48){
  for(;size>=16;size-=2){
    ctx.font=`700 ${size}px Arial`;const lines=[''];
    for(const word of value.split(/\s+/)){
      const last=lines.length-1,candidate=lines[last]?lines[last]+' '+word:word;
      if(ctx.measureText(candidate).width>width&&lines[last])lines.push(word);else lines[last]=candidate;
    }
    if(lines.length*size*1.2>height||lines.some(line=>ctx.measureText(line).width>width))continue;
    ctx.textBaseline='top';for(let i=0;i<lines.length;i++)ctx.fillText(lines[i],x,y+i*size*1.2);return;
  }
  throw new Error('Texto muito longo para a imagem. Revise a descrição e as condições.');
}
export async function createProductStory(campaign,item){
  const canvas=document.createElement('canvas');canvas.width=1080;canvas.height=1920;
  const ctx=canvas.getContext('2d');if(!ctx)throw new Error('Este navegador não permite gerar a imagem.');
  const blackFriday=campaign.theme_key==='black-friday', christmas=campaign.theme_key==='natal',newYear=campaign.theme_key==='ano-novo';
  await loadOfferFonts();
  const [photo,logo,background,priceBrush,customArt]=await Promise.all([load(item.product.image),load(logoUrl),blackFriday?load(neonBackgroundUrl):christmas?load(christmasFrameUrl):newYear?load(newYearDecorationUrl):null,blackFriday||christmas?load(priceBrushUrl):null,campaign.themeProfile?.storyArt?load(campaign.themeProfile.storyArt):null]);
  try{
    if(christmas){
      const frameScale=Math.max(1080/background.width,1920/background.height);
      const frameWidth=background.width*frameScale,frameHeight=background.height*frameScale;
      ctx.drawImage(background,(1080-frameWidth)/2,(1920-frameHeight)/2,frameWidth,frameHeight);
      if(customArt)contain(ctx,customArt,760,35,260,220);
      squareLogo(ctx,logo,435,65,210);
      ctx.fillStyle='#fffbe5';ctx.textAlign='left';
      text(ctx,campaign.title,130,285,820,130,58);
      ctx.textAlign='center';
      const day=value=>value?.split('-').reverse().join('/');
      ctx.font="900 34px 'Offer Condensed', Arial, sans-serif";
      ctx.fillText(`DE ${day(campaign.startDate)} A ${day(campaign.endDate)}`,540,430,820);
      ctx.fillStyle='rgba(35,0,53,.88)';ctx.beginPath();ctx.roundRect(108,500,864,1005,35);ctx.fill();
      contain(ctx,photo,155,520,770,570);
      ctx.fillStyle='#fff';text(ctx,item.product.name.toLocaleUpperCase('pt-BR'),165,1100,750,135,56);
      const detail=[item.product.variant,item.product.content].filter(Boolean).join(' · ');
      if(detail)text(ctx,detail,165,1230,750,65,28);
      ctx.drawImage(priceBrush,155,1310,770,145);
      ctx.fillStyle='#230052';ctx.font="900 80px 'Offer Condensed', Arial, sans-serif";ctx.textAlign='center';
      ctx.fillText(`${(item.priceCents/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})} / ${item.unit}`,540,1335,690);
      ctx.fillStyle='#fff';ctx.font="700 28px 'Offer Condensed', Arial, sans-serif";
      ctx.fillText('bompravocesupermercado.com.br',540,1610,850);
      ctx.fillStyle='#fff';text(ctx,[...new Set([campaign.conditions,item.conditions].filter(Boolean))].join(' '),130,1690,820,90,26);
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
      if(!blob)throw new Error('Não foi possível gerar a imagem.');
      return new File([blob],`oferta-${String(item.product.code||item.product.id).replace(/[^a-z0-9_-]/gi,'_')}.png`,{type:'image/png'});
    }
    if(blackFriday){
      ctx.fillStyle='#160019';ctx.fillRect(0,0,1080,1920);ctx.drawImage(background,0,0,1080,1920);
      ctx.fillStyle='rgba(18,0,25,.28)';ctx.fillRect(0,0,1080,1920);
      if(customArt)contain(ctx,customArt,800,20,220,220);
      squareLogo(ctx,logo,435,35,210);
      centered(ctx,'SELEÇÃO',260,70);centered(ctx,'BLACK',326,154);centered(ctx,'FRIDAY',470,154,'#fff200');
      centered(ctx,(campaign.title||'OFERTAS').toLocaleUpperCase('pt-BR').replace(/BLACK FRIDAY/g,'').trim()||'OFERTAS',610,46);
      ctx.save();ctx.shadowColor='#000a';ctx.shadowBlur=28;ctx.shadowOffsetY=16;contain(ctx,photo,95,660,890,575);ctx.restore();
      ctx.fillStyle='#fff';text(ctx,item.product.name.toLocaleUpperCase('pt-BR'),110,1245,860,125,48);
      const detail=[item.product.variant,item.product.content].filter(Boolean).join(' · ').toLocaleUpperCase('pt-BR');if(detail)text(ctx,detail,110,1370,860,58,29);
      ctx.drawImage(priceBrush,110,1440,860,225);centered(ctx,'PREÇO',1470,42,'#230064');
      centered(ctx,(item.priceCents/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'}),1517,100,'#230064');
      centered(ctx,`POR ${item.unit.toLocaleUpperCase('pt-BR')}`,1615,28,'#230064');
      const day=value=>value?.split('-').reverse().join('/');
      centered(ctx,campaign.startDate&&campaign.endDate?`VÁLIDO DE ${day(campaign.startDate)} A ${day(campaign.endDate)}`:'CONSULTE A VALIDADE',1690,28);
      ctx.fillStyle='#e7d9f2';text(ctx,[...new Set([campaign.conditions,item.conditions].filter(Boolean))].join(' ')||'Consulte condições e disponibilidade na loja.',90,1730,900,58,23);
      centered(ctx,'Não guarde o segredo da economia.',1814,27);centered(ctx,'Compartilhe!',1848,42,'#fff200');
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));if(!blob)throw new Error('Não foi possível gerar a imagem.');
      return new File([blob],`oferta-${item.product.code.replace(/[^a-z0-9_-]/gi,'_')}.png`,{type:'image/png'});
    }
    ctx.fillStyle=campaign.themeProfile?.accent||'#502474';ctx.fillRect(0,0,1080,1920);
    if(newYear)contain(ctx,background,750,25,260,230);
    if(customArt)contain(ctx,customArt,760,20,260,220);
    ctx.fillStyle='#fff';ctx.fillRect(60,250,960,1420);squareLogo(ctx,logo,440,270,200);
    ctx.fillStyle='#502474';text(ctx,campaign.title,100,485,880,100,50);
    contain(ctx,photo,130,600,820,420);
    ctx.fillStyle='#24202b';text(ctx,item.product.name,100,1020,880,140,56);
    text(ctx,[item.product.variant,item.product.content].filter(Boolean).join(' · '),100,1175,880,70,30);
    ctx.fillStyle='#502474';text(ctx,`${(item.priceCents/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})} / ${item.unit}`,100,1255,880,100,76);
    const day=d=>d.split('-').reverse().join('/');ctx.fillStyle='#24202b';
    text(ctx,`Válido de ${day(campaign.startDate)} a ${day(campaign.endDate)}`,100,1360,880,40,30);
    text(ctx,`Código: ${item.product.code}`,100,1405,880,30,24);
    text(ctx,[...new Set([campaign.conditions,item.conditions].filter(Boolean))].join(' '),100,1440,880,220,26);
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
    if(!blob)throw new Error('Não foi possível gerar a imagem.');
    return new File([blob],`oferta-${item.product.code.replace(/[^a-z0-9_-]/gi,'_')}.png`,{type:'image/png'});
  }finally{photo.close();logo.close();background?.close();priceBrush?.close();customArt?.close();}
}
export function downloadStory(file){const url=URL.createObjectURL(file),link=document.createElement('a');link.href=url;link.download=file.name;link.click();setTimeout(()=>URL.revokeObjectURL(url),10000);}
