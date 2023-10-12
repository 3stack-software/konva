"use strict";
var __extends = (this && this.__extends) || (function () {
    var extendStatics = function (d, b) {
        extendStatics = Object.setPrototypeOf ||
            ({ __proto__: [] } instanceof Array && function (d, b) { d.__proto__ = b; }) ||
            function (d, b) { for (var p in b) if (b.hasOwnProperty(p)) d[p] = b[p]; };
        return extendStatics(d, b);
    };
    return function (d, b) {
        extendStatics(d, b);
        function __() { this.constructor = d; }
        d.prototype = b === null ? Object.create(b) : (__.prototype = b.prototype, new __());
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.Stage = exports.stages = void 0;
var Util = require("./Util");
var Factory_1 = require("./Factory");
var Container_1 = require("./Container");
var Global_1 = require("./Global");
var Canvas_1 = require("./Canvas");
var DragAndDrop_1 = require("./DragAndDrop");
var Global_2 = require("./Global");
var PointerEvents = require("./PointerEvents");
var STAGE = 'Stage', STRING = 'string', PX = 'px', POINTEROUT = 'pointerout', POINTERLEAVE = 'pointerleave', POINTEROVER = 'pointerover', POINTERENTER = 'pointerenter', POINTERMOVE = 'pointermove', POINTERDOWN = 'pointerdown', POINTERUP = 'pointerup', POINTERCANCEL = 'pointercancel', LOSTPOINTERCAPTURE = 'lostpointercapture', CONTEXTMENU = 'contextmenu', CLICK = 'click', PRESS = 'press', DBL_CLICK = 'dblclick', WHEEL = 'wheel', CONTENT_POINTEROUT = 'contentPointerout', CONTENT_POINTEROVER = 'contentPointerover', CONTENT_POINTERMOVE = 'contentPointermove', CONTENT_POINTERDOWN = 'contentPointerdown', CONTENT_POINTERUP = 'contentPointerup', CONTENT_POINTERCANCEL = 'contentPointercancel', CONTENT_LOSTPOINTERCAPTURE = 'contentLostpointercapture', CONTENT_CONTEXTMENU = 'contentContextmenu', CONTENT_CLICK = 'contentClick', CONTENT_DBL_CLICK = 'contentDblclick', CONTENT_WHEEL = 'contentWheel', RELATIVE = 'relative', KONVA_CONTENT = 'konvajs-content', SPACE = ' ', UNDERSCORE = '_', CONTAINER = 'container', MAX_LAYERS_NUMBER = 5, EMPTY_STRING = '', EVENTS = [
    POINTERENTER,
    POINTERDOWN,
    POINTERMOVE,
    POINTERUP,
    POINTEROUT,
    POINTEROVER,
    WHEEL,
    CONTEXTMENU,
    POINTERCANCEL,
    LOSTPOINTERCAPTURE
], eventsLength = EVENTS.length;
function addEvent(ctx, eventName) {
    ctx.content.addEventListener(eventName, function (evt) {
        ctx[UNDERSCORE + eventName](evt);
    }, false);
}
var NO_POINTERS_MESSAGE = "Pointer position is missing and not registered by the stage. Looks like it is outside of the stage container. You can set it manually from event: stage.setPointersPositions(event);";
exports.stages = [];
function checkNoClip(attrs) {
    if (attrs === void 0) { attrs = {}; }
    if (attrs.clipFunc || attrs.clipWidth || attrs.clipHeight) {
        Util.warn('Stage does not support clipping. Please use clip for Layers or Groups.');
    }
    return attrs;
}
var Stage = (function (_super) {
    __extends(Stage, _super);
    function Stage(config) {
        var _this = _super.call(this, checkNoClip(config)) || this;
        _this._pointerPositions = new Map();
        _this._changedPointerPositions = new Map();
        _this._buildDOM();
        _this._bindContentEvents();
        exports.stages.push(_this);
        _this.on('widthChange.konva heightChange.konva', _this._resizeDOM);
        _this.on('visibleChange.konva', _this._checkVisibility);
        _this.on('clipWidthChange.konva clipHeightChange.konva clipFuncChange.konva', function () {
            checkNoClip(_this.attrs);
        });
        _this._checkVisibility();
        return _this;
    }
    Stage.prototype._validateAdd = function (child) {
        var isLayer = child.getType() === 'Layer';
        var isFastLayer = child.getType() === 'FastLayer';
        var valid = isLayer || isFastLayer;
        if (!valid) {
            throw new Util.KonvaError('You may only add layers to the stage.');
        }
    };
    Stage.prototype._checkVisibility = function () {
        var style = this.visible() ? '' : 'none';
        this.content.style.display = style;
    };
    Stage.prototype.setContainer = function (container) {
        if (typeof container === STRING) {
            if (container.charAt(0) === '.') {
                var className = container.slice(1);
                container = document.getElementsByClassName(className)[0];
            }
            else {
                var id;
                if (container.charAt(0) !== '#') {
                    id = container;
                }
                else {
                    id = container.slice(1);
                }
                container = document.getElementById(id);
            }
            if (!container) {
                throw 'Can not find container in document with id ' + id;
            }
        }
        this._setAttr(CONTAINER, container);
        if (this.content) {
            if (this.content.parentElement) {
                this.content.parentElement.removeChild(this.content);
            }
            container.appendChild(this.content);
        }
        return this;
    };
    Stage.prototype.shouldDrawHit = function () {
        return true;
    };
    Stage.prototype.clear = function () {
        var layers = this.children, len = layers.length, n;
        for (n = 0; n < len; n++) {
            layers[n].clear();
        }
        return this;
    };
    Stage.prototype.clone = function (obj) {
        if (!obj) {
            obj = {};
        }
        obj.container = document.createElement('div');
        return Container_1.Container.prototype.clone.call(this, obj);
    };
    Stage.prototype.destroy = function () {
        _super.prototype.destroy.call(this);
        var content = this.content;
        if (content && Util._isInDocument(content)) {
            this.container().removeChild(content);
        }
        var index = exports.stages.indexOf(this);
        if (index > -1) {
            exports.stages.splice(index, 1);
        }
        Util.releaseCanvas(this.bufferCanvas._canvas, this.bufferHitCanvas._canvas);
        return this;
    };
    Stage.prototype.getPointerById = function (id) {
        return this._pointerPositions.get(id) || this._changedPointerPositions.get(id);
    };
    Stage.prototype._getPointerById = function (id) {
        return this.getPointerById(id);
    };
    Stage.prototype.getPointersPositions = function () {
        return this._pointerPositions;
    };
    Stage.prototype.getStage = function () {
        return this;
    };
    Stage.prototype.getContent = function () {
        return this.content;
    };
    Stage.prototype._toKonvaCanvas = function (config) {
        config = config || {};
        var x = config.x || 0, y = config.y || 0, canvas = new Canvas_1.SceneCanvas({
            width: config.width || this.width(),
            height: config.height || this.height(),
            pixelRatio: config.pixelRatio || 1
        }), _context = canvas.getContext()._context, layers = this.children;
        if (x || y) {
            _context.translate(-1 * x, -1 * y);
        }
        layers.each(function (layer) {
            if (!layer.isVisible()) {
                return;
            }
            var layerCanvas = layer._toKonvaCanvas(config);
            _context.drawImage(layerCanvas._canvas, x, y, layerCanvas.getWidth() / layerCanvas.getPixelRatio(), layerCanvas.getHeight() / layerCanvas.getPixelRatio());
        });
        return canvas;
    };
    Stage.prototype.getIntersection = function (pos, selector) {
        if (!pos) {
            return null;
        }
        var layers = this.children, len = layers.length, end = len - 1, n, shape;
        for (n = end; n >= 0; n--) {
            shape = layers[n].getIntersection(pos, selector);
            if (shape) {
                return shape;
            }
        }
        return null;
    };
    Stage.prototype._resizeDOM = function () {
        if (this.content) {
            var width = this.width(), height = this.height(), layers = this.getChildren(), len = layers.length, n, layer;
            this.content.style.width = width + PX;
            this.content.style.height = height + PX;
            this.bufferCanvas.setSize(width, height);
            this.bufferHitCanvas.setSize(width, height);
            for (n = 0; n < len; n++) {
                layer = layers[n];
                layer.setSize({ width: width, height: height });
                layer.draw();
            }
        }
    };
    Stage.prototype.add = function (layer) {
        if (arguments.length > 1) {
            for (var i = 0; i < arguments.length; i++) {
                this.add(arguments[i]);
            }
            return this;
        }
        _super.prototype.add.call(this, layer);
        var length = this.children.length;
        if (length > MAX_LAYERS_NUMBER) {
            Util.warn('The stage has ' +
                length +
                ' layers. Recommended maximum number of layers is 3-5. Adding more layers into the stage may drop the performance. Rethink your tree structure, you can use Konva.Group.');
        }
        layer._setCanvasSize(this.width(), this.height());
        layer.draw();
        if (Global_1.Konva.isBrowser) {
            this.content.appendChild(layer.canvas._canvas);
        }
        return this;
    };
    Stage.prototype.getParent = function () {
        return null;
    };
    Stage.prototype.getLayer = function () {
        return null;
    };
    Stage.prototype.hasPointerCapture = function (pointerId) {
        return PointerEvents.hasPointerCapture(pointerId, this);
    };
    Stage.prototype.setPointerCapture = function (pointerId) {
        PointerEvents.setPointerCapture(pointerId, this);
    };
    Stage.prototype.releaseCapture = function (pointerId) {
        PointerEvents.releaseCapture(pointerId, this);
    };
    Stage.prototype.getLayers = function () {
        return this.getChildren();
    };
    Stage.prototype._bindContentEvents = function () {
        if (!Global_1.Konva.isBrowser) {
            return;
        }
        for (var n = 0; n < eventsLength; n++) {
            addEvent(this, EVENTS[n]);
        }
    };
    Stage.prototype._pointerenter = function (evt) {
        this.setPointersPositions(evt);
        this._fire(POINTERENTER, { evt: evt, target: this, currentTarget: this });
    };
    Stage.prototype._pointerover = function (evt) {
        this.setPointersPositions(evt);
        this._fire(CONTENT_POINTEROVER, { evt: evt });
        this._fire(POINTEROVER, { evt: evt, target: this, currentTarget: this });
    };
    Stage.prototype._pointerout = function (evt) {
        this.setPointersPositions(evt);
        var targetShape = this.targetShape;
        var eventsEnabled = !DragAndDrop_1.DD.isDragging || Global_1.Konva.hitOnDragEnabled;
        if (targetShape && eventsEnabled) {
            targetShape._fireAndBubble(POINTEROUT, { evt: evt });
            targetShape._fireAndBubble(POINTERLEAVE, { evt: evt });
            this._fire(POINTERLEAVE, { evt: evt, target: this, currentTarget: this });
            this.targetShape = null;
        }
        else if (eventsEnabled) {
            this._fire(POINTERLEAVE, {
                evt: evt,
                target: this,
                currentTarget: this
            });
            this._fire(POINTEROUT, {
                evt: evt,
                target: this,
                currentTarget: this
            });
        }
        this._pointerPositions.delete(evt.pointerId);
        this._fire(CONTENT_POINTEROUT, { evt: evt });
    };
    Stage.prototype._pointermove = function (evt) {
        this.setPointersPositions(evt);
        var pointerId = evt.pointerId;
        if (Global_1.Konva.listenClickTap != null
            && Global_1.Konva.listenClickTap.pointerId === pointerId
            && Number.isFinite(evt.movementX)
            && Number.isFinite(evt.movementY)) {
            Global_1.Konva.listenClickTap.x += Math.abs(evt.movementX);
            Global_1.Konva.listenClickTap.y += Math.abs(evt.movementY);
        }
        var eventsEnabled = !DragAndDrop_1.DD.isDragging || Global_1.Konva.hitOnDragEnabled;
        if (eventsEnabled) {
            var shape = PointerEvents.getCapturedShape(pointerId)
                || this.getIntersection(this._getPointerById(pointerId));
            if (shape && shape.isListening()) {
                var differentTarget = !this.targetShape || this.targetShape !== shape;
                if (eventsEnabled && differentTarget) {
                    if (this.targetShape) {
                        this.targetShape._fireAndBubble(POINTEROUT, { evt: evt, pointerId: pointerId }, shape);
                        this.targetShape._fireAndBubble(POINTERLEAVE, { evt: evt, pointerId: pointerId }, shape);
                    }
                    shape._fireAndBubble(POINTEROVER, { evt: evt, pointerId: pointerId }, this.targetShape);
                    shape._fireAndBubble(POINTERENTER, { evt: evt, pointerId: pointerId }, this.targetShape);
                    shape._fireAndBubble(POINTERMOVE, { evt: evt, pointerId: pointerId });
                    this.targetShape = shape;
                }
                else {
                    shape._fireAndBubble(POINTERMOVE, { evt: evt, pointerId: pointerId });
                }
            }
            else {
                if (this.targetShape && eventsEnabled) {
                    this.targetShape._fireAndBubble(POINTEROUT, { evt: evt, pointerId: pointerId });
                    this.targetShape._fireAndBubble(POINTERLEAVE, { evt: evt, pointerId: pointerId });
                    this._fire(POINTEROVER, {
                        evt: evt,
                        target: this,
                        currentTarget: this,
                        pointerId: pointerId
                    });
                    this.targetShape = null;
                }
                this._fire(POINTERMOVE, {
                    evt: evt,
                    target: this,
                    currentTarget: this,
                    pointerId: pointerId
                });
            }
            this._fire(CONTENT_POINTERMOVE, { evt: evt });
        }
        if (evt.cancelable) {
            evt.preventDefault();
        }
    };
    Stage.prototype._pointerdown = function (evt) {
        var _this = this;
        this.setPointersPositions(evt);
        var pointerId = evt.pointerId;
        var shape = PointerEvents.getCapturedShape(pointerId)
            || this.getIntersection(this._getPointerById(pointerId));
        DragAndDrop_1.DD.justDragged = false;
        if (evt.isPrimary && (evt.pointerType !== 'mouse' || evt.button === 0)) {
            Global_1.Konva.listenClickTap = { pointerId: pointerId, x: 0, y: 0, at: Date.now() };
        }
        else {
            Global_1.Konva.listenClickTap = null;
        }
        clearTimeout(this.pressTimeout);
        if (evt.isPrimary && evt.pointerType !== 'mouse') {
            this.pressTimeout = setTimeout(function () {
                var firePress = Global_1.Konva.listenClickTap != null &&
                    Math.hypot(Global_1.Konva.listenClickTap.x, Global_1.Konva.listenClickTap.y) <= Global_1.Konva.clickDistance &&
                    !DragAndDrop_1.DD.isDragging;
                if (!firePress) {
                    return;
                }
                Global_1.Konva.listenClickTap = null;
                clearTimeout(_this.dblTimeout);
                var pressShape = _this.clickStartShape;
                if (pressShape != null && pressShape.isListening()) {
                    pressShape._fireAndBubble(PRESS, { evt: evt, pointerId: pointerId });
                }
                else {
                    _this._fire(PRESS, {
                        evt: evt,
                        target: _this,
                        currentTarget: _this,
                        pointerId: pointerId
                    });
                }
            }, Global_1.Konva.pressWindow);
        }
        if (shape && shape.isListening()) {
            this.clickStartShape = shape;
            shape._fireAndBubble(POINTERDOWN, { evt: evt, pointerId: pointerId });
        }
        else {
            this._fire(POINTERDOWN, {
                evt: evt,
                target: this,
                currentTarget: this,
                pointerId: pointerId
            });
        }
        this._fire(CONTENT_POINTERDOWN, { evt: evt });
        if (evt.cancelable) {
            evt.preventDefault();
        }
    };
    Stage.prototype._pointerup = function (evt) {
        this.setPointersPositions(evt);
        var pointerId = evt.pointerId;
        var shape = PointerEvents.getCapturedShape(pointerId)
            || this.getIntersection(this._getPointerById(pointerId)), clickStartShape = this.clickStartShape, clickEndShape = this.clickEndShape, fireDblClick = false;
        var fireClick = Global_1.Konva.listenClickTap != null &&
            Global_1.Konva.listenClickTap.pointerId === pointerId &&
            Math.hypot(Global_1.Konva.listenClickTap.x, Global_1.Konva.listenClickTap.y) <= Global_1.Konva.clickDistance &&
            ((evt.pointerType === 'mouse' && evt.button === 0) ||
                (evt.pointerType !== 'mouse' && Date.now() < Global_1.Konva.listenClickTap.at + Global_1.Konva.clickWindow));
        Global_1.Konva.listenClickTap = null;
        clearTimeout(this.pressTimeout);
        if (fireClick) {
            if (Global_1.Konva.inDblClickWindow) {
                fireDblClick = true;
                clearTimeout(this.dblTimeout);
            }
            else if (!DragAndDrop_1.DD.justDragged) {
                Global_1.Konva.inDblClickWindow = true;
                clearTimeout(this.dblTimeout);
            }
        }
        this.dblTimeout = setTimeout(function () {
            Global_1.Konva.inDblClickWindow = false;
        }, Global_1.Konva.dblClickWindow);
        if (shape && shape.isListening()) {
            this.clickEndShape = shape;
            shape._fireAndBubble(POINTERUP, { evt: evt, pointerId: pointerId });
            if (fireClick &&
                clickStartShape &&
                clickStartShape._id === shape._id) {
                shape._fireAndBubble(CLICK, { evt: evt, pointerId: pointerId });
                if (fireDblClick && clickEndShape && clickEndShape === shape) {
                    shape._fireAndBubble(DBL_CLICK, { evt: evt, pointerId: pointerId });
                }
            }
        }
        else {
            this._fire(POINTERUP, {
                evt: evt,
                target: this,
                currentTarget: this,
                pointerId: pointerId
            });
            if (fireClick) {
                this._fire(CLICK, {
                    evt: evt,
                    target: this,
                    currentTarget: this,
                    pointerId: pointerId
                });
            }
            if (fireDblClick) {
                this._fire(DBL_CLICK, {
                    evt: evt,
                    target: this,
                    currentTarget: this,
                    pointerId: pointerId
                });
            }
        }
        this._fire(CONTENT_POINTERUP, { evt: evt });
        if (fireClick) {
            this._fire(CONTENT_CLICK, { evt: evt });
            if (fireDblClick) {
                this._fire(CONTENT_DBL_CLICK, { evt: evt });
            }
        }
        if (evt.cancelable) {
            evt.preventDefault();
        }
    };
    Stage.prototype._contextmenu = function (evt) {
        this.setPointersPositions(evt);
        var pointerId = evt.pointerId;
        var shape = PointerEvents.getCapturedShape(pointerId)
            || this.getIntersection(this._getPointerById(pointerId));
        if (shape && shape.isListening()) {
            shape._fireAndBubble(CONTEXTMENU, { evt: evt });
        }
        else {
            this._fire(CONTEXTMENU, {
                evt: evt,
                target: this,
                currentTarget: this
            });
        }
        this._fire(CONTENT_CONTEXTMENU, { evt: evt });
    };
    Stage.prototype._wheel = function (evt) {
        this.setPointersPositions(evt);
        var pointerId = evt.pointerId;
        var shape = PointerEvents.getCapturedShape(pointerId)
            || this.getIntersection(this._getPointerById(pointerId));
        if (shape && shape.isListening()) {
            shape._fireAndBubble(WHEEL, { evt: evt });
        }
        else {
            this._fire(WHEEL, {
                evt: evt,
                target: this,
                currentTarget: this
            });
        }
        this._fire(CONTENT_WHEEL, { evt: evt });
    };
    Stage.prototype._pointercancel = function (evt) {
        this.setPointersPositions(evt);
        var pointerId = evt.pointerId;
        var shape = PointerEvents.getCapturedShape(pointerId)
            || this.getIntersection(this._getPointerById(pointerId));
        if (shape) {
            shape._fireAndBubble(POINTERCANCEL, { evt: evt, pointerId: pointerId });
        }
        PointerEvents.releaseCapture(evt.pointerId);
        this._fire(CONTENT_POINTERCANCEL, { evt: evt });
    };
    Stage.prototype._lostpointercapture = function (evt) {
        var pointerId = evt.pointerId;
        var shape = PointerEvents.getCapturedShape(pointerId)
            || this.getIntersection(this._getPointerById(pointerId));
        if (shape) {
            shape._fireAndBubble(LOSTPOINTERCAPTURE, { evt: evt, pointerId: pointerId });
        }
        PointerEvents.releaseCapture(evt.pointerId);
        this._fire(CONTENT_LOSTPOINTERCAPTURE, { evt: evt });
    };
    Stage.prototype.setPointersPositions = function (evt) {
        if (evt.pointerId == null) {
            return;
        }
        var contentPosition = this._getContentPosition();
        var x = (evt.clientX - contentPosition.left) / contentPosition.scaleX;
        var y = (evt.clientY - contentPosition.top) / contentPosition.scaleY;
        if (evt.pointerType !== 'mouse' && (evt.type === 'pointerup' || evt.type === 'pointercancel')) {
            this._pointerPositions.delete(evt.pointerId);
        }
        else {
            if (!this._pointerPositions.has(evt.pointerId)) {
                try {
                    throw new Error();
                }
                catch (err) {
                    console.warn('new pointer', evt.pointerId, evt.pointerType, evt.type, err.stack);
                }
            }
            this._pointerPositions.set(evt.pointerId, {
                x: x, y: y,
                pointerId: evt.pointerId, pointerType: evt.pointerType, isPrimary: evt.isPrimary
            });
        }
        this._changedPointerPositions.clear();
        this._changedPointerPositions.set(evt.pointerId, {
            x: x, y: y,
            pointerId: evt.pointerId, pointerType: evt.pointerType, isPrimary: evt.isPrimary
        });
    };
    Stage.prototype._setPointerPosition = function (evt) {
        Util.warn('Method _setPointerPosition is deprecated. Use "stage.setPointersPositions(event)" instead.');
        this.setPointersPositions(evt);
    };
    Stage.prototype._getContentPosition = function () {
        var rect = this.content.getBoundingClientRect
            ? this.content.getBoundingClientRect()
            : { top: 0, left: 0, width: 1000, height: 1000 };
        return {
            top: rect.top,
            left: rect.left,
            scaleX: rect.width / this.content.clientWidth || 1,
            scaleY: rect.height / this.content.clientHeight || 1,
        };
    };
    Stage.prototype._buildDOM = function () {
        this.bufferCanvas = new Canvas_1.SceneCanvas();
        this.bufferHitCanvas = new Canvas_1.HitCanvas({ pixelRatio: 1 });
        if (!Global_1.Konva.isBrowser) {
            return;
        }
        var container = this.container();
        if (!container) {
            throw 'Stage has no container. A container is required.';
        }
        container.innerHTML = EMPTY_STRING;
        this.content = document.createElement('div');
        this.content.style.position = RELATIVE;
        this.content.style.userSelect = 'none';
        this.content.className = KONVA_CONTENT;
        this.content.setAttribute('role', 'presentation');
        container.appendChild(this.content);
        this._resizeDOM();
    };
    Stage.prototype.cache = function () {
        Util.warn('Cache function is not allowed for stage. You may use cache only for layers, groups and shapes.');
        return this;
    };
    Stage.prototype.clearCache = function () {
        return this;
    };
    Stage.prototype.batchDraw = function () {
        this.children.each(function (layer) {
            layer.batchDraw();
        });
        return this;
    };
    return Stage;
}(Container_1.Container));
exports.Stage = Stage;
Stage.prototype.nodeType = STAGE;
Global_2._registerNode(Stage);
Factory_1.Factory.addGetterSetter(Stage, 'container');
