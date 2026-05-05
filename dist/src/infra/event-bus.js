"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.EventBus = void 0;
class EventBus {
    handlers = new Map();
    on(topic, handler) {
        const current = this.handlers.get(topic) ?? [];
        current.push(handler);
        this.handlers.set(topic, current);
    }
    emit(topic, payload) {
        const current = this.handlers.get(topic) ?? [];
        current.forEach((h) => h(payload));
    }
}
exports.EventBus = EventBus;
