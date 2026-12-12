import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, resolve } from 'node:path'
import worker from '../dist/server/index.js'
import { sqlite } from './sqlite.mjs'
const env = {
  DB: sqlite(process.env.FARM_FILE || 'valley.sqlite'),
  LOCAL_CODES: process.env.LOCAL_CODES === '1',
  ADMIN_ID: process.env.ADMIN_ID,
  DEVELOPER_ID: process.env.DEVELOPER_ID,
}
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.webmanifest': 'application/manifest+json',
}
const port = Number(
  process.env.PORT ||
    (process.argv.includes('--port') ? process.argv[process.argv.indexOf('--port') + 1] : 5173),
)
createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://' + req.headers.host)
    if (url.pathname.startsWith('/api/')) {
      const chunks = []
      for await (const chunk of req) chunks.push(chunk)
      const headers = new Headers(req.headers)
      if (headers.get('origin') === 'https://' + req.headers.host) url.protocol = 'https'
      const r = await worker.fetch(
        new Request(url, {
          method: req.method,
          headers,
          body: chunks.length ? Buffer.concat(chunks) : undefined,
        }),
        env,
      )
      res.writeHead(r.status, Object.fromEntries(r.headers.entries()))
      res.end(Buffer.from(await r.arrayBuffer()))
    } else {
      const path = resolve('dist/client', '.' + (url.pathname === '/' ? '/index.html' : url.pathname))
      if (!path.startsWith(resolve('dist/client') + '/')) throw Error()
      const buf = await readFile(path)
      res.writeHead(200, {
        'Content-Type': types[extname(path)] || 'application/octet-stream',
        'Cache-Control': 'no-cache',
      })
      res.end(buf)
    }
  } catch {
    res.writeHead(404)
    res.end('404')
  }
}).listen(port, process.env.HOST || '127.0.0.1', () => console.log('http://localhost:' + port))
