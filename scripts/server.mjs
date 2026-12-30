import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname } from 'node:path'

const root = process.argv[2] === 'dist' ? 'dist' : '.'
const port = Number(process.env.PORT || 5173)
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.ttf': 'font/ttf' }

createServer(async (req, res) => {
  const path = req.url.split('?')[0]
  const file = path === '/' ? '/index.html' : path
  if (!/^\/(index\.html|(assets|vendor|css|js)\/[\w.-]+\.(js|css|ttf))$/.test(file)) {
    return res.writeHead(404).end()
  }
  try {
    const data = await readFile(root + file)
    res.writeHead(200, { 'Content-Type': types[extname(file)] }).end(data)
  } catch {
    res.writeHead(404).end()
  }
}).listen(port, '127.0.0.1', () => console.log('http://127.0.0.1:' + port))
