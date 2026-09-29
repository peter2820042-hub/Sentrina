import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  optimizeDeps: {
    exclude: [],
  },
  server: {
    host: '0.0.0.0',
    port: 5173,
    fs: {
      strict: false  // Better Windows file watching
    },
    watch: {
      usePolling: true,   // Better for Windows file system
      interval: 1000,     // Increased from 100ms to 1000ms (10x less CPU)
      batch: true,        // Batch updates to reduce CPU
      // Ignore unnecessary directories to reduce file watcher load
      ignored: [
        '**/node_modules/**',
        '**/.git/**',
        '**/dist/**',
        '**/build/**',
        '**/.vite/**',
        '**/scripts/**'  // Ignore migration scripts
      ]
    },
    hmr: {
      overlay: true,      // Enable error overlay so errors are visible in browser
      timeout: 2000       // Increase timeout to prevent aggressive reconnects
    },
    allowedHosts: true,
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true
      },
      '/socket.io': {
        target: 'http://localhost:3001',
        ws: true,
        changeOrigin: true
      }
    }
  },
  build: {
    cssCodeSplit: false,  // Combine CSS into single file for faster loads
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom'],
        }
      }
    }
  }
})

