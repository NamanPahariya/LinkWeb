import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  build: {
    cssCodeSplit: false,
    rollupOptions: {
      output: {
        entryFileNames: "assets/app.js",
        chunkFileNames: "assets/[name].js",
        assetFileNames: (assetInfo) => (
          assetInfo.name?.endsWith(".css") ? "assets/app.css" : "assets/[name][extname]"
        )
      }
    }
  },
  server: {
    proxy: {
      "/api": "http://localhost:3000",
      "/health": "http://localhost:3000",
      "^/[0-9a-zA-Z]{7}$": "http://localhost:3000"
    }
  }
});
