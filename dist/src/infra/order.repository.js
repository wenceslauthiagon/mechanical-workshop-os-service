"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.OrderRepository = void 0;
class OrderRepository {
    db = new Map();
    async create(order) {
        this.db.set(order.id, order);
        return order;
    }
    async findById(id) {
        return this.db.get(id);
    }
    async save(order) {
        this.db.set(order.id, order);
    }
}
exports.OrderRepository = OrderRepository;
