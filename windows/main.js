'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const { app, BrowserWindow, Menu } = require('electron');

let localServer = null;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.htm': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.md': 'text/markdown; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf'
};

function contentType(filePath) {
  return MIME[path.extname(filePath).toLowerCase()] || 'application/octet-stream';
}

function startLocalServer(rootDir) {
  const root = path.resolve(rootDir);
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      try {
        if (req.method !== 'GET' && req.method !== 'HEAD') {
          res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
          res.end('Method Not Allowed');
          return;
        }
        const u = new URL(req.url, 'http://127.0.0.1');
        let relative = decodeURIComponent(u.pathname);
        if (relative === '/') relative = '/index.html';
        let filePath = path.resolve(root, '.' + relative);
        const inside = filePath === root || filePath.startsWith(root + path.sep);
        if (!inside) {
          res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
          res.end('Forbidden');
          return;
        }
        let stat;
        try {
          stat = fs.statSync(filePath);
          if (stat.isDirectory()) {
            filePath = path.join(filePath, 'index.html');
            stat = fs.statSync(filePath);
          }
        } catch (e) {
          res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
          res.end('Not Found');
          return;
        }
        if (!stat.isFile()) {
          res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
          res.end('Not Found');
          return;
        }
        const headers = {
          'Content-Type': contentType(filePath),
          'Accept-Ranges': 'bytes',
          'Cache-Control': 'no-store',
          'X-Content-Type-Options': 'nosniff'
        };
        const range = req.headers.range;
        if (range) {
          const m = /^bytes=(\d*)-(\d*)$/.exec(String(range).trim());
          let start, end;
          if (m && (m[1] || m[2])) {
            if (m[1] === '') {
              const suffix = parseInt(m[2], 10);
              start = Math.max(0, stat.size - suffix);
              end = stat.size - 1;
            } else {
              start = parseInt(m[1], 10);
              end = m[2] ? parseInt(m[2], 10) : stat.size - 1;
            }
            if (Number.isNaN(start) || Number.isNaN(end) || start > end || start >= stat.size) {
              res.writeHead(416, { 'Content-Range': 'bytes */' + stat.size });
              res.end();
              return;
            }
            end = Math.min(end, stat.size - 1);
            headers['Content-Range'] = 'bytes ' + start + '-' + end + '/' + stat.size;
            headers['Content-Length'] = end - start + 1;
            res.writeHead(206, headers);
            if (req.method === 'HEAD') { res.end(); return; }
            fs.createReadStream(filePath, { start, end }).pipe(res);
            return;
          }
        }
        headers['Content-Length'] = stat.size;
        res.writeHead(200, headers);
        if (req.method === 'HEAD') { res.end(); return; }
        fs.createReadStream(filePath).pipe(res);
      } catch (e) {
        res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Internal Server Error');
      }
    });
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => resolve(server));
  });
}

async function createWindow() {
  try {
    localServer = await startLocalServer(path.join(__dirname, 'app'));
    const port = localServer.address().port;
    const win = new BrowserWindow({
      width: 1320,
      height: 900,
      minWidth: 860,
      minHeight: 620,
      backgroundColor: '#0d1228',
      icon: path.join(__dirname, 'icon.ico'),
      show: false,
      webPreferences: {
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true,
        devTools: false
      }
    });
    win.once('ready-to-show', () => win.show());
    Menu.setApplicationMenu(null);
    win.loadURL('http://127.0.0.1:' + port + '/index.html');
    win.webContents.on('did-fail-load', (event, code, desc) => {
      console.error('load failed', code, desc);
    });
  } catch (e) {
    console.error(e);
    app.quit();
  }
}

app.whenReady().then(createWindow);
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
app.on('before-quit', () => {
  try { if (localServer) localServer.close(); } catch (e) {}
});
