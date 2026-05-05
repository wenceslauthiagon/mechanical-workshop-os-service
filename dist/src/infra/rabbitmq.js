"use strict";
// RabbitMQ Event Bus - Mock local (substitua pela real em prod)
// Em produção, importar amqplib e conectar de verdade
Object.defineProperty(exports, "__esModule", { value: true });
exports.connectRabbitMQ = connectRabbitMQ;
exports.publishEvent = publishEvent;
exports.subscribeEvent = subscribeEvent;
exports.resetSubscribers = resetSubscribers;
const handlers = new Map();
async function connectRabbitMQ() {
    // no-op for local mock
}
async function publishEvent(topic, payload) {
    const topicHandlers = handlers.get(topic) || [];
    for (const handler of topicHandlers) {
        try {
            await Promise.resolve(handler(payload));
        }
        catch {
            // ignore handler errors in local mock to preserve publisher flow
        }
    }
}
async function subscribeEvent(topic, handler) {
    if (!handlers.has(topic)) {
        handlers.set(topic, []);
    }
    const topicHandlers = handlers.get(topic);
    if (topicHandlers) {
        topicHandlers.push(handler);
    }
}
function resetSubscribers() {
    handlers.clear();
}
