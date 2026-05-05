"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.OrderService = void 0;
const node_crypto_1 = require("node:crypto");
const rabbitmq_1 = require("../infra/rabbitmq");
const ALLOWED_TRANSITIONS = {
    OPENED: ['BUDGET_PENDING', 'BUDGET_APPROVED', 'PAYMENT_CONFIRMED', 'CANCELLED'],
    BUDGET_PENDING: ['BUDGET_APPROVED', 'CANCELLED'],
    BUDGET_APPROVED: ['PAYMENT_CONFIRMED', 'CANCELLED'],
    PAYMENT_CONFIRMED: ['IN_EXECUTION', 'COMPLETED', 'CANCELLED'],
    IN_EXECUTION: ['COMPLETED', 'CANCELLED'],
    COMPLETED: [],
    CANCELLED: [],
};
class OrderService {
    repo;
    constructor(repo) {
        this.repo = repo;
    }
    async open(customerId, vehicleId, description) {
        const id = (0, node_crypto_1.randomUUID)();
        const order = {
            id,
            customerId,
            vehicleId,
            description,
            status: 'OPENED',
            history: [{ status: 'OPENED', at: new Date().toISOString() }],
        };
        await this.repo.create(order);
        // Emitir comando para billing gerar orçamento
        (0, rabbitmq_1.publishEvent)('command.billing.generate', { orderId: id, customerId, vehicleId }).catch(() => undefined);
        return order;
    }
    async mark(orderId, status, reason) {
        const order = await this.repo.findById(orderId);
        if (!order)
            throw new Error('ORDER_NOT_FOUND');
        if (order.status === status) {
            return order;
        }
        if (!ALLOWED_TRANSITIONS[order.status].includes(status)) {
            throw new Error('ORDER_INVALID_STATUS_TRANSITION');
        }
        order.status = status;
        order.history.push({ status, at: new Date().toISOString(), reason });
        await this.repo.save(order);
        // Emitir evento de mudança de status
        (0, rabbitmq_1.publishEvent)(`event.order.${status.toLowerCase()}`, { orderId, status, reason }).catch(() => undefined);
        return order;
    }
    async get(orderId) {
        const order = await this.repo.findById(orderId);
        if (!order)
            throw new Error('ORDER_NOT_FOUND');
        return order;
    }
}
exports.OrderService = OrderService;
