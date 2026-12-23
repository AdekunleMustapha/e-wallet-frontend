import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  return {
    plugins: [react()],
    server: {
      // The NestJS backend does not enable CORS, so in development the browser talks
      // to Vite on the same origin and Vite forwards /api to the backend.
      proxy: {
        '/api': {
          target: env.BACKEND_URL ?? 'http://localhost:5000',
          changeOrigin: true,
        },
      },
    },
  }
})
