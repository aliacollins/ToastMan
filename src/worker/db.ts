import { PrismaClient } from "../generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import pg from "pg";

const url = process.env.DATABASE_URL || "postgresql://postgres:postgres@localhost:5432/toastman";
const pool = new pg.Pool({ connectionString: url });
const adapter = new PrismaPg(pool);
export const prisma = new PrismaClient({ adapter });
