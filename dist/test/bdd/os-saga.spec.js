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
describe('Saga Orchestration - OrderService', () => {
    const randomText = () => `desc-${Math.random().toString(36).slice(2, 10)}`;
    let service;
    beforeEach(() => {
        jest.spyOn(rabbitmq, 'publishEvent').mockResolvedValue(undefined);
        service = new order_service_1.OrderService(new order_repository_1.OrderRepository());
    });
    afterEach(() => {
        jest.restoreAllMocks();
    });
    describe('Fluxo principal - OS aberta até conclusão', () => {
        it('TC0001 - Should complete full lifecycle: OPENED -> PAYMENT_CONFIRMED -> COMPLETED', async () => {
            const order = await service.open((0, node_crypto_1.randomUUID)(), (0, node_crypto_1.randomUUID)(), 'revisão geral');
            expect(order.status).toBe('OPENED');
            await service.mark(order.id, 'PAYMENT_CONFIRMED');
            await service.mark(order.id, 'COMPLETED');
            const final = await service.get(order.id);
            expect(final.status).toBe('COMPLETED');
            expect(final.history.map(h => h.status)).toEqual([
                'OPENED',
                'PAYMENT_CONFIRMED',
                'COMPLETED',
            ]);
        });
    });
    describe('Compensação - falha no pagamento', () => {
        it('TC0001 - Should cancel order when payment fails', async () => {
            const order = await service.open((0, node_crypto_1.randomUUID)(), (0, node_crypto_1.randomUUID)(), 'troca de óleo');
            await service.mark(order.id, 'CANCELLED', 'Pagamento recusado');
            const cancelled = await service.get(order.id);
            expect(cancelled.status).toBe('CANCELLED');
            expect(cancelled.history[1].reason).toBe('Pagamento recusado');
        });
    });
    describe('Compensação - falha na execução', () => {
        it('TC0001 - Should cancel order when execution fails after payment confirmed', async () => {
            const order = await service.open((0, node_crypto_1.randomUUID)(), (0, node_crypto_1.randomUUID)(), randomText());
            await service.mark(order.id, 'PAYMENT_CONFIRMED');
            await service.mark(order.id, 'CANCELLED', 'Peças indisponíveis');
            const cancelled = await service.get(order.id);
            expect(cancelled.status).toBe('CANCELLED');
            expect(cancelled.history).toHaveLength(3);
            expect(cancelled.history[2].reason).toBe('Peças indisponíveis');
        });
    });
});
