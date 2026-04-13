import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import fs from 'fs'
import path from 'path'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'serve-others',
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          const othersFile = path.join(__dirname, 'others', req.url ?? '');
          if (req.url && !req.url.includes('?') && fs.existsSync(othersFile) && fs.statSync(othersFile).isFile()) {
            res.setHeader('Content-Type', req.url.endsWith('.html') ? 'text/html' : 'application/octet-stream');
            fs.createReadStream(othersFile).pipe(res);
          } else {
            next();
          }
        });
      },
    },
  ],
})
