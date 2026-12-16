// Servidor estático mínimo para previsualizar (equivale a Apache de XAMPP)
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..');
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.jpg': 'image/jpeg', '.png': 'image/png', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml' };
http.createServer((req, res) => {
  const save = /^\/__save\/(foto\d\.jpg)$/.exec(req.url);
  if (req.method === "POST" && save) {
    const chunks = []; req.on("data", (c) => chunks.push(c));
    req.on("end", () => { const b64 = Buffer.concat(chunks).toString().split(",")[1]; fs.writeFileSync(path.join(root, "assets", "img", save[1]), Buffer.from(b64, "base64")); res.end("ok"); });
    return;
  }
  if (req.method === "POST" && req.url === "/__shot") {
    const chunks = []; req.on("data", (c) => chunks.push(c));
    req.on("end", () => { const b64 = Buffer.concat(chunks).toString().split(",")[1]; fs.writeFileSync(path.join(__dirname, "shot.jpg"), Buffer.from(b64, "base64")); res.end("ok"); });
    return;
  }
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p.endsWith('/')) p += 'index.html';
  const f = path.join(root, p);
  if (!f.startsWith(root)) { res.writeHead(403); return res.end(); }
  fs.readFile(f, (err, data) => {
    if (err) { res.writeHead(404); return res.end('404'); }
    res.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(data);
  });
}).listen(process.env.PORT || 5180, () => console.log('http://localhost:' + (process.env.PORT || 5180)));
