"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isValidUUID = isValidUUID;
exports.validateOrderCreation = validateOrderCreation;
exports.validateOrderId = validateOrderId;
exports.validateStatusUpdate = validateStatusUpdate;
const uuid_1 = require("uuid");
function isValidUUID(value) {
    return (0, uuid_1.validate)(value);
}
function validateOrderCreation(customerId, vehicleId, description) {
    if (!customerId || customerId.trim().length === 0) {
        return 'customerId is required';
    }
    if (!vehicleId || vehicleId.trim().length === 0) {
        return 'vehicleId is required';
    }
    if (!description || description.trim().length === 0) {
        return 'description is required';
    }
    return null;
}
function validateOrderId(orderId) {
    if (!orderId || orderId.trim().length === 0) {
        return 'orderId is required';
    }
    if (!isValidUUID(orderId)) {
        return 'orderId must be a valid UUID';
    }
    return null;
}
function validateStatusUpdate(status) {
    const validStatuses = ['OPENED', 'BUDGET_PENDING', 'BUDGET_APPROVED', 'PAYMENT_CONFIRMED', 'IN_EXECUTION', 'COMPLETED', 'CANCELLED'];
    if (!status || !validStatuses.includes(status)) {
        return `status must be one of: ${validStatuses.join(', ')}`;
    }
    return null;
}
