/* eslint-disable import/no-extraneous-dependencies */
import dts from "vite-plugin-dts";
import { defineConfig } from "vite";
import * as path from "path";
// import { generateTSNamespace } from "../../resources/build-functions";

export default defineConfig({
  build: {
    lib: {
      // `file-icon`: the file-format icon's table and template alone (no Lit, no DOM, no side effects), for apps
      // not built on this library that must draw the same icon without loading all of it
      // (`import { fileIconSvg } from "@thatopen/ui/dist/file-icon.js"`).
      entry: {
        index: path.resolve(__dirname, "./src/index.ts"),
        "file-icon": path.resolve(__dirname, "./src/components/FileIcon/src/table.ts"),
      },
      formats: ["es"],
      fileName: (_format, name) => `${name}.js`,
    },
    rollupOptions: {
      external: (id) => id === "lit" || id.startsWith("lit/"),
    },
  },
  plugins: [
    dts({
      rollupTypes: true
    }),
  ],
});
