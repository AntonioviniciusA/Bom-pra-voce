// Removes only a connected, near-uniform border. The original is retained and
// the result must be reviewed before it can replace a campaign image.
export function removeConnectedBackground(imageData, tolerance = 32) {
  const { width, height, data } = imageData;
  if (!width || !height || data.length !== width * height * 4) throw new Error('Imagem inválida.');
  const result = new Uint8ClampedArray(data);
  const visited = new Uint8Array(width * height);
  const queue = new Int32Array(width * height);
  const corners = [0, width - 1, (height - 1) * width, width * height - 1];
  const reference = [0, 1, 2].map(channel => Math.round(corners.reduce((sum, pixel) => sum + data[pixel * 4 + channel], 0) / 4));
  const threshold = Math.max(0, Math.min(100, Number(tolerance))) * 3;
  let head = 0, tail = 0;
  const add = pixel => {
    if (pixel < 0 || pixel >= visited.length || visited[pixel]) return;
    visited[pixel] = 1;
    const offset = pixel * 4;
    const difference = Math.abs(data[offset] - reference[0]) + Math.abs(data[offset + 1] - reference[1]) + Math.abs(data[offset + 2] - reference[2]);
    if (difference <= threshold) queue[tail++] = pixel;
  };
  for (let x = 0; x < width; x++) { add(x); add((height - 1) * width + x); }
  for (let y = 0; y < height; y++) { add(y * width); add(y * width + width - 1); }
  while (head < tail) {
    const pixel = queue[head++];
    result[pixel * 4 + 3] = 0;
    const x = pixel % width;
    if (x > 0) add(pixel - 1);
    if (x < width - 1) add(pixel + 1);
    if (pixel >= width) add(pixel - width);
    if (pixel < width * (height - 1)) add(pixel + width);
  }
  return { data: result, width, height, removedPixels: head };
}
