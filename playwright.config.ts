import { defineConfig } from "@playwright/test";

const api = "http://127.0.0.1:4100";
const web = "http://127.0.0.1:3101";

export default defineConfig({
  testDir: "./tests/e2e",
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  timeout: 45_000,
  use: { baseURL: web, browserName: "chromium", trace: "retain-on-failure" },
  webServer: [
    { command: "npx tsx tests/e2e/api.ts", url: `${api}/restaurants`, env: { API_PORT: "4100" } },
    { command: "npm run start -- --port 3101", url: web, env: { API_BASE_URL: api } },
  ],
});
