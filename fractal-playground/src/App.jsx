import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import FractalRenderer from "./fractal/renderer.js";
import {
  defaultParams,
  decodeParams,
  encodeParams,
  randomizeParams
} from "./fractal/params.js";
import { palettes } from "./fractal/palettes.js";

const zoomToSlider = (zoom) => {
  const min = Math.log10(0.5);
  const max = Math.log10(2000);
  const value = (Math.log10(zoom) - min) / (max - min);
  return Math.round(value * 100);
};

const sliderToZoom = (value) => {
  const min = Math.log10(0.5);
  const max = Math.log10(2000);
  const t = value / 100;
  return Math.pow(10, min + t * (max - min));
};

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

const useDebouncedEffect = (effect, deps, delay) => {
  useEffect(() => {
    const timer = setTimeout(() => effect(), delay);
    return () => clearTimeout(timer);
  }, [...deps, delay]);
};

const getCanvasSize = (container) => {
  if (!container) {
    return { width: 0, height: 0 };
  }
  const rect = container.getBoundingClientRect();
  return { width: Math.floor(rect.width), height: Math.floor(rect.height) };
};

const screenToComplex = (params, width, height, x, y) => {
  const minDim = Math.min(width, height);
  const baseScale = 3.5 / minDim;
  const scale = baseScale / params.zoom;
  return {
    re: params.centerX + (x - width / 2) * scale,
    im: params.centerY + (y - height / 2) * scale
  };
};

const formatMs = (ms) => (ms ? `${(ms / 1000).toFixed(2)}s` : "0.00s");

export default function App() {
  const canvasRef = useRef(null);
  const containerRef = useRef(null);
  const rendererRef = useRef(null);
  const [params, setParams] = useState(() =>
    decodeParams(window.location.search)
  );
  const [status, setStatus] = useState({
    status: "Idle",
    progress: 0,
    timeMs: 0
  });
  const [panelOpen, setPanelOpen] = useState(false);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [message, setMessage] = useState("");

  useEffect(() => {
    const renderer = new FractalRenderer(canvasRef.current, setStatus);
    rendererRef.current = renderer;
    const handleResize = () => {
      const next = getCanvasSize(containerRef.current);
      setSize(next);
      renderer.resize(next.width, next.height, window.devicePixelRatio || 1);
    };
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  useEffect(() => {
    const search = encodeParams(params);
    const url = `${window.location.pathname}?${search}`;
    window.history.replaceState(null, "", url);
  }, [params]);

  useDebouncedEffect(
    () => {
      if (!rendererRef.current || size.width === 0 || size.height === 0) {
        return;
      }
      rendererRef.current.startRender(params, 128);
    },
    [params, size],
    120
  );

  const handleParamChange = useCallback((key, value) => {
    setParams((prev) => ({ ...prev, [key]: value }));
  }, []);

  const handleWheel = useCallback(
    (event) => {
      if (event.ctrlKey) {
        return;
      }
      event.preventDefault();
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const pixelRatio = canvas.width / rect.width;
      const x = (event.clientX - rect.left) * pixelRatio;
      const y = (event.clientY - rect.top) * pixelRatio;
      const cursor = screenToComplex(params, canvas.width, canvas.height, x, y);
      const zoomFactor = event.deltaY > 0 ? 0.9 : 1.1;
      const nextZoom = clamp(params.zoom * zoomFactor, 0.5, 2000);
      const minDim = Math.min(canvas.width, canvas.height);
      const baseScale = 3.5 / minDim;
      const nextScale = baseScale / nextZoom;
      const nextCenterX = cursor.re - (x - canvas.width / 2) * nextScale;
      const nextCenterY = cursor.im - (y - canvas.height / 2) * nextScale;
      setParams((prev) => ({
        ...prev,
        zoom: nextZoom,
        centerX: nextCenterX,
        centerY: nextCenterY
      }));
    },
    [params]
  );

  const handleRecenter = useCallback(
    (event) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const pixelRatio = canvas.width / rect.width;
      const x = (event.clientX - rect.left) * pixelRatio;
      const y = (event.clientY - rect.top) * pixelRatio;
      const point = screenToComplex(params, canvas.width, canvas.height, x, y);
      setParams((prev) => ({
        ...prev,
        centerX: point.re,
        centerY: point.im
      }));
    },
    [params]
  );

  const handleTouchRecenter = useCallback(
    (event) => {
      if (event.touches.length !== 1) return;
      const touch = event.touches[0];
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const pixelRatio = canvas.width / rect.width;
      const x = (touch.clientX - rect.left) * pixelRatio;
      const y = (touch.clientY - rect.top) * pixelRatio;
      const point = screenToComplex(params, canvas.width, canvas.height, x, y);
      setParams((prev) => ({
        ...prev,
        centerX: point.re,
        centerY: point.im
      }));
    },
    [params]
  );

  const handleCopyLink = async () => {
    const url = window.location.href;
    try {
      await navigator.clipboard.writeText(url);
      setMessage("Link copied to clipboard!");
    } catch (error) {
      setMessage("Clipboard unavailable. Copy from the address bar.");
    }
    setTimeout(() => setMessage(""), 2000);
  };

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement("a");
    link.download = "fractal.png";
    link.href = canvas.toDataURL("image/png");
    link.click();
  };

  const handleRandomize = () => {
    setParams((prev) => randomizeParams(prev));
  };

  const handleReset = () => {
    setParams(defaultParams);
  };

  const paletteOptions = useMemo(() => Object.keys(palettes), []);
  const zoomSlider = zoomToSlider(params.zoom);

  return (
    <div className="app">
      <div className="canvas-area" ref={containerRef}>
        <canvas
          ref={canvasRef}
          className="fractal-canvas"
          onWheel={handleWheel}
          onClick={handleRecenter}
          onTouchStart={handleTouchRecenter}
        />
        <div className="status-panel">
          <div className="status-row">
            <span className="label">Status</span>
            <span>{status.status}</span>
          </div>
          <div className="status-row">
            <span className="label">Progress</span>
            <span>{Math.round(status.progress * 100)}%</span>
          </div>
          <div className="status-row">
            <span className="label">Render time</span>
            <span>{formatMs(status.timeMs)}</span>
          </div>
        </div>
        <div className="mobile-zoom">
          <button
            className="btn"
            type="button"
            onClick={() =>
              handleParamChange("zoom", clamp(params.zoom * 1.2, 0.5, 2000))
            }
          >
            Zoom +
          </button>
          <button
            className="btn"
            type="button"
            onClick={() =>
              handleParamChange("zoom", clamp(params.zoom / 1.2, 0.5, 2000))
            }
          >
            Zoom -
          </button>
        </div>
      </div>

      <aside className={`control-panel ${panelOpen ? "open" : ""}`}>
        <div className="panel-header">
          <h1>Fractal Playground</h1>
          <p>Explore the Mandelbrot and Julia sets in real time.</p>
        </div>

        <div className="control-group">
          <label htmlFor="type">Fractal type</label>
          <select
            id="type"
            value={params.type}
            onChange={(event) => handleParamChange("type", event.target.value)}
          >
            <option value="mandelbrot">Mandelbrot</option>
            <option value="julia">Julia</option>
          </select>
        </div>

        <div className="control-group">
          <label htmlFor="zoom">Zoom</label>
          <input
            id="zoom"
            type="range"
            min="0"
            max="100"
            value={zoomSlider}
            onChange={(event) =>
              handleParamChange("zoom", sliderToZoom(Number(event.target.value)))
            }
          />
          <div className="value">{params.zoom.toFixed(2)}x</div>
        </div>

        <div className="control-group">
          <label htmlFor="iterations">Iterations</label>
          <input
            id="iterations"
            type="range"
            min="50"
            max="2000"
            value={params.iterations}
            onChange={(event) =>
              handleParamChange("iterations", Number(event.target.value))
            }
          />
          <div className="value">{params.iterations}</div>
        </div>

        <div className="control-group">
          <label htmlFor="hue">Hue shift</label>
          <input
            id="hue"
            type="range"
            min="0"
            max="360"
            value={params.hue}
            onChange={(event) =>
              handleParamChange("hue", Number(event.target.value))
            }
          />
          <div className="value">{params.hue}°</div>
        </div>

        <div className="control-group">
          <label htmlFor="palette">Palette</label>
          <select
            id="palette"
            value={params.palette}
            onChange={(event) =>
              handleParamChange("palette", event.target.value)
            }
          >
            {paletteOptions.map((palette) => (
              <option key={palette} value={palette}>
                {palette}
              </option>
            ))}
          </select>
        </div>

        <div className="control-group">
          <label htmlFor="cRe">Julia c (real)</label>
          <input
            id="cRe"
            type="range"
            min="-1.5"
            max="1.5"
            step="0.001"
            value={params.cRe}
            onChange={(event) =>
              handleParamChange("cRe", Number(event.target.value))
            }
          />
          <div className="value">{params.cRe.toFixed(3)}</div>
        </div>

        <div className="control-group">
          <label htmlFor="cIm">Julia c (imag)</label>
          <input
            id="cIm"
            type="range"
            min="-1.5"
            max="1.5"
            step="0.001"
            value={params.cIm}
            onChange={(event) =>
              handleParamChange("cIm", Number(event.target.value))
            }
          />
          <div className="value">{params.cIm.toFixed(3)}</div>
        </div>

        <div className="button-row">
          <button className="btn" type="button" onClick={handleRandomize}>
            Randomize
          </button>
          <button className="btn" type="button" onClick={handleReset}>
            Reset
          </button>
        </div>

        <div className="button-row">
          <button className="btn" type="button" onClick={handleCopyLink}>
            Copy Link
          </button>
          <button className="btn" type="button" onClick={handleDownload}>
            Download PNG
          </button>
        </div>

        {status.status === "Rendering" && (
          <button
            className="btn danger"
            type="button"
            onClick={() => rendererRef.current?.cancel()}
          >
            Cancel
          </button>
        )}

        {message && <div className="message">{message}</div>}
      </aside>

      <button
        className="controls-toggle"
        type="button"
        onClick={() => setPanelOpen((open) => !open)}
      >
        Controls
      </button>
    </div>
  );
}
