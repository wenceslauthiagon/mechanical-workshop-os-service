"use strict";
/**
 * Prisma repository for ServiceOrder.
 * Requires: npx prisma generate (inside phase4/os-service) before first use.
 *
 * The interface below mirrors the os-service Prisma schema so this file compiles
 * without depending on the root-project generated client.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.OrderPrismaRepository = void 0;
// ── Repository ──
class OrderPrismaRepository {
    db;
    // Injected so it can be swapped in tests without touching prisma.client.ts
    constructor(db) {
        this.db = db;
    }
    async create(order) {
        const created = await this.db.serviceOrder.create({
            data: {
                id: order.id,
                customerId: order.customerId,
                vehicleId: order.vehicleId,
                description: order.description,
                status: order.status,
            },
        });
        for (const hist of order.history) {
            await this.db.serviceOrderHistory.create({
                data: {
                    orderId: created.id,
                    status: hist.status,
                    reason: hist.reason ?? null,
                },
            });
        }
        return this.toDomain({ ...created, history: [] });
    }
    async findById(id) {
        const order = await this.db.serviceOrder.findUnique({
            where: { id },
            include: { history: true },
        });
        return order ? this.toDomain(order) : undefined;
    }
    async save(order) {
        await this.db.serviceOrder.update({
            where: { id: order.id },
            data: { status: order.status },
        });
        const lastHist = order.history.at(-1);
        if (lastHist) {
            await this.db.serviceOrderHistory.create({
                data: {
                    orderId: order.id,
                    status: lastHist.status,
                    reason: lastHist.reason ?? null,
                },
            });
        }
    }
    toDomain(raw) {
        return {
            id: raw.id,
            customerId: raw.customerId,
            vehicleId: raw.vehicleId,
            description: raw.description,
            status: raw.status,
            history: (raw.history ?? []).map(h => ({
                status: h.status,
                at: h.createdAt.toISOString(),
                reason: h.reason ?? undefined,
            })),
        };
    }
}
exports.OrderPrismaRepository = OrderPrismaRepository;
