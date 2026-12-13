import {useEffect, useState} from 'react';
import {productCutout} from './productCutout';

// Keep a normal image as the accessible fallback (including when CORS blocks
// processing). The temporary cutout is local to the viewer, never uploaded.
export default function ProductPhoto({product, cutout = false, sizes, loading = 'lazy', onError}) {
  const source = product.imageSmall || product.image;
  const [result, setResult] = useState(null);
  useEffect(() => {
    if (!cutout || !source || typeof createImageBitmap !== 'function') return undefined;
    let cancelled = false;
    let localUrl;
    const controller = new AbortController();
    (async () => {
      try {
        const response = await fetch(source, {signal: controller.signal});
        if (!response.ok) return;
        const bitmap = await createImageBitmap(await response.blob());
        let canvas;
        try { if (!cancelled) canvas = productCutout(bitmap); }
        finally { bitmap.close(); }
        if (!canvas || cancelled) return;
        const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
        if (!blob || cancelled) return;
        localUrl = URL.createObjectURL(blob);
        setResult({source, url: localUrl});
      } catch {
        // Original public photo is still displayed.
      }
    })();
    return () => {
      cancelled = true;
      controller.abort();
      if (localUrl) URL.revokeObjectURL(localUrl);
    };
  }, [cutout, source]);
  const processed = cutout && result?.source === source ? result.url : null;
  return <img src={processed || source} srcSet={!processed && product.imageSmall ? `${product.imageSmall} 480w, ${product.image} 1200w` : undefined}
    sizes={sizes} alt={product.name} loading={loading} decoding="async" onError={onError}/>;
}
