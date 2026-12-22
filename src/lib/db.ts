import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

const createClient = () => {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL is not set. Copy .env.example to .env.");
  return new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
};

// next dev reloads modules on every edit; without this each reload would open another pool.
const holder = globalThis as { db?: PrismaClient };
export const db = (holder.db ??= createClient());
