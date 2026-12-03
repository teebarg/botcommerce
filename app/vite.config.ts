import { defineConfig } from "vite";
import { devtools } from "@tanstack/devtools-vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import viteTsConfigPaths from "vite-tsconfig-paths";
import tailwindcss from "@tailwindcss/vite";
import { nitro } from "nitro/vite";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import { VitePWA } from "vite-plugin-pwa";

const config = defineConfig({
    server: {
        host: "0.0.0.0",
        hmr: {
            overlay: true,
        },
        allowedHosts: true,
        watch: {
            ignored: ["**/routeTree.gen.ts", "**/node_modules/**", "**/.git/**", "**/dist/**"],
        },
    },
    plugins: [
        devtools(),
        nitro(),
        viteTsConfigPaths({
            projects: ["./tsconfig.json"],
        }),
        tailwindcss(),
        tanstackStart(),
        tanstackRouter({ autoCodeSplitting: true }),
        viteReact(),
        VitePWA({
            strategies: "injectManifest",
            srcDir: "src",
            filename: "sw.js",
            registerType: "autoUpdate",
            outDir: "public",
            injectRegister: "auto",
            includeAssets: ["favicon.ico", "placeholder.jpg", "pr-logo.png"],
            manifest: {
                name: "Revoque",
                short_name: "Revoque",
                start_url: "/",
                display: "standalone",
                background_color: "#2EC6FE",
                theme_color: "#0F63FF",
                icons: [
                    { src: "icon-192x192.png", sizes: "192x192", type: "image/png", purpose: "any" },
                    { src: "icon-512x512.png", sizes: "512x512", type: "image/png", purpose: "any" },
                    { src: "icon-512x512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
                ],
            },
            injectManifest: {
                globDirectory: process.env.VERCEL ? ".vercel/output/static" : ".output/public",
                globPatterns: [
                    "assets/main-*.js",
                    "assets/icons-*.js",
                    "assets/styles-*.css",
                    "assets/lexend-latin-wght-*.woff2",
                    "assets/outfit-latin-wght-*.woff2",
                ],
                dontCacheBustURLsMatching: /^assets\//,
            },
            devOptions: {
                enabled: false,
                type: "module",
            },
        }),
    ],
    resolve: {
        alias: {
            "next/navigation": "unenv/runtime/mock/proxy",
        },
    },
    build: {
        chunkSizeWarningLimit: 600,
        rollupOptions: {
            external: ["node:stream", "node:stream/web", "node:async_hooks"],
            output: {
                experimentalMinChunkSize: 5000,
                // Only group icons (avoids many tiny requests). Other manual groups pulled
                // shared code into them and forced Clerk and Radix onto every page.
                manualChunks(id) {
                    if (id.includes("lucide-react")) return "icons";
                },
            },
        },
    },
});

export default config;