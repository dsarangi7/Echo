import { rmSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { build as esbuildBuild } from "esbuild";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";
import { defineConfig, type Plugin } from "vite";
import { resolveAppBase } from "./scripts/app-base";

const root = dirname(fileURLToPath(import.meta.url));

/** Bundle the periodic-sync handler next to the Workbox service worker. Dev does not need it. */
function bundleEchoSync(): Plugin {
  return {
    name: "bundle-echo-sync",
    apply: "build",
    async generateBundle() {
      const result = await esbuildBuild({
        absWorkingDir: root,
        entryPoints: [resolve(root, "src/practice/echo-sync-sw.ts")],
        bundle: true,
        format: "iife",
        platform: "browser",
        target: "es2022",
        write: false,
        legalComments: "none",
        logLevel: "silent",
      });
      const source = result.outputFiles[0]?.text;
      if (!source) throw new Error("echo-sync bundle was empty");
      this.emitFile({ type: "asset", fileName: "echo-sync.js", source });
    },
  };
}

/**
 * The website and the iPhone app ship Whisper tiny only. The Android app also ships Whisper
 * base (Settings → Voice model → Accurate). iOS ends a web view that uses too much memory, so
 * base has to prove itself on real iPhones first. Drop the model a build does not use.
 */
function pruneModels(keepBase: boolean): Plugin {
  let outDir = "dist";
  return {
    name: "echo-prune-models",
    apply: "build",
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      if (!keepBase) rmSync(resolve(outDir, "models/Xenova/whisper-base"), { recursive: true, force: true });
    },
  };
}

const shim = (name: string) => fileURLToPath(new URL(`./src/speech/shims/${name}.ts`, import.meta.url));

// /Echo/ on GitHub Pages. / on Vercel and in the Capacitor shells.
const base = resolveAppBase();
const capacitorBuild = Boolean(process.env.CAPACITOR || process.env.VITE_CAPACITOR);
/** CAPACITOR=1 is the Android app, CAPACITOR=ios the iPhone app. */
const accurate = capacitorBuild && process.env.CAPACITOR !== "ios";

export default defineConfig(({ command }) => ({
  define: {
    "import.meta.env.VITE_SELFTEST": JSON.stringify(process.env.VITE_SELFTEST === "1" ? "1" : ""),
    "import.meta.env.VITE_ECHO_ACCURATE": JSON.stringify(accurate ? "1" : ""),
  },
  plugins: [
    react(),
    pruneModels(accurate),
    // A service worker fights the Capacitor WebView (stale shell, broken navigation).
    ...(capacitorBuild
      ? []
      : [
          bundleEchoSync(),
          VitePWA({
            registerType: "autoUpdate",
            includeAssets: ["favicon.svg", "icons/icon-192.png", "icons/icon-512.png", "icons/apple-touch-icon.png"],
            manifest: {
              name: "课猫 Echo",
              short_name: "课猫 Echo",
              description:
                "Practice English and Chinese out loud with Hear it and Say it. Office and everyday phrases. Free PWA — works on this device.",
              theme_color: "#15130f",
              background_color: "#15130f",
              display: "standalone",
              start_url: base,
              scope: base,
              lang: "en",
              icons: [
                { src: "icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
                { src: "icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
                { src: "icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
              ],
            },
            workbox: {
              // The Whisper onnx files are ~10 MB and ~29 MB. Leave them out of the
              // precache (the cap is 12 MB). Say it fetches them from this origin and
              // Transformers.js stores them in the Cache API.
              globPatterns: ["**/*.{js,css,html,svg,png,webmanifest,mp3,wav,wasm,woff2}"],
              // Role-play, course, word and HSK clips are saved when they are first used, not up front.
              globIgnores: ["**/models/**", "**/audio/coach/**", "**/audio/hsk/**"],
              runtimeCaching: [
                {
                  urlPattern: /\/audio\/(?:coach\/(?:en|zh)|hsk)\/[0-9a-f]{8}\.mp3$/,
                  handler: "CacheFirst",
                  options: {
                    cacheName: "echo-coach-audio",
                    rangeRequests: true,
                    cacheableResponse: { statuses: [200] },
                    expiration: { maxEntries: 2200 },
                  },
                },
              ],
              navigateFallback: "index.html",
              navigateFallbackDenylist: [/^\/api\//],
              maximumFileSizeToCacheInBytes: 12 * 1024 * 1024,
              // Production only. The bundled handler is emitted as dist/echo-sync.js.
              // A dev service worker must not import a file the dev server does not have.
              importScripts: command === "build" ? ["echo-sync.js"] : [],
            },
          }),
        ]),
  ],
  // Project site: https://dsarangi7.github.io/Echo/ — Vercel uses /.
  base,
  optimizeDeps: {
    exclude: ["@xenova/transformers"],
  },
  resolve: {
    alias: {
      "onnxruntime-node": shim("onnx-node"),
      sharp: shim("sharp"),
    },
  },
  worker: {
    format: "es",
  },
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts", "tests/**/*.test.tsx"],
  },
}));
