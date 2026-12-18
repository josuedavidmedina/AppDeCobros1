/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from 'express';
import http from 'http';
import path from 'path';
import { spawn } from 'child_process';
import { createServer as createViteServer } from 'vite';

const app = express();
const PORT = 3000;
const PYTHON_PORT = 5000;

// Start Python 3.10 Backend Process
console.log('🐍 [Node Gateway] Iniciando servidor backend en Python 3.10...');
const pythonProcess = spawn('python3', ['app.py'], {
  stdio: 'inherit'
});

pythonProcess.on('error', (err) => {
  console.error('❌ [Node Gateway] Error al arrancar el proceso Python:', err);
});

pythonProcess.on('exit', (code, signal) => {
  console.log(`⚠️ [Node Gateway] Proceso Python finalizó con código ${code}, señal ${signal}`);
});

app.use(express.json());

// Proxy all /api requests to Python 3.10 REST Engine on port 5000
app.use('/api', (req, res) => {
  const options: http.RequestOptions = {
    hostname: '127.0.0.1',
    port: PYTHON_PORT,
    path: req.originalUrl,
    method: req.method,
    headers: {
      ...req.headers,
      host: `127.0.0.1:${PYTHON_PORT}`
    }
  };

  const proxyReq = http.request(options, (proxyRes) => {
    res.status(proxyRes.statusCode || 500);
    Object.keys(proxyRes.headers).forEach((key) => {
      const headerVal = proxyRes.headers[key];
      if (headerVal) {
        res.setHeader(key, headerVal);
      }
    });
    proxyRes.pipe(res, { end: true });
  });

  proxyReq.on('error', (err) => {
    console.error('[Proxy Error] Error al conectar con el backend Python:', err.message);
    if (!res.headersSent) {
      res.status(503).json({
        error: 'El backend en Python 3.10 se está iniciando...',
        details: err.message
      });
    }
  });

  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method || '') && req.body && Object.keys(req.body).length > 0) {
    const bodyData = JSON.stringify(req.body);
    proxyReq.setHeader('Content-Type', 'application/json; charset=utf-8');
    proxyReq.setHeader('Content-Length', Buffer.byteLength(bodyData));
    proxyReq.write(bodyData);
  }

  proxyReq.end();
});

// Serve static assets in production, otherwise Vite handles development
async function startServer() {
  if (process.env.NODE_ENV === 'production') {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 [CrediControl Server] Frontend React & Gateway activo en http://0.0.0.0:${PORT}`);
    console.log(`🐍 [CrediControl Backend] Microservicio Python 3.10 activo en http://127.0.0.1:${PYTHON_PORT}`);
  });
}

startServer().catch(err => {
  console.error('[Server] Falló el arranque del servidor:', err);
});
