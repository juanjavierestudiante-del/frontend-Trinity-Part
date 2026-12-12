import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '')
  if (!env.VITE_API_URL?.trim()) {
    throw new Error(
      'VITE_API_URL is required. Use http://localhost:3000 locally or /api on Render.',
    )
  }

  return {
    plugins: [react()],
  }
})
