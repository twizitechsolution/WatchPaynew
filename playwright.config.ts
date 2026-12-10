import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests",
  timeout: 45000,
  use: {
    baseURL: "http://127.0.0.1:3005",
    headless: true,
    launchOptions: {
      executablePath: "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    },
  },
  webServer: {
    command: "npx.cmd next start -p 3005",
    url: "http://127.0.0.1:3005/login",
    reuseExistingServer: false,
    timeout: 60000,
  },
});
