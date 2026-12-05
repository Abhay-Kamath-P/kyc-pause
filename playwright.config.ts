import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/browser",
  use: {
    baseURL: "http://127.0.0.1:3100",
    viewport: { width: 320, height: 720 },
    channel: process.env.PLAYWRIGHT_CHANNEL || undefined,
  },
  webServer: {
    command: process.env.APP_TEST_PRODUCTION === "1"
      ? "node node_modules/next/dist/bin/next start --hostname 127.0.0.1 --port 3100"
      : "node node_modules/next/dist/bin/next dev --hostname 127.0.0.1 --port 3100",
    env: { GEMINI_API_KEY: "", NEXT_TELEMETRY_DISABLED: "1" },
    url: "http://127.0.0.1:3100",
    reuseExistingServer: false,
    timeout: 120000,
  },
});
