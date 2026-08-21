import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    allowedHosts: ["5173-igst0w3jqcya2gkgfpta7-9ac8ab9c.us3.manus.computer"],
  },
});
