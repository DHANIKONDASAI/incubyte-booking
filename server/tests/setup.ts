import { fileURLToPath } from "url";
import path from "path";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const testDbPath = path.resolve(__dirname, "../prisma/test.db");
process.env.DATABASE_URL = `file:${testDbPath}`;
