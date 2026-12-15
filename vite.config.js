import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function stripBlock(code, start, end, replacement = '') {
  const pattern = new RegExp(
    `${escapeRegExp(start)}[\\s\\S]*?${escapeRegExp(end)}`,
    'g',
  )
  return code.replace(pattern, replacement)
}

function importadorIsolation(enabled) {
  return {
    name: 'importador-isolation',
    apply: 'build',
    enforce: 'pre',
    transform(code, id) {
      if (enabled) return null
      const file = id.replace(/\\/g, '/')
      if (file.endsWith('/src/App.tsx')) {
        return {
          code: stripBlock(
            stripBlock(
              code,
              '/* IMPORTADOR_LAZY_START */',
              '/* IMPORTADOR_LAZY_END */',
              'const ImportadorPage = null;',
            ),
            '{/* IMPORTADOR_ROUTES_START */}',
            '{/* IMPORTADOR_ROUTES_END */}',
          ),
          map: null,
        }
      }
      if (file.endsWith('/src/components/admin/AdminLayout.tsx')) {
        return {
          code: stripBlock(
            code,
            '{/* IMPORTADOR_NAV_START */}',
            '{/* IMPORTADOR_NAV_END */}',
          ),
          map: null,
        }
      }
      return null
    },
  }
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '')
  if (!env.VITE_API_URL?.trim()) {
    throw new Error(
      'VITE_API_URL is required. Use http://localhost:3000 locally or /api on Render.',
    )
  }
  const importadorEnabled = env.VITE_IMPORTADOR_ENABLED === 'true'

  return {
    plugins: [react(), importadorIsolation(importadorEnabled)],
  }
})
