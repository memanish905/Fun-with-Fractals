const clamp01 = (value) => Math.min(1, Math.max(0, value));

const hslToRgb = (h, s, l) => {
  const hue = ((h % 360) + 360) % 360;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = l - c / 2;
  let r = 0;
  let g = 0;
  let b = 0;

  if (hue < 60) {
    r = c;
    g = x;
  } else if (hue < 120) {
    r = x;
    g = c;
  } else if (hue < 180) {
    g = c;
    b = x;
  } else if (hue < 240) {
    g = x;
    b = c;
  } else if (hue < 300) {
    r = x;
    b = c;
  } else {
    r = c;
    b = x;
  }

  return {
    r: Math.round((r + m) * 255),
    g: Math.round((g + m) * 255),
    b: Math.round((b + m) * 255)
  };
};

const rgbToHsl = (r, g, b) => {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const delta = max - min;
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (delta !== 0) {
    s = delta / (1 - Math.abs(2 * l - 1));
    switch (max) {
      case rn:
        h = 60 * (((gn - bn) / delta) % 6);
        break;
      case gn:
        h = 60 * ((bn - rn) / delta + 2);
        break;
      default:
        h = 60 * ((rn - gn) / delta + 4);
    }
  }

  return { h, s, l };
};

const applyHueShift = (rgb, shift) => {
  const { h, s, l } = rgbToHsl(rgb.r, rgb.g, rgb.b);
  return hslToRgb(h + shift, s, l);
};

const palettes = {
  nebula: (t) => {
    const tt = clamp01(t);
    const r = 20 + 235 * Math.pow(tt, 0.5);
    const g = 30 + 180 * Math.pow(tt, 0.8);
    const b = 60 + 195 * Math.pow(tt, 1.2);
    return { r: Math.round(r), g: Math.round(g), b: Math.round(b) };
  },
  tropical: (t) => {
    const tt = clamp01(t);
    return hslToRgb(180 + 140 * tt, 0.8, 0.45 + 0.2 * Math.sin(tt * Math.PI));
  },
  mono: (t) => {
    const tt = clamp01(t);
    const value = Math.round(255 * Math.pow(tt, 0.7));
    return { r: value, g: value, b: value };
  },
  ember: (t) => {
    const tt = clamp01(t);
    return hslToRgb(20 + 40 * tt, 0.85, 0.25 + 0.4 * tt);
  }
};

const getColor = (t, paletteName, hueShift) => {
  const palette = palettes[paletteName] || palettes.nebula;
  const base = palette(t);
  return applyHueShift(base, hueShift);
};

export { palettes, getColor };
