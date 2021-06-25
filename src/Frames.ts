import { Animation } from './Animation';
import { BaseLayer } from './BaseLayer';
import { Konva } from './Global';

let layerQueue: Map<Number, BaseLayer> = new Map();
let frameEnqueued = 0;
let callbacksQueue: Array<Function> = [];

function frameLoop() {
  frameEnqueued -= 1;
  if (frameEnqueued > 0) {
    requestAnimationFrame(frameLoop);
    return;
  }

  let again = false;
  // copy and prevent additions during the loop
  const callbacks = callbacksQueue;
  callbacksQueue = [];
  const layers = layerQueue;
  layerQueue = new Map();
  // run animations
  if (Animation.animations.length) {
    Animation._runFrames().forEach((layer, layerId) => {
      layers.set(layerId, layer)
    });
    again = true;
  }
  // draw layers
  layers.forEach(layer => {
    layer.draw();
  })
  // handle callbacks
  callbacks.forEach(cb => {
    cb();
  });
  if (again) {
    enqueueFrame();
  }
}

export function enqueueFrame() {
  if (frameEnqueued) {
    return;
  }
  frameEnqueued = Konva.frameRatio;
  requestAnimationFrame(frameLoop);
}

export function requestLayerDraw(layer: BaseLayer) {
  const id = layer._id;
  if (id != null && !layerQueue.has(id)) {
    layerQueue.set(id, layer);
    if (layerQueue.size === 1) {
      enqueueFrame();
    }
  }
}

export function requestAnimFrame(callback: Function) {
  callbacksQueue.push(callback);
  enqueueFrame()
}
