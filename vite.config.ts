import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";
export default defineConfig({
  base: "./",
  plugins: [
    react(),
    VitePWA({
      injectRegister: false,
      manifest: {
        lang: "zh-CN",
        name: "宝宝成长乐园",
        short_name: "成长乐园",
        display: "standalone",
        start_url: "./",
        theme_color: "#26795d",
        background_color: "#fffaf1",
        icons: [192, 512].map((n) => ({
          src: n + ".png",
          sizes: n + "x" + n,
          type: "image/png",
        })),
      },
      workbox: {
        cleanupOutdatedCaches: true,
        importScripts: ["audio-range.js"],
        globPatterns: ["**/*.{js,css,html,png,svg,webp,mp3,webmanifest}"],
        navigateFallback: "index.html",
        maximumFileSizeToCacheInBytes: 5000000,
      },
    }),
  ],
});
