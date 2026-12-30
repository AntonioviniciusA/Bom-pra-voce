import {seasonalTheme} from '../Tabloide/seasonalThemes';
import {useEffect, useState} from 'react';

const tones = {
  verao:'#00456a', ferias:'#00435b', 'volta-a-rotina':'#260855',
  carnaval:'#570c63', 'volta-as-aulas':'#19295c', consumidor:'#23094b',
  pascoa:'#471960', maes:'#601b43', 'festa-junina':'#652111',
  namorados:'#720d33', inverno:'#471b37', pais:'#231540',
  primavera:'#104339', 'setembro-amarelo':'#4d2b16', criancas:'#252268',
  'outubro-rosa':'#6f1441', 'black-friday':'#140124', natal:'#25022f',
  'ano-novo':'#200644', 'aniversario-loja':'#421065',
};

// Keep the decorated edges at the same scale and join them behind the opaque product area.
export function drawCampaignFrame(ctx, image, width, height, key) {
  const w = image.naturalWidth || image.width;
  const h = image.naturalHeight || image.height;
  if (key==='natal' || (height>width && seasonalTheme(key)?.portrait)) {
    const scale=Math.max(width/w,height/h);
    ctx.drawImage(image,(width-w*scale)/2,(height-h*scale)/2,w*scale,h*scale);
    return;
  }
  const vertical = height > width;
  const length = Math.max(width,height), depth = Math.min(width,height);
  const scale=Math.max(length/w,depth/h);
  const half=length/(2*scale), cropHeight=depth/scale;
  ctx.save();
  if (vertical) { ctx.translate(width,0); ctx.rotate(Math.PI/2); }
  for(const side of [0,1]){
    ctx.drawImage(image,side*(w-half),(h-cropHeight)/2,half,cropHeight,side*length/2,0,length/2,depth);
  }
  ctx.restore();
  ctx.save();
  ctx.translate(width/2,height/2);
  ctx.scale(width,height);
  const shade=ctx.createRadialGradient(0,0,0,0,0,.68);
  const tone = tones[key] || '#21083a';
  // Only the outer transition blends with the artwork. Keep labels on solid ink.
  shade.addColorStop(0,tone);
  shade.addColorStop(.68,tone);
  shade.addColorStop(.78,tone+'f5');
  shade.addColorStop(.98,tone+'00');
  ctx.fillStyle=shade;
  ctx.fillRect(-.5,-.5,1,1);
  ctx.restore();
}

export function useCampaignFrame(src, portrait, key) {
  const [frame,setFrame]=useState(null);
  const theme=seasonalTheme(key);
  const direct=key==='natal' || Boolean(portrait ? theme?.portrait : theme?.landscape);
  useEffect(()=>{
    if (!src || direct) return undefined;
    const image=new Image();
    image.onload=()=>{
      const canvas=document.createElement('canvas');
      canvas.width=portrait?810:1600;
      canvas.height=portrait?1620:1050;
      drawCampaignFrame(canvas.getContext('2d'),image,canvas.width,canvas.height,key);
      setFrame({src,portrait,key,url:canvas.toDataURL('image/webp',.92)});
    };
    image.src=src;
    return ()=>{image.onload=null;};
  },[src,portrait,key,direct]);
  if (direct) return src;
  return frame?.key===key && frame?.src===src && frame?.portrait===portrait ? frame?.url : undefined;
}

