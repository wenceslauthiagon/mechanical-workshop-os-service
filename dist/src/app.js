"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.createApp = createApp;
const express_1 = __importDefault(require("express"));
const rabbitmq_1 = require("./infra/rabbitmq");
const order_repository_1 = require("./infra/order.repository");
const order_service_1 = require("./application/order.service");
const order_prisma_repository_1 = require("./infra/order.prisma.repository");
const prisma_client_1 = require("./infra/prisma.client");
const validators_1 = require("./infra/validators");
const error_handler_1 = require("./infra/error-handler");
async function createApp() {
    const app = (0, express_1.default)();
    app.use(express_1.default.json());
    // Conectar event bus
    await (0, rabbitmq_1.connectRabbitMQ)();
    let repo = new order_repository_1.OrderRepository();
    const usePrismaRepo = process.env.OS_USE_PRISMA_REPO === 'true';
    if (usePrismaRepo && process.env.DATABASE_URL) {
        await (0, prisma_client_1.connectDatabase)();
        repo = new order_prisma_repository_1.OrderPrismaRepository(prisma_client_1.prisma);
    }
    const service = new order_service_1.OrderService(repo);
    const transitionIfNeeded = async (orderId, status, reason) => {
        try {
            const current = await service.get(orderId);
            if (current.status === status) {
                return false;
            }
            await service.mark(orderId, status, reason);
            return true;
        }
        catch {
            return false;
        }
    };
    // Subscrever eventos dos outros serviços
    await (0, rabbitmq_1.subscribeEvent)('event.billing.payment_confirmed', async ({ orderId }) => {
        const changed = await transitionIfNeeded(orderId, 'PAYMENT_CONFIRMED');
        if (changed) {
            (0, rabbitmq_1.publishEvent)('command.execution.start', { orderId });
        }
    });
    await (0, rabbitmq_1.subscribeEvent)('event.billing.payment_failed', async ({ orderId, reason }) => {
        await transitionIfNeeded(orderId, 'CANCELLED', reason);
    });
    await (0, rabbitmq_1.subscribeEvent)('event.execution.completed', async ({ orderId }) => {
        await transitionIfNeeded(orderId, 'COMPLETED');
    });
    await (0, rabbitmq_1.subscribeEvent)('event.execution.failed', async ({ orderId, reason }) => {
        const changed = await transitionIfNeeded(orderId, 'CANCELLED', reason);
        if (changed) {
            (0, rabbitmq_1.publishEvent)('command.billing.refund', { orderId, reason: 'execution_failed' });
        }
    });
    // Endpoints
    app.post('/orders', async (req, res) => {
        const error = (0, validators_1.validateOrderCreation)(req.body.customerId, req.body.vehicleId, req.body.description);
        if (error) {
            return res.status(400).json({ message: error });
        }
        const { customerId, vehicleId, description } = req.body;
        const order = await service.open(customerId, vehicleId, description);
        return res.status(201).json(order);
    });
    app.get('/orders/:id', async (req, res) => {
        const error = (0, validators_1.validateOrderId)(req.params.id);
        if (error) {
            return res.status(400).json({ message: error });
        }
        try {
            return res.json(await service.get(req.params.id));
        }
        catch {
            return res.status(404).json({ message: 'Order not found' });
        }
    });
    app.patch('/orders/:id/status', async (req, res) => {
        const error = (0, validators_1.validateOrderId)(req.params.id) || (0, validators_1.validateStatusUpdate)(req.body.status);
        if (error) {
            return res.status(400).json({ message: error });
        }
        try {
            const updated = await service.mark(req.params.id, req.body.status, req.body.reason);
            return res.json(updated);
        }
        catch (error) {
            if (error instanceof Error && error.message === 'ORDER_INVALID_STATUS_TRANSITION') {
                return res.status(409).json({ message: 'Invalid status transition' });
            }
            return res.status(404).json({ message: 'Order not found' });
        }
    });
    app.get('/orders/:id/history', async (req, res) => {
        const error = (0, validators_1.validateOrderId)(req.params.id);
        if (error) {
            return res.status(400).json({ message: error });
        }
        try {
            const order = await service.get(req.params.id);
            return res.json({ orderId: order.id, history: order.history });
        }
        catch {
            return res.status(404).json({ message: 'Order not found' });
        }
    });
    app.get('/health', (req, res) => {
        res.json({ status: 'ok' });
    });
    app.use(error_handler_1.errorHandler);
    return { app, service, repo };
}
