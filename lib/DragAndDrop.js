"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DD = void 0;
var Global_1 = require("./Global");
exports.DD = {
    get isDragging() {
        var flag = false;
        exports.DD._dragElements.forEach(function (elem) {
            if (elem.dragStatus === 'dragging') {
                flag = true;
            }
        });
        return flag;
    },
    justDragged: false,
    get node() {
        var node;
        exports.DD._dragElements.forEach(function (elem) {
            node = elem.node;
        });
        return node;
    },
    _dragElements: new Map(),
    _drag: function (evt) {
        exports.DD._dragElements.forEach(function (elem, key) {
            var node = elem.node;
            if (elem.pointerId === undefined) {
                elem.pointerId = evt.pointerId;
            }
            if (evt.pointerId !== elem.pointerId) {
                return;
            }
            var stage = node.getStage();
            var contentPosition = stage._getContentPosition();
            var x = (evt.clientX - contentPosition.left) / contentPosition.scaleX;
            var y = (evt.clientY - contentPosition.top) / contentPosition.scaleY;
            if (elem.dragStatus !== 'dragging') {
                var dragDistance = node.dragDistance();
                var distance = Math.max(Math.abs(x - elem.startPointerPos.x), Math.abs(y - elem.startPointerPos.y));
                if (distance < dragDistance) {
                    return;
                }
                node.startDrag({ evt: evt });
                if (!node.isDragging()) {
                    return;
                }
            }
            node._setDragPosition({
                x: x - elem.offset.x,
                y: y - elem.offset.y,
            });
            node.fire('dragmove', {
                type: 'dragmove',
                target: node,
                evt: evt
            }, true);
        });
    },
    _endDragBefore: function (evt) {
        exports.DD._dragElements.forEach(function (elem, key) {
            if (elem.dragStatus === 'ready') {
                return;
            }
            var targetThisNode = evt == null || evt.pointerId === elem.pointerId;
            if (!targetThisNode) {
                return;
            }
            if (elem.dragStatus === 'dragging' || elem.dragStatus === 'stopped') {
                exports.DD.justDragged = true;
                Global_1.Konva.listenClickTap = null;
                elem.dragStatus = 'stopped';
            }
            var drawNode = elem.node.getLayer() ||
                (elem.node instanceof Global_1.Konva['Stage'] && elem.node);
            if (drawNode) {
                drawNode.draw();
            }
        });
    },
    _endDragAfter: function (evt) {
        exports.DD._dragElements.forEach(function (elem, key) {
            var targetThisNode = evt == null || evt.pointerId === elem.pointerId;
            if (!targetThisNode) {
                return;
            }
            if (elem.dragStatus === 'stopped') {
                elem.node.fire('dragend', {
                    type: 'dragend',
                    target: elem.node,
                    evt: evt
                }, true);
            }
            if (elem.dragStatus !== 'dragging') {
                exports.DD._dragElements.delete(key);
            }
        });
    }
};
if (Global_1.Konva.isBrowser) {
    window.addEventListener('pointerup', exports.DD._endDragBefore, true);
    window.addEventListener('pointercancel', exports.DD._endDragBefore, true);
    window.addEventListener('pointermove', exports.DD._drag);
    window.addEventListener('pointerup', exports.DD._endDragAfter, false);
    window.addEventListener('pointercancel', exports.DD._endDragAfter, false);
}
