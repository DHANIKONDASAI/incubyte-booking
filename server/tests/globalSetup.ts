import { execSync } from "child_process";
import { fileURLToPath } from "url";
import path from "path";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const testDbPath = path.resolve(__dirname, "../prisma/test.db");

export default function setup() {
  process.env.DATABASE_URL = `file:${testDbPath}`;
  execSync("npx prisma db push --force-reset", {
    env: { ...process.env, DATABASE_URL: `file:${testDbPath}` },
    stdio: "inherit",
  });
}
