// Local dev server: serves the static site in public/ and sends /api/* to
// the same worker.js that runs on Cloudflare. No dependencies.
import http from 'node:http'
import { readFile, stat } from 'node:fs/promises'
import { extname, join, normalize, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

import worker from './worker.js'

const ROOT = resolve(fileURLToPath(new URL('./public', import.meta.url)))
const PORT = Number(process.env.PORT || 3000)

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
}

function safePath(pathname) {
  let decoded
  try {
    decoded = decodeURIComponent(pathname)
  } catch {
    return null
  }
  const rel = normalize(decoded.replace(/^\/+/, ''))
  const full = resolve(join(ROOT, rel))
  if (full !== ROOT && !full.startsWith(ROOT + sep)) return null
  return full
}

async function serveFile(file, method, status = 200) {
  const data = await readFile(file)
  return new Response(method === 'HEAD' ? null : data, {
    status,
    headers: {
      'content-type': TYPES[extname(file).toLowerCase()] ?? 'application/octet-stream',
      'cache-control': 'no-cache',
    },
  })
}

async function assetResponse(request) {
  const url = new URL(request.url)
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return new Response('Method Not Allowed', { status: 405, headers: { allow: 'GET, HEAD' } })
  }
  const pathname = url.pathname === '/' ? '/index.html' : url.pathname
  const file = safePath(pathname)
  if (file) {
    try {
      const info = await stat(file)
      if (info.isDirectory()) return await serveFile(join(file, 'index.html'), request.method)
      return await serveFile(file, request.method)
    } catch {
      /* not found: fall through */
    }
  }
  // Unknown routes without a file extension get index.html (single-page app).
  if (!extname(pathname)) {
    try {
      return await serveFile(join(ROOT, 'index.html'), request.method)
    } catch {
      /* no index */
    }
  }
  return new Response('Not found', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8' } })
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`)

    if (url.pathname.startsWith('/api/')) {
      const chunks = []
      for await (const chunk of req) chunks.push(chunk)
      const body = chunks.length ? Buffer.concat(chunks) : undefined
      const request = new Request(url, {
        method: req.method,
        headers: { 'content-type': req.headers['content-type'] || 'application/json' },
        body: req.method === 'GET' || req.method === 'HEAD' ? undefined : body,
      })
      const response = await worker.fetch(request, { ASSETS: { fetch: assetResponse } })
      res.writeHead(response.status, Object.fromEntries(response.headers.entries()))
      res.end(Buffer.from(await response.arrayBuffer()))
      return
    }

    const response = await assetResponse(new Request(url, { method: req.method }))
    res.writeHead(response.status, Object.fromEntries(response.headers.entries()))
    res.end(req.method === 'HEAD' ? undefined : Buffer.from(await response.arrayBuffer()))
  } catch (err) {
    console.error(err)
    res.writeHead(500, { 'content-type': 'text/plain; charset=utf-8' })
    res.end('Server error')
  }
})

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Uganda Family Tours dev server running at http://localhost:${PORT}`)
})
