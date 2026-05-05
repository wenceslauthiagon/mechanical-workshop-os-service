"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const rabbitmq_1 = require("../../src/infra/rabbitmq");
describe('RabbitMQ Mock', () => {
    beforeEach(() => {
        (0, rabbitmq_1.resetSubscribers)();
    });
    it('TC0001 - Should connect without throwing', async () => {
        await expect((0, rabbitmq_1.connectRabbitMQ)()).resolves.toBeUndefined();
    });
    it('TC0002 - Should publish payload to subscribed handlers', async () => {
        const handler = jest.fn();
        await (0, rabbitmq_1.subscribeEvent)('topic.ok', handler);
        await (0, rabbitmq_1.publishEvent)('topic.ok', { id: 1 });
        expect(handler).toHaveBeenCalledWith({ id: 1 });
    });
    it('TC0003 - Should swallow handler errors and continue', async () => {
        const fail = jest.fn().mockImplementation(() => {
            throw new Error('boom');
        });
        const ok = jest.fn();
        await (0, rabbitmq_1.subscribeEvent)('topic.err', fail);
        await (0, rabbitmq_1.subscribeEvent)('topic.err', ok);
        await expect((0, rabbitmq_1.publishEvent)('topic.err', { x: true })).resolves.toBeUndefined();
        expect(fail).toHaveBeenCalled();
        expect(ok).toHaveBeenCalled();
    });
    it('TC0004 - Should clear handlers on reset', async () => {
        const handler = jest.fn();
        await (0, rabbitmq_1.subscribeEvent)('topic.reset', handler);
        (0, rabbitmq_1.resetSubscribers)();
        await (0, rabbitmq_1.publishEvent)('topic.reset', { id: 2 });
        expect(handler).not.toHaveBeenCalled();
    });
});
