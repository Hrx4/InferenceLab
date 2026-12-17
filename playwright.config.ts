import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests",
  timeout: 60000,
  use: { baseURL: "http://localhost:3127" },
  webServer: {
    command: "npm.cmd run start -- -p 3127",
    url: "http://localhost:3127",
    timeout: 90000,
  },
});
