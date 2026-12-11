// 本地网站服务：node scripts/serve.cjs dist-site 8080
const http = require('http'), fs = require('fs'), path = require('path')
const root = path.resolve(process.argv[2] || 'dist-site'), port = +(process.argv[3] || 8080)
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.json': 'application/json', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf' }
http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]); let f = path.join(root, p)
  if (!f.startsWith(root)) { res.writeHead(403); return res.end() }
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) f = path.join(root, 'index.html')
  res.writeHead(200, { 'Content-Type': T[path.extname(f)] || 'application/octet-stream', 'Cache-Control': f.endsWith('index.html') ? 'no-cache' : 'max-age=31536000' })
  fs.createReadStream(f).pipe(res)
}).listen(port, () => console.log(`现代牧业ESG管理系统：http://localhost:${port}/`))
