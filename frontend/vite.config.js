import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],

  base: "/fitter/",  // ⭐非常关键（部署用）

  server: {
    port: 5173,
    open: false,

    proxy: {
      '/api/fitter': {
        target: 'http://127.0.0.1:8002',
        changeOrigin: true,
        rewrite: (path) =>
          path.replace(/^\/api\/fitter/, '')
      }
    }
  }
})
