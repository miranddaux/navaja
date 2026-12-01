import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "tests/browser",
  timeout: 90_000,
  workers: 1,
  use: {
    baseURL: process.env.TEST_APP_URL || "http://127.0.0.1:3000",
    viewport: { width: 390, height: 844 },
    locale: "pt-BR",
    timezoneId: "America/Sao_Paulo",
    launchOptions: { executablePath: process.env.TEST_CHROMIUM },
  },
});
