import { defineConfig } from "vite";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";

const rootDir = dirname(fileURLToPath(import.meta.url));

// `vite build --mode demo` builds a static, Worker-free demo (simulated bots only)
// for GitHub Pages. The normal build is unchanged.
export default defineConfig(({ mode }) => {
  const demo = mode === "demo";
  return {
    root: resolve(rootDir, "src/frontend"),
    publicDir: resolve(rootDir, "public"),
    base: demo ? "/bot-office/" : "/",
    build: {
      outDir: resolve(rootDir, demo ? "dist-demo" : "dist"),
      emptyOutDir: true,
      sourcemap: !demo,
      assetsInlineLimit: 0,
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes("node_modules/three/build/three.core")) return "three-core";
            if (id.includes("node_modules/three/")) return "three";
          },
        },
      },
    },
    server: {
      port: 5173,
      proxy: {
        "/api": "http://127.0.0.1:8787",
      },
    },
  };
});
