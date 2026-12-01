import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // While developing, requests to /api go to the Spring Boot server on this computer.
    proxy: {
      '/api': 'http://localhost:8080',
    },
  },
})
