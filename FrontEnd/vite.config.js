import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // Send /api calls to the Express server so the auth cookie stays same-origin in development
  server: { proxy: { '/api': 'http://localhost:5050' } },
})
