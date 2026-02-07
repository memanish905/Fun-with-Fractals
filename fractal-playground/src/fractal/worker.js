import { getColor } from "./palettes.js";

let currentRenderId = 0;
let cancelled = new Set();

const escapeTime = (x0, y0, cRe, cIm, maxIter, type) => {
  let x = type === "mandelbrot" ? 0 : x0;
  let y = type === "mandelbrot" ? 0 : y0;
  const cx = type === "mandelbrot" ? x0 : cRe;
  const cy = type === "mandelbrot" ? y0 : cIm;
  let iter = 0;

  while (x * x + y * y <= 4 && iter < maxIter) {
    const xTemp = x * x - y * y + cx;
    y = 2 * x * y + cy;
    x = xTemp;
    iter += 1;
  }

  if (iter === maxIter) {
    return { iter, smooth: iter };
  }

  const logZn = Math.log(x * x + y * y) / 2;
  const nu = Math.log(logZn / Math.log(2)) / Math.log(2);
  const smooth = iter + 1 - nu;
  return { iter, smooth };
};

const renderTile = (params, width, height, tile, tileSize) => {
  const { centerX, centerY, zoom, iterations, hue, palette, type, cRe, cIm } =
    params;
  const minDim = Math.min(width, height);
  const baseScale = 3.5 / minDim;
  const scale = baseScale / zoom;

  const startX = tile.x;
  const startY = tile.y;
  const tileWidth = Math.min(tileSize, width - startX);
  const tileHeight = Math.min(tileSize, height - startY);
  const data = new Uint8ClampedArray(tileWidth * tileHeight * 4);

  for (let j = 0; j < tileHeight; j += 1) {
    for (let i = 0; i < tileWidth; i += 1) {
      const px = startX + i;
      const py = startY + j;
      const x0 = centerX + (px - width / 2) * scale;
      const y0 = centerY + (py - height / 2) * scale;
      const { iter, smooth } = escapeTime(
        x0,
        y0,
        cRe,
        cIm,
        iterations,
        type
      );
      const idx = (j * tileWidth + i) * 4;
      if (iter >= iterations) {
        data[idx] = 0;
        data[idx + 1] = 0;
        data[idx + 2] = 0;
        data[idx + 3] = 255;
      } else {
        const t = smooth / iterations;
        const color = getColor(t, palette, hue);
        data[idx] = color.r;
        data[idx + 1] = color.g;
        data[idx + 2] = color.b;
        data[idx + 3] = 255;
      }
    }
  }

  return { data, tileWidth, tileHeight };
};

self.onmessage = (event) => {
  const message = event.data;
  if (message.type === "cancel") {
    cancelled.add(message.renderId);
    return;
  }

  if (message.type !== "start") {
    return;
  }

  const { renderId, params, width, height, tileSize } = message;
  currentRenderId = renderId;
  cancelled.delete(renderId);

  const tiles = [];
  for (let y = 0; y < height; y += tileSize) {
    for (let x = 0; x < width; x += tileSize) {
      tiles.push({ x, y });
    }
  }

  const totalTiles = tiles.length;
  let completed = 0;

  for (const tile of tiles) {
    if (cancelled.has(renderId) || renderId !== currentRenderId) {
      self.postMessage({ type: "cancelled", renderId });
      return;
    }

    const { data, tileWidth, tileHeight } = renderTile(
      params,
      width,
      height,
      tile,
      tileSize
    );
    self.postMessage(
      {
        type: "tile",
        renderId,
        x: tile.x,
        y: tile.y,
        width: tileWidth,
        height: tileHeight,
        buffer: data.buffer
      },
      [data.buffer]
    );

    completed += 1;
    if (completed % 5 === 0 || completed === totalTiles) {
      self.postMessage({
        type: "progress",
        renderId,
        completed,
        total: totalTiles
      });
    }
  }

  self.postMessage({ type: "done", renderId });
};
