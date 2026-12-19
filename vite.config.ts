import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

// Ensure emitted <link>/<script> tags carry an explicit crossorigin="anonymous"
// (Vite emits a bare `crossorigin` attribute, which is spec-equivalent but not literal).
function explicitCrossorigin(): Plugin {
  return {
    name: 'explicit-crossorigin',
    enforce: 'post',
    transformIndexHtml(html) {
      return html.replace(/\bcrossorigin(?!=)/g, 'crossorigin="anonymous"')
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), explicitCrossorigin()],
  server: {
    allowedHosts: ['localhost', '127.0.0.1', '.ngrok-free.app', 'dbaf-110-139-119-82.ngrok-free.app'],
    proxy: {
      '/api': {
        target: 'http://localhost:4000',
        changeOrigin: true,
      },
    },
  },
})
