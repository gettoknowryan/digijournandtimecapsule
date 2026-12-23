import { defineConfig } from "@playwright/test";
const baseURL = "http://127.0.0.1:3028";
export default defineConfig({
  testDir: "tests",
  workers: 1,
  use: {
    baseURL,
    channel: "chrome",
    launchOptions: {
      args: [
        "--use-fake-device-for-media-stream",
        "--use-fake-ui-for-media-stream",
      ],
    },
  },
  webServer: {
    command: "npm run start -- --port 3028",
    url: baseURL,
    env: { TOMONI_TEST: "1" },
  },
});
