import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';

function viralStudioApiPlugin() {
  return {
    name: 'viral-studio-api',
    configureServer(server: {
      middlewares: {
        use: (
          fn: (req: IncomingMessage, res: ServerResponse, next: () => void) => void
        ) => void;
      };
      ssrLoadModule: (url: string) => Promise<Record<string, unknown>>;
    }) {
      server.middlewares.use((req, res, next) => {
        if (!req.url || !req.url.startsWith('/api/')) {
          next();
          return;
        }
        server
          .ssrLoadModule('/src/server/apiHandler.ts')
          .then((mod) => {
            const handleApiRequest = mod.handleApiRequest as (
              req: IncomingMessage,
              res: ServerResponse
            ) => Promise<boolean>;
            return handleApiRequest(req, res);
          })
          .then((handled) => {
            if (!handled) next();
          })
          .catch((err: unknown) => {
            console.error('[viral-studio-api]', err);
            if (!res.headersSent) {
              res.statusCode = 500;
              res.setHeader('Content-Type', 'application/json');
              res.end(
                JSON.stringify({
                  error: 'Internal server error handling API request.',
                })
              );
            }
          });
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), viralStudioApiPlugin()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 5173,
    strictPort: false,
  },
  build: {
    target: 'es2022',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom', 'zod', 'lucide-react'],
          pdf: ['jspdf'],
        },
      },
    },
  },
});
