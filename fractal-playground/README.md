# Fractal Playground

Fractal Playground is a client-side Mandelbrot and Julia set explorer. It renders fractals in a Web Worker with progressive tiles so the UI remains responsive while you zoom, pan, and share parameterized links.

## Local development

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
npm run preview
```

## Deploy to Vercel

1. Import the project in Vercel.
2. Set the build command to `npm run build`.
3. Set the output directory to `dist`.
4. Deploy.

## Notes

Rendering runs entirely in a Web Worker using Canvas 2D, with progressive tiles and cancellation support.
