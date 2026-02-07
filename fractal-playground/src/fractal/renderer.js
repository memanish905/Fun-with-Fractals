export default class FractalRenderer {
  constructor(canvas, onUpdate) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.onUpdate = onUpdate;
    this.worker = null;
    this.renderId = 0;
    this.isRendering = false;
    this.startTime = 0;
  }

  ensureWorker() {
    if (this.worker) return;
    this.worker = new Worker(new URL("./worker.js", import.meta.url), {
      type: "module"
    });
    this.worker.onmessage = (event) => this.handleMessage(event.data);
  }

  handleMessage(message) {
    if (message.renderId !== this.renderId) {
      return;
    }

    if (message.type === "tile") {
      const imageData = new ImageData(
        new Uint8ClampedArray(message.buffer),
        message.width,
        message.height
      );
      this.ctx.putImageData(imageData, message.x, message.y);
      return;
    }

    if (message.type === "progress") {
      const progress = message.completed / message.total;
      this.onUpdate({
        status: "Rendering",
        progress,
        timeMs: performance.now() - this.startTime
      });
      return;
    }

    if (message.type === "cancelled") {
      this.isRendering = false;
      this.onUpdate({ status: "Cancelled", progress: 0, timeMs: 0 });
      return;
    }

    if (message.type === "done") {
      this.isRendering = false;
      this.onUpdate({
        status: "Done",
        progress: 1,
        timeMs: performance.now() - this.startTime
      });
    }
  }

  resize(width, height, dpr) {
    const pixelRatio = Math.min(2, dpr || window.devicePixelRatio || 1);
    this.canvas.width = Math.floor(width * pixelRatio);
    this.canvas.height = Math.floor(height * pixelRatio);
    this.canvas.style.width = `${width}px`;
    this.canvas.style.height = `${height}px`;
    this.ctx.setTransform(1, 0, 0, 1, 0, 0);
  }

  startRender(params, tileSize = 128) {
    this.ensureWorker();
    this.cancel();
    this.renderId += 1;
    this.isRendering = true;
    this.startTime = performance.now();

    const width = this.canvas.width;
    const height = this.canvas.height;
    this.ctx.fillStyle = "#05060a";
    this.ctx.fillRect(0, 0, width, height);

    this.onUpdate({ status: "Rendering", progress: 0, timeMs: 0 });
    this.worker.postMessage({
      type: "start",
      renderId: this.renderId,
      params,
      width,
      height,
      tileSize
    });
  }

  cancel() {
    if (!this.worker || !this.isRendering) {
      return;
    }
    this.worker.postMessage({ type: "cancel", renderId: this.renderId });
    this.isRendering = false;
  }
}
