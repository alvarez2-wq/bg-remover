import { defineConfig } from "vite";

export default defineConfig({
  base: "/bg-remover/",
  build: {
    outDir: "dist",
    target: "esnext",
  },
  optimizeDeps: {
    exclude: ["@imgly/background-removal"],
  },
});
