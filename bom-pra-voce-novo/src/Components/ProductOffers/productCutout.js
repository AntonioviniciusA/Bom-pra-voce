export function assertProductCutout(image, name) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 32;
  const ctx = canvas.getContext('2d', {willReadFrequently:true});
  if (!ctx) throw new Error('Este navegador não permite verificar a transparência da foto.');
  ctx.drawImage(image, 0, 0, 32, 32);
  const {data} = ctx.getImageData(0, 0, 32, 32);
  const corners = [0, 31, 31 * 32, 32 * 32 - 1];
  if (corners.some(pixel => data[pixel * 4 + 3] > 24)) {
    throw new Error(`A foto de ${name || 'um produto'} tem fundo. Remova o fundo e aprove a imagem no painel antes de baixar a arte.`);
  }
}
