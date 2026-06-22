import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

// https://vite.dev/config/
export default defineConfig({
    plugins: [react()],
    resolve: {
        alias: {
            '@adipeli/shared-types': path.resolve(__dirname, '../../packages/shared-types'),
        },
    },
    server: {
        host: true,
        port: 5174,
        allowedHosts: [
            'partners.adipelli.com'
        ],
        proxy: {
            '/api': {
                target: 'http://localhost:8000',
                changeOrigin: true,
            },
            '/uploads': { // Assuming uploads are served from /uploads
                target: 'http://localhost:8000',
                changeOrigin: true,
            }
        }
    }
})
