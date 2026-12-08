import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { ticketsFile } from "./server/ticketsFile";

export default defineConfig({
  plugins: [react(), ticketsFile(import.meta.dirname)],
});
