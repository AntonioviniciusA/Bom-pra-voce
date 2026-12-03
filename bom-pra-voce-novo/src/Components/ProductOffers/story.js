import logoUrl from '../../images/Logo.png';
import priceBrushUrl from '../../images/offer-themes/compartilhados/preco-pincel-v2.webp';
import regularFontUrl from '../../fonts/BarlowCondensed-Bold.ttf';
import heavyFontUrl from '../../fonts/BarlowCondensed-Black.ttf';
import {exportTheme} from './exportTheme';
import {assertProductCutout} from './productCutout';

async function load(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error('Imagem da oferta indisponível.');
  return createImageBitmap(await response.blob());
}

function contain(ctx, image, x, y, width, height) {
  const scale = Math.min(width / image.width, height / image.height);
  const w = image.width * scale, h = image.height * scale;
  ctx.drawImage(image, x + (width - w) / 2, y + (height - h) / 2, w, h);
}

function cover(ctx, image, width, height) {
  const scale = Math.max(width / image.width, height / image.height);
  const w = image.width * scale, h = image.height * scale;
  ctx.drawImage(image, (width - w) / 2, (height - h) / 2, w, h);
}

async function loadOfferFonts() {
  if (typeof FontFace !== 'function' || !document.fonts) return;
  for (const [url, weight] of [[regularFontUrl, '700'], [heavyFontUrl, '900']]) {
    const face = await new FontFace('Offer Condensed', `url(${url})`, {weight}).load();
    if (![...document.fonts].some(item => item.family === face.family && item.weight === face.weight)) document.fonts.add(face);
  }
}

function fitLines(ctx, value, maxWidth, maxLines, initialSize, weight = 700, family = 'Arial') {
  const words = String(value || '').trim().split(/\s+/).filter(Boolean);
  for (let size = initialSize; size >= 22; size -= 2) {
    ctx.font = `${weight} ${size}px ${family}`;
    const lines = [];
    for (const word of words) {
      const last = lines.length - 1, candidate = last >= 0 ? `${lines[last]} ${word}` : word;
      if (last >= 0 && ctx.measureText(candidate).width > maxWidth) lines.push(word);
      else if (last >= 0) lines[last] = candidate;
      else lines.push(word);
    }
    if (lines.length <= maxLines && lines.every(line => ctx.measureText(line).width <= maxWidth)) return {lines, size};
  }
  throw new Error('O texto da oferta não cabe na arte. Revise o nome ou as condições no painel.');
}

function centeredLines(ctx, value, y, maxWidth, maxLines, initialSize, color, weight = 700, family = 'Arial') {
  const {lines, size} = fitLines(ctx, value, maxWidth, maxLines, initialSize, weight, family);
  ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
  lines.forEach((line, index) => ctx.fillText(line, 540, y + index * size * 1.08));
  return lines.length * size * 1.08;
}

const day = value => value?.split('-').reverse().join('/');

export function text(ctx, value, x, y, width, height, size = 48) {
  for (; size >= 16; size -= 2) {
    ctx.font = `700 ${size}px Arial`;
    const lines = [''];
    for (const word of value.split(/\s+/)) {
      const last = lines.length - 1, candidate = lines[last] ? `${lines[last]} ${word}` : word;
      if (ctx.measureText(candidate).width > width && lines[last]) lines.push(word);
      else lines[last] = candidate;
    }
    if (lines.length * size * 1.2 > height || lines.some(line => ctx.measureText(line).width > width)) continue;
    ctx.textBaseline = 'top';
    for (let index = 0; index < lines.length; index += 1) ctx.fillText(lines[index], x, y + index * size * 1.2);
    return;
  }
  throw new Error('Texto muito longo para a imagem. Revise a descrição e as condições.');
}

export async function createProductStory(campaign, item) {
  const canvas = document.createElement('canvas'); canvas.width = 1080; canvas.height = 1920;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Este navegador não permite gerar a imagem.');
  const theme = exportTheme(campaign);
  await loadOfferFonts();
  const [photo, logo, background, decoration, brush] = await Promise.all([
    load(item.product.image), load(logoUrl),
    theme.storyArt || theme.storyBackground ? load(theme.storyArt || theme.storyBackground) : null,
    !theme.storyArt && !theme.storyBackground ? load(theme.mobileArt) : null,
    load(priceBrushUrl),
  ]);
  try {
    if (theme.storyArt && !background) throw new Error('A arte 9:16 do tema não está disponível. Revise o tema no painel.');
    assertProductCutout(photo, item.product.name);
    ctx.fillStyle = theme.accent; ctx.fillRect(0, 0, 1080, 1920);
    if (background) cover(ctx, background, 1080, 1920);
    if (decoration) {
      ctx.save(); ctx.globalAlpha = .9; contain(ctx, decoration, 90, 5, 900, 250); ctx.restore();
    }
    contain(ctx, logo, 135, 105, 810, 170);
    centeredLines(ctx, campaign.title || 'Ofertas', 292, 850, 3, 77, '#fff9e7', 700, 'Georgia');
    ctx.fillStyle = ['black-friday', 'ano-novo'].includes(campaign.theme_key) ? '#fff200' : '#f58214'; ctx.beginPath(); ctx.roundRect(235, 553, 610, 74, 18); ctx.fill();
    const period = campaign.startDate && campaign.endDate ? `De ${day(campaign.startDate)} a ${day(campaign.endDate)}` : 'Consulte a validade';
    centeredLines(ctx, period, 566, 560, 1, 40, '#270044', 900, '"Offer Condensed"');
    ctx.save(); ctx.shadowColor = '#16001eaa'; ctx.shadowBlur = 28; ctx.shadowOffsetY = 16;
    contain(ctx, photo, 185, 650, 710, 600); ctx.restore();
    const nameHeight = centeredLines(ctx, item.product.name, 1260, 850, 3, 57, '#fff', 700);
    const detail = [item.product.variant, item.product.content].filter(Boolean).join(' · ');
    if (detail) {
      if (1260 + nameHeight + 42 > 1495) throw new Error('Nome e embalagem não cabem na arte. Revise o cadastro no painel.');
      centeredLines(ctx, detail, 1260 + nameHeight + 10, 850, 2, 35, '#e9dcec');
    }
    ctx.drawImage(brush, 150, 1500, 780, 170);
    const price = (item.priceCents / 100).toLocaleString('pt-BR', {style:'currency', currency:'BRL'});
    centeredLines(ctx, `${price} /${item.unit || 'un'}`, 1536, 690, 1, 93, '#270044', 900, '"Offer Condensed"');
    const conditions = [...new Set([campaign.conditions, item.conditions].filter(Boolean))].join(' ');
    if (conditions) centeredLines(ctx, conditions, 1710, campaign.theme_key === 'ano-novo' ? 650 : 850, 3, 29, '#fff');
    const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
    if (!blob) throw new Error('Não foi possível gerar a imagem.');
    const code = String(item.product.code || item.product.id || 'produto').replace(/[^a-z0-9_-]/gi, '_');
    return new File([blob], `oferta-${code}.png`, {type:'image/png'});
  } finally {
    [photo, logo, background, decoration, brush].forEach(image => image?.close());
  }
}

export function downloadStory(file) {
  const url = URL.createObjectURL(file), link = document.createElement('a');
  link.href = url; link.download = file.name; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
