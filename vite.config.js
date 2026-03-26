import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 5173,
    proxy: {
      '/api/redam-gateway': {
        target: 'https://dev-api-drp.jus.mendoza.gov.ar',
        changeOrigin: true,
        secure: false,
        rewrite: (path) => path.replace(/^\/api\/redam-gateway/, ''),
      },
      '/api/redam-local': {
        target: 'http://localhost:8089',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/redam-local/, ''),
      },
    },
  },
})
