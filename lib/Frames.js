"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.requestAnimFrame = exports.requestLayerDraw = exports.enqueueFrame = void 0;
var Animation_1 = require("./Animation");
var Global_1 = require("./Global");
var layerQueue = new Map();
var frameEnqueued = 0;
var callbacksQueue = [];
function frameLoop() {
    frameEnqueued -= 1;
    if (frameEnqueued > 0) {
        requestAnimationFrame(frameLoop);
        return;
    }
    var again = false;
    var callbacks = callbacksQueue;
    callbacksQueue = [];
    var layers = layerQueue;
    layerQueue = new Map();
    if (Animation_1.Animation.animations.length) {
        Animation_1.Animation._runFrames().forEach(function (layer, layerId) {
            layers.set(layerId, layer);
        });
        again = true;
    }
    layers.forEach(function (layer) {
        layer.draw();
    });
    callbacks.forEach(function (cb) {
        cb();
    });
    if (again) {
        enqueueFrame();
    }
}
function enqueueFrame() {
    if (frameEnqueued) {
        return;
    }
    frameEnqueued = Global_1.Konva.frameRatio;
    requestAnimationFrame(frameLoop);
}
exports.enqueueFrame = enqueueFrame;
function requestLayerDraw(layer) {
    var id = layer._id;
    if (id != null && !layerQueue.has(id)) {
        layerQueue.set(id, layer);
        if (layerQueue.size === 1) {
            enqueueFrame();
        }
    }
}
exports.requestLayerDraw = requestLayerDraw;
function requestAnimFrame(callback) {
    callbacksQueue.push(callback);
    enqueueFrame();
}
exports.requestAnimFrame = requestAnimFrame;
