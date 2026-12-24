import { readdirSync, readFileSync } from "node:fs";
import type { Plugin } from "vite";
import { defineConfig } from "vitest/config";
import preact from "@preact/preset-vite";

/** Writes sw.js with the list of files the game needs offline. */
const offline = (): Plugin => ({
  name: "offline",
  apply: "build",
  generateBundle(_, bundle) {
    const files = [
      "index.html",
      ...Object.keys(bundle).filter((f) => !/\.(map|html)$/.test(f)),
      ...readdirSync("public").filter((f) => f !== "og.jpg"),
    ];
    this.emitFile({
      type: "asset",
      fileName: "sw.js",
      source: readFileSync("scripts/sw.js", "utf8").replace(
        "__FILES__",
        JSON.stringify([...new Set(files)]),
      ),
    });
  },
});

export default defineConfig({
  base: "./",
  plugins: [preact(), offline()],
  build: {
    target: "es2022",
    outDir: "dist",
    sourcemap: true,
  },
  server: {
    port: 5173,
    host: true,
  },
  test: {
    environment: "happy-dom",
    css: false,
  },
});
