import {useEffect, useRef, useState} from 'react';
import {createCampaignFlyerPdf} from '../../bom-pra-voce-novo/src/Components/ProductOffers/flyerPdf';

export default function FlyerPreview({campaign}) {
  const [preview,setPreview]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState('');
  const currentUrl=useRef(null);
  useEffect(()=>()=>{if(currentUrl.current)URL.revokeObjectURL(currentUrl.current);},[]);
  async function generate() {
    setBusy(true);setError('');
    try {
      const file=await createCampaignFlyerPdf(campaign,campaign.items);
      const url=URL.createObjectURL(file);
      if(currentUrl.current)URL.revokeObjectURL(currentUrl.current);
      currentUrl.current=url;setPreview({url,name:file.name});
    } catch(cause){setError(cause?.message||'Não foi possível gerar a prévia do panfleto.');}
    finally{setBusy(false);}
  }
  return <section className="flyer-preview" aria-labelledby="flyer-preview-title">
    <h2 id="flyer-preview-title">Prévia do panfleto A4</h2>
    <p>Gerada com o tema e os produtos deste rascunho, pelo mesmo gerador usado no site.</p>
    <button type="button" className="offer-secondary" onClick={generate} disabled={busy||!campaign.items.length}>{busy?'Gerando PDF…':'Gerar prévia do PDF'}</button>
    {error&&<p role="alert">{error}</p>}
    {preview&&<><iframe title="Prévia do panfleto A4" src={preview.url} style={{display:'block',width:'100%',height:620,marginTop:12,border:'1px solid #d8cbea'}}/><a href={preview.url} download={preview.name}>Baixar esta prévia</a></>}
  </section>;
}
