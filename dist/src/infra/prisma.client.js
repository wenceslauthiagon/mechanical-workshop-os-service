"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.prisma = void 0;
exports.connectDatabase = connectDatabase;
exports.disconnectDatabase = disconnectDatabase;
const client_1 = require("@prisma/client");
exports.prisma = new client_1.PrismaClient({
    log: ['error', 'warn'],
});
async function connectDatabase() {
    try {
        await exports.prisma.$connect();
    }
    catch {
        process.exit(1);
    }
}
async function disconnectDatabase() {
    await exports.prisma.$disconnect();
}
