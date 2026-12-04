import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "./generated/prisma/client";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL is required. Copy .env.example to .env first.");
}

// One client/pool per Express process, reused across requests.
const adapter = new PrismaPg({
  connectionString,
  max: 5,
  connectionTimeoutMillis: 2000,
  query_timeout: 4000,
});

export const db = new PrismaClient({ adapter });
