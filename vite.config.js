import { defineConfig } from "vite"
import react from "@vitejs/plugin-react"

const API = `http://localhost:${process.env.API_PORT || 4000}`

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: { "/api": API, "/uploads": API },
  },
})
