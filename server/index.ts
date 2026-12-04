import { app } from "./app";
import { db } from "./db";

const port = Number(process.env.API_PORT ?? 4000);

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("API_PORT must be an integer between 1 and 65535");
}

// Loopback keeps this learning API local to your computer.
const server = app.listen(port, "127.0.0.1", () => {
  console.log(`SAVORA API: http://127.0.0.1:${port}/restaurants`);
});

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, () => {
    server.close(() => {
      void db.$disconnect().finally(() => process.exit(0));
    });
    server.closeIdleConnections();
  });
}
