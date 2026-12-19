import { defineConfig } from "@playwright/test";
import { existsSync } from "node:fs";
const channel =
  process.env.PLAYWRIGHT_CHANNEL ??
  (existsSync("C:/Program Files/Google/Chrome/Application/chrome.exe")
    ? "chrome"
    : existsSync("C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe")
      ? "msedge"
      : undefined);
export default defineConfig({
  testDir: "./e2e",
  workers: 1,
  use: { baseURL: "http://127.0.0.1:5185", channel, headless: true },
  webServer: {
    command: "npm run dev -- --host 127.0.0.1 --port 5185 --strictPort",
    url: "http://127.0.0.1:5185",
    reuseExistingServer: !process.env.CI,
  },
});
