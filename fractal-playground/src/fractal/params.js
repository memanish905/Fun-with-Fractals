const defaultParams = {
  type: "mandelbrot",
  centerX: -0.6,
  centerY: 0,
  zoom: 1.2,
  iterations: 300,
  hue: 200,
  palette: "nebula",
  cRe: -0.4,
  cIm: 0.6
};

const curatedJulia = [
  { cRe: -0.8, cIm: 0.156 },
  { cRe: -0.70176, cIm: -0.3842 },
  { cRe: -0.4, cIm: 0.6 },
  { cRe: 0.285, cIm: 0.01 },
  { cRe: -0.835, cIm: -0.2321 },
  { cRe: 0.355, cIm: 0.355 },
  { cRe: -0.7269, cIm: 0.1889 }
];

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

const encodeParams = (params) => {
  const sp = new URLSearchParams();
  sp.set("type", params.type);
  sp.set("cx", params.centerX.toFixed(6));
  sp.set("cy", params.centerY.toFixed(6));
  sp.set("zoom", params.zoom.toFixed(4));
  sp.set("iter", Math.round(params.iterations));
  sp.set("hue", Math.round(params.hue));
  sp.set("pal", params.palette);
  sp.set("cre", params.cRe.toFixed(4));
  sp.set("cim", params.cIm.toFixed(4));
  return sp.toString();
};

const decodeParams = (search) => {
  const sp = new URLSearchParams(search);
  const type = sp.get("type") || defaultParams.type;
  const centerX = parseFloat(sp.get("cx"));
  const centerY = parseFloat(sp.get("cy"));
  const zoom = parseFloat(sp.get("zoom"));
  const iterations = parseInt(sp.get("iter"), 10);
  const hue = parseInt(sp.get("hue"), 10);
  const palette = sp.get("pal") || defaultParams.palette;
  const cRe = parseFloat(sp.get("cre"));
  const cIm = parseFloat(sp.get("cim"));

  return {
    type: type === "julia" ? "julia" : "mandelbrot",
    centerX: Number.isFinite(centerX) ? centerX : defaultParams.centerX,
    centerY: Number.isFinite(centerY) ? centerY : defaultParams.centerY,
    zoom: Number.isFinite(zoom) ? clamp(zoom, 0.5, 2000) : defaultParams.zoom,
    iterations: Number.isFinite(iterations)
      ? clamp(iterations, 50, 2000)
      : defaultParams.iterations,
    hue: Number.isFinite(hue) ? clamp(hue, 0, 360) : defaultParams.hue,
    palette,
    cRe: Number.isFinite(cRe) ? clamp(cRe, -1.5, 1.5) : defaultParams.cRe,
    cIm: Number.isFinite(cIm) ? clamp(cIm, -1.5, 1.5) : defaultParams.cIm
  };
};

const randomizeParams = (current) => {
  const pick = curatedJulia[Math.floor(Math.random() * curatedJulia.length)];
  const zoom = clamp(current.zoom * (0.7 + Math.random() * 1.2), 0.5, 12);
  return {
    ...current,
    type: "julia",
    cRe: pick.cRe,
    cIm: pick.cIm,
    zoom,
    iterations: clamp(150 + Math.floor(Math.random() * 650), 50, 2000),
    hue: Math.floor(Math.random() * 361),
    palette: ["nebula", "tropical", "mono", "ember"][
      Math.floor(Math.random() * 4)
    ]
  };
};

export { defaultParams, encodeParams, decodeParams, randomizeParams };
