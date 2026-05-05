"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const app_1 = require("./app");
(async () => {
    const { app } = await (0, app_1.createApp)();
    const port = Number(process.env.PORT ?? 3001);
    app.listen(port);
})().catch(() => {
    process.exit(1);
});
