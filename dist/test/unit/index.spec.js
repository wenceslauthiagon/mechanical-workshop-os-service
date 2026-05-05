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
describe('index', () => {
    const originalExit = process.exit;
    afterEach(() => {
        jest.resetModules();
        jest.clearAllMocks();
        process.exit = originalExit;
        delete process.env.PORT;
    });
    it('TC0001 - Should start app and listen on configured port', async () => {
        process.env.PORT = '4001';
        const listen = jest.fn();
        jest.doMock('../../src/app', () => ({
            createApp: jest.fn().mockResolvedValue({ app: { listen } }),
        }));
        await Promise.resolve().then(() => __importStar(require('../../src/index')));
        await new Promise(resolve => setImmediate(resolve));
        expect(listen).toHaveBeenCalledWith(4001);
    });
    it('TC0002 - Should call process.exit(1) when bootstrap fails', async () => {
        const exitSpy = jest.spyOn(process, 'exit').mockImplementation((() => undefined));
        jest.doMock('../../src/app', () => ({
            createApp: jest.fn().mockRejectedValue(new Error('boot-failed')),
        }));
        await Promise.resolve().then(() => __importStar(require('../../src/index')));
        await new Promise(resolve => setImmediate(resolve));
        expect(exitSpy).toHaveBeenCalledWith(1);
    });
});
