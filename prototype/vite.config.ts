import { fileURLToPath } from "node:url";

import { proto } from "@protohq/cli/vite";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [tailwindcss(), react(), proto()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("../src", import.meta.url)),
      "next/link": fileURLToPath(
        new URL("./stubs/next-link.tsx", import.meta.url),
      ),
    },
  },
});
