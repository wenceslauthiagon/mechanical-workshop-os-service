"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const supertest_1 = __importDefault(require("supertest"));
const app_1 = require("../../src/app");
const rabbitmq_1 = require("../../src/infra/rabbitmq");
const handlers = new Map();
jest.mock('../../src/infra/rabbitmq', () => ({
    connectRabbitMQ: jest.fn(),
    publishEvent: jest.fn(),
    subscribeEvent: jest.fn(async (topic, handler) => {
        handlers.set(topic, handler);
    }),
}));
describe('App', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        handlers.clear();
        rabbitmq_1.connectRabbitMQ.mockResolvedValue(undefined);
        rabbitmq_1.publishEvent.mockResolvedValue(undefined);
    });
    it('TC0001 - Should subscribe all saga topics on bootstrap', async () => {
        await (0, app_1.createApp)();
        expect(rabbitmq_1.subscribeEvent).toHaveBeenCalledWith('event.billing.payment_confirmed', expect.any(Function));
        expect(rabbitmq_1.subscribeEvent).toHaveBeenCalledWith('event.billing.payment_failed', expect.any(Function));
        expect(rabbitmq_1.subscribeEvent).toHaveBeenCalledWith('event.execution.completed', expect.any(Function));
        expect(rabbitmq_1.subscribeEvent).toHaveBeenCalledWith('event.execution.failed', expect.any(Function));
    });
    it('TC0002 - Should handle payment_confirmed and publish execution command', async () => {
        const { service } = await (0, app_1.createApp)();
        const order = await service.open('c1', 'v1', 'desc');
        const handler = handlers.get('event.billing.payment_confirmed');
        await handler?.({ orderId: order.id });
        expect((await service.get(order.id)).status).toBe('PAYMENT_CONFIRMED');
        expect(rabbitmq_1.publishEvent).toHaveBeenCalledWith('command.execution.start', { orderId: order.id });
    });
    it('TC0003 - Should handle payment_failed and cancel order', async () => {
        const { service } = await (0, app_1.createApp)();
        const order = await service.open('c2', 'v2', 'desc2');
        const handler = handlers.get('event.billing.payment_failed');
        await handler?.({ orderId: order.id, reason: 'declined' });
        const current = await service.get(order.id);
        expect(current.status).toBe('CANCELLED');
        expect(current.history.at(-1)?.reason).toBe('declined');
    });
    it('TC0004 - Should handle execution.completed and complete order', async () => {
        const { service } = await (0, app_1.createApp)();
        const order = await service.open('c3', 'v3', 'desc3');
        await service.mark(order.id, 'PAYMENT_CONFIRMED');
        const handler = handlers.get('event.execution.completed');
        await handler?.({ orderId: order.id });
        expect((await service.get(order.id)).status).toBe('COMPLETED');
    });
    it('TC0005 - Should handle execution.failed and publish billing refund command', async () => {
        const { service } = await (0, app_1.createApp)();
        const order = await service.open('c4', 'v4', 'desc4');
        const handler = handlers.get('event.execution.failed');
        await handler?.({ orderId: order.id, reason: 'broken' });
        expect((await service.get(order.id)).status).toBe('CANCELLED');
        expect(rabbitmq_1.publishEvent).toHaveBeenCalledWith('command.billing.refund', { orderId: order.id, reason: 'execution_failed' });
    });
    it('TC0008 - Should not publish duplicate execution command on repeated payment confirmation', async () => {
        const { service } = await (0, app_1.createApp)();
        const order = await service.open('c5', 'v5', 'desc5');
        const handler = handlers.get('event.billing.payment_confirmed');
        await handler?.({ orderId: order.id });
        await handler?.({ orderId: order.id });
        const executionStartCalls = rabbitmq_1.publishEvent.mock.calls.filter(([topic]) => topic === 'command.execution.start');
        expect(executionStartCalls).toHaveLength(1);
    });
    it('TC0009 - Should return 409 on invalid transition via patch endpoint', async () => {
        const { app } = await (0, app_1.createApp)();
        const create = await (0, supertest_1.default)(app)
            .post('/orders')
            .send({ customerId: 'cx', vehicleId: 'vx', description: 'descx' })
            .expect(201);
        await (0, supertest_1.default)(app)
            .patch(`/orders/${create.body.id}/status`)
            .send({ status: 'PAYMENT_CONFIRMED' })
            .expect(200);
        await (0, supertest_1.default)(app)
            .patch(`/orders/${create.body.id}/status`)
            .send({ status: 'COMPLETED' })
            .expect(200);
        const response = await (0, supertest_1.default)(app)
            .patch(`/orders/${create.body.id}/status`)
            .send({ status: 'PAYMENT_CONFIRMED' })
            .expect(409);
        expect(response.body).toEqual({ message: 'Invalid status transition' });
    });
    it('TC0006 - Should return 404 on get order when not found', async () => {
        const { app } = await (0, app_1.createApp)();
        const response = await (0, supertest_1.default)(app).get('/orders/missing').expect(404);
        expect(response.body).toEqual({ message: 'Order not found' });
    });
    it('TC0007 - Should return 404 on patch status when not found', async () => {
        const { app } = await (0, app_1.createApp)();
        const response = await (0, supertest_1.default)(app)
            .patch('/orders/missing/status')
            .send({ status: 'COMPLETED' })
            .expect(404);
        expect(response.body).toEqual({ message: 'Order not found' });
    });
});
