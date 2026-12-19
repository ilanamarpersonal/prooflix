// Renders prooflix-products-film.html in headless Chrome.
//   MUXER=<path to mp4-muxer.js> node render.mjs out.mp4            the film, with narration
//   SMALL=1 MUXER=... node render.mjs out-mobile.mp4                the lighter 720p film for phones
//   node render.mjs sheet.jpg 2,6,12                                a contact sheet of those seconds
//   node render.mjs poster.jpg 33                                   one full-size frame
import http from 'node:http'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawn } from 'node:child_process'

const dir = import.meta.dirname
const [out, times] = process.argv.slice(2)
const bitrate = Number(process.env.BITRATE || (process.env.SMALL ? 0.75e6 : 2.2e6))
const chrome = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const voice = JSON.parse(fs.readFileSync(path.join(dir, 'voice-60/voice.json'))).map(v => ({ t: v.t, url: '/voice-60/' + v.file }))

const job = times
  ? `const ts = [${times}], one = ts.length === 1, c = document.createElement('canvas'), n = one ? 1 : 2, w = one ? 1920 : 960, h = w * 9 / 16
     c.width = w * n; c.height = h * Math.ceil(ts.length / n); const x = c.getContext('2d')
     ts.forEach((t, i) => { renderAt(t); x.drawImage(document.getElementById('c'), (i % n) * w, Math.floor(i / n) * h, w, h) })
     body = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.86))`
  : `body = await exportMp4(${bitrate}, ${JSON.stringify(voice)}, ${!!process.env.SMALL})`
const runner = `<script src="/muxer.js"></script><script type="module">let body, ok = 1
try { ${job} } catch (e) { ok = 0; body = String(e.stack || e) } await fetch('/done?ok=' + ok, { method: 'POST', body })</script></body>`

const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'film-'))
let child
const server = http.createServer((req, res) => {
  const p = new URL(req.url, 'http://x').pathname
  if (p === '/done') {
    const chunks = []
    req.on('data', c => chunks.push(c)).on('end', () => {
      res.end(); const data = Buffer.concat(chunks), ok = req.url.endsWith('1')
      if (ok) { fs.writeFileSync(out, data); console.log(out, data.length) } else console.error(data.toString())
      child.once('exit', () => { fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5 }); process.exit(ok ? 0 : 1) }); child.kill()
    })
  } else if (p === '/') {
    res.setHeader('content-type', 'text/html')
    res.end(fs.readFileSync(path.join(dir, 'prooflix-products-film.html'), 'utf8').replace('</body>', () => runner))
  } else if (p === '/muxer.js') res.end(process.env.MUXER ? fs.readFileSync(process.env.MUXER) : '')
  else if (/^\/voice-60\/v\d+\.wav$/.test(p)) res.end(fs.readFileSync(path.join(dir, p)))
  else { res.statusCode = 404; res.end() }
}).listen(0, '127.0.0.1', () => {
  child = spawn(chrome, ['--headless=new', '--no-first-run', `--user-data-dir=${profile}`, `http://127.0.0.1:${server.address().port}/?render`], { stdio: 'ignore' })
})
