import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  // Two pages in one project: the main app (index.html) and the standalone
  // spaceship-battle game (battle.html, served at /battle.html).
  build: {
    rollupOptions: {
      input: {
        main: "index.html",
        battle: "battle.html",
      },
    },
  },
  plugins: [
    react(),

    VitePWA({
      registerType: "autoUpdate",

      manifest: {
        name: "סייר החלל",
        short_name: "סייר החלל",

        description:
          "משחק חלל שהופך את המנה היומית למשימה בין כוכבים",

        lang: "he",
        dir: "rtl",

        theme_color: "#12376d",
        background_color: "#07162d",

        display: "standalone",

        start_url: "/",

        icons: [
          {
            src: "/icon-192.png",
            sizes: "192x192",
            type: "image/png",
          },
          {
            src: "/icon-512.png",
            sizes: "512x512",
            type: "image/png",
          },
        ],
      },
    }),
  ],
});