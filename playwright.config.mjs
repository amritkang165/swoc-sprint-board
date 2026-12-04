import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir:'./tests',testMatch:'*.spec.mjs',fullyParallel:false,
  use:{baseURL:'http://127.0.0.1:4173',headless:true},
  webServer:{command:'npm start',url:'http://127.0.0.1:4173',reuseExistingServer:true},
});
