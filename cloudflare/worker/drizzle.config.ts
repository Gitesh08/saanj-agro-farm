import { defineConfig } from "drizzle-kit";

// Generates SQL migrations from src/schema.ts. Apply them with:
//   npx wrangler d1 migrations apply saanj-db --remote
export default defineConfig({
  dialect: "sqlite",
  schema: "./cloudflare/worker/src/schema.ts",
  out: "./cloudflare/worker/migrations",
});
