import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Static rating site. No backend; votes POST to a Google Apps Script web app
// URL configured in src/config.ts.

export default defineConfig({
  plugins: [react()],
  server: { port: 5191, strictPort: true },
});
