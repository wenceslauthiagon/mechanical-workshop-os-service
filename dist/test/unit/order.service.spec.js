"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const node_crypto_1 = require("node:crypto");
const order_repository_1 = require("../../src/infra/order.repository");
const order_service_1 = require("../../src/application/order.service");
const rabbitmq = __importStar(require("../../src/infra/rabbitmq"));
describe('OrderService', () => {
    const randomText = () => `desc-${Math.random().toString(36).slice(2, 10)}`;
    let repo;
    let service;
    let publishSpy;
    beforeEach(() => {
        repo = new order_repository_1.OrderRepository();
        service = new order_service_1.OrderService(repo);
        publishSpy = jest.spyOn(rabbitmq, 'publishEvent').mockResolvedValue(undefined);
    });
    afterEach(() => {
        jest.restoreAllMocks();
    });
    it('TC0001 - Should be defined', () => {
        expect(service).toBeDefined();
    });
    describe('open', () => {
        it('TC0001 - Should open order with status OPENED and emit billing command', async () => {
            const customerId = (0, node_crypto_1.randomUUID)();
            const vehicleId = (0, node_crypto_1.randomUUID)();
            const description = randomText();
            const order = await service.open(customerId, vehicleId, description);
            expect(order.id).toBeDefined();
            expect(order.customerId).toBe(customerId);
            expect(order.vehicleId).toBe(vehicleId);
            expect(order.description).toBe(description);
            expect(order.status).toBe('OPENED');
            expect(order.history).toHaveLength(1);
            expect(order.history[0].status).toBe('OPENED');
            expect(publishSpy).toHaveBeenCalledWith('command.billing.generate', expect.objectContaining({ orderId: order.id, customerId, vehicleId }));
        });
        it('TC0002 - Should generate unique id for each order', async () => {
            const o1 = await service.open((0, node_crypto_1.randomUUID)(), (0, node_crypto_1.randomUUID)(), randomText());
            const o2 = await service.open((0, node_crypto_1.randomUUID)(), (0, node_crypto_1.randomUUID)(), randomText());
            expect(o1.id).not.toBe(o2.id);
        });
    });
    describe('mark', () => {
        it('TC0001 - Should update status and append to history', async () => {
            const order = await service.open((0, node_crypto_1.randomUUID)(), (0, node_crypto_1.randomUUID)(), randomText());
            const updated = await service.mark(order.id, 'PAYMENT_CONFIRMED');
            expect(updated.status).toBe('PAYMENT_CONFIRMED');
            expect(updated.history).toHaveLength(2);
            expect(updated.history[1].status).toBe('PAYMENT_CONFIRMED');
        });
        it('TC0002 - Should store reason in history when provided', async () => {
            const order = await service.open((0, node_crypto_1.randomUUID)(), (0, node_crypto_1.randomUUID)(), randomText());
            const reason = randomText();
            const updated = await service.mark(order.id, 'CANCELLED', reason);
            expect(updated.history[1].reason).toBe(reason);
        });
        it('TC0003 - Should throw error if order not found', async () => {
            await expect(service.mark((0, node_crypto_1.randomUUID)(), 'COMPLETED')).rejects.toThrow('ORDER_NOT_FOUND');
        });
        it('TC0004 - Should be idempotent when receiving the same status', async () => {
            const order = await service.open((0, node_crypto_1.randomUUID)(), (0, node_crypto_1.randomUUID)(), randomText());
            const same = await service.mark(order.id, 'OPENED');
            expect(same.status).toBe('OPENED');
            expect(same.history).toHaveLength(1);
        });
        it('TC0005 - Should reject invalid terminal transition', async () => {
            const order = await service.open((0, node_crypto_1.randomUUID)(), (0, node_crypto_1.randomUUID)(), randomText());
            await service.mark(order.id, 'PAYMENT_CONFIRMED');
            await service.mark(order.id, 'COMPLETED');
            await expect(service.mark(order.id, 'PAYMENT_CONFIRMED')).rejects.toThrow('ORDER_INVALID_STATUS_TRANSITION');
        });
    });
    describe('get', () => {
        it('TC0001 - Should return order by id', async () => {
            const order = await service.open((0, node_crypto_1.randomUUID)(), (0, node_crypto_1.randomUUID)(), randomText());
            const found = await service.get(order.id);
            expect(found).toEqual(order);
        });
        it('TC0002 - Should throw error if order not found', async () => {
            await expect(service.get((0, node_crypto_1.randomUUID)())).rejects.toThrow('ORDER_NOT_FOUND');
        });
    });
});
