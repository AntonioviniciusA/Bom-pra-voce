// Only remove light, neutral pixels connected to the outer border.
// Never overwrite catalogue images or globally erase white pixels from labels.
export function removeWhiteBackground({data, width, height}) {
  if (width < 3 || height < 3) return false;
  const count = width * height;
  const isWhite = index => {
    const i = index * 4;
    const lo = Math.min(data[i], data[i + 1], data[i + 2]);
    const hi = Math.max(data[i], data[i + 1], data[i + 2]);
    return data[i + 3] === 255 && lo >= 240 && hi - lo <= 14;
  };
  const border = [];
  for (let x = 0; x < width; x++) border.push(x, (height - 1) * width + x);
  for (let y = 1; y < height - 1; y++) border.push(y * width, y * width + width - 1);
  // Skip transparent sources, scenery and uncertain/partially cropped photos.
  if (border.some(i => data[i * 4 + 3] < 255)) return false;
  if (border.filter(isWhite).length < border.length * 0.92) return false;
  if (![0, width - 1, count - width, count - 1].every(isWhite)) return false;

  const visited = new Uint8Array(count);
  const queue = new Uint32Array(count);
  let head = 0, tail = 0;
  const enqueue = i => {
    if (!visited[i] && isWhite(i)) {
      visited[i] = 1;
      queue[tail++] = i;
    }
  };
  border.forEach(enqueue);
  while (head < tail) {
    const i = queue[head++];
    const x = i % width;
    if (x > 0) enqueue(i - 1);
    if (x < width - 1) enqueue(i + 1);
    if (i >= width) enqueue(i - width);
    if (i < count - width) enqueue(i + width);
  }
  // Avoid turning an almost entirely white image into a nearly empty one.
  if (tail < count * 0.03 || tail > count * 0.94) return false;
  for (let i = 0; i < tail; i++) data[queue[i] * 4 + 3] = 0;
  return true;
}

// Find the occupied rectangle, retaining a small safety margin around the
// silhouette. This also improves catalogue images already supplied with alpha.
export function transparentBounds({data, width, height}) {
  let left = width, right = -1, top = height, bottom = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] === 0) continue;
      left = Math.min(left, x); right = Math.max(right, x);
      top = Math.min(top, y); bottom = Math.max(bottom, y);
    }
  }
  if (right < 0) return null;
  const pad = Math.max(2, Math.round(Math.max(width,height) * .025));
  left = Math.max(0, left - pad); top = Math.max(0, top - pad);
  right = Math.min(width - 1, right + pad); bottom = Math.min(height - 1, bottom + pad);
  if (right - left + 1 === width && bottom - top + 1 === height) return null;
  return {x:left, y:top, width:right-left+1, height:bottom-top+1};
}

// Return a transparent canvas (or null if the original should be preserved).
// A size limit protects low-end mobile devices from expensive processing.
export function productCutout(image, maxSize = 960) {
  const w = image.naturalWidth || image.width, h = image.naturalHeight || image.height;
  if (!w || !h) return null;
  const scale = Math.min(1, maxSize / Math.max(w, h));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(w * scale));
  canvas.height = Math.max(1, Math.round(h * scale));
  const ctx = canvas.getContext('2d', {willReadFrequently: true});
  if (!ctx) return null;
  try {
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const removed = removeWhiteBackground(pixels);
    const bounds = transparentBounds(pixels);
    if (!removed && !bounds) return null;
    if (removed) ctx.putImageData(pixels, 0, 0);
    if (!bounds) return canvas;
    const crop = document.createElement('canvas');
    crop.width = bounds.width; crop.height = bounds.height;
    const cropContext = crop.getContext('2d');
    if (!cropContext) return canvas;
    cropContext.drawImage(canvas, bounds.x, bounds.y, bounds.width, bounds.height, 0, 0, bounds.width, bounds.height);
    return crop;
  } catch {
    return null;
  }
}
