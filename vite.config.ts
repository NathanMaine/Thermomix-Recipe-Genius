import path from 'path';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, '.', '');
    const llm = new URL(env.LLM_BASE_URL || 'http://localhost:11434/v1');
    if (!/^https?:$/.test(llm.protocol)) {
      throw new Error('LLM_BASE_URL must start with http:// or https://, for example http://localhost:11434/v1');
    }
    return {
      server: {
        port: 3000,
        host: '0.0.0.0',
        // Only chat completions are forwarded, so the rest of the model server
        // is not exposed to whoever can open this app. `vite preview` uses it too.
        proxy: {
          '^/llm/chat/completions$': {
            target: llm.origin,
            changeOrigin: true,
            rewrite: () => `${llm.pathname.replace(/\/+$/, '')}/chat/completions`,
            configure: (proxy) => {
              proxy.on('proxyReq', (proxyReq) => {
                // Ollama rejects origins it does not know; this is server to server.
                proxyReq.removeHeader('origin');
                if (env.LLM_API_KEY) {
                  proxyReq.setHeader('Authorization', `Bearer ${env.LLM_API_KEY}`);
                }
              });
              proxy.on('error', (_error, _request, response) => {
                if ('writeHead' in response && !response.headersSent) {
                  const message = `Cannot reach the model server at ${llm.href}. Start it, or set LLM_BASE_URL in .env.local.`;
                  response.writeHead(502, { 'Content-Type': 'application/json' });
                  response.end(JSON.stringify({ error: { message } }));
                }
              });
            },
          },
        },
      },
      plugins: [react()],
      define: {
        'process.env.API_KEY': JSON.stringify(env.GEMINI_API_KEY),
        'process.env.GEMINI_API_KEY': JSON.stringify(env.GEMINI_API_KEY),
        'process.env.LLM_MODEL': JSON.stringify(env.LLM_MODEL || ''),
        'process.env.VITE_LLM_BASE_URL': JSON.stringify(env.VITE_LLM_BASE_URL || '')
      },
      resolve: {
        alias: {
          '@': path.resolve(__dirname, '.'),
        }
      }
    };
});
