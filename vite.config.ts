import { defineConfig, type PluginOption } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'
import basicSsl from '@vitejs/plugin-basic-ssl'
import { createWriteStream, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { execFile } from 'node:child_process'
import { tmpdir } from 'node:os'
import { join, relative, sep } from 'node:path'

// Default build: one self-contained HTML file (used for the Claude preview and for offline demos).
// `--mode site` build: a normal multi-file site in dist-site/, so large videos in public/videos/ load as separate files.
const env = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env ?? {}

// Cuts 30 s from the middle of a clip (720p) and keeps the result under 24 MB (Cloudflare limit: 25 MB per file).
const run = (cmd: string, args: string[]) => new Promise<string>((ok, ko) => execFile(cmd, args, { maxBuffer: 20_000_000 }, (e, out) => (e ? ko(e) : ok(String(out)))))
async function prepareClip(src: string, out: string) {
  const dur = parseFloat(await run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', src]))
  if (!dur) throw new Error('This file is not a readable video')
  const len = Math.min(30, dur)
  for (const crf of ['28', '32', '36']) {
    await run('ffmpeg', ['-v', 'error', '-y', '-ss', ((dur - len) / 2).toFixed(2), '-i', src, '-t', len.toFixed(2), '-vf', 'fps=30,scale=-2:720,format=yuv420p', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', crf, '-maxrate', '1600k', '-bufsize', '3200k', '-c:a', 'aac', '-b:a', '96k', '-movflags', '+faststart', out])
    if (statSync(out).size <= 24 * 1048576) return { seconds: Math.round(len), mb: Math.round((statSync(out).size / 1048576) * 10) / 10 }
  }
  rmSync(out, { force: true })
  throw new Error('Still over 24 MB after compression')
}

// Dev only: lets the Library page list the clips in public/videos/ and save public/videos/library.json. Answers this computer only.
function videoLibraryApi(): PluginOption {
  const root = 'public/videos'
  const walk = (d: string): string[] => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? walk(p) : [p] })
  return {
    name: 'valmart-video-library',
    configureServer(server) {
      server.middlewares.use('/__lib', (req, res) => {
        const ip = req.socket.remoteAddress ?? ''
        const send = (code: number, body: unknown) => { res.statusCode = code; res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(body)) }
        if (!/^(::1|127\.0\.0\.1|::ffff:127\.0\.0\.1)$/.test(ip)) return send(403, { error: 'Only from this computer' })
        if (req.method === 'GET' && (req.url ?? '').startsWith('/files')) {
          const files = existsSync(root) ? walk(root).filter((f) => /\.(mp4|webm|mov|m4v)$/i.test(f)).map((f) => ({ file: relative(root, f).split(sep).join('/'), mb: Math.round((statSync(f).size / 1048576) * 10) / 10 })) : []
          return send(200, { files })
        }
        if (req.method === 'POST' && (req.url ?? '').startsWith('/save')) {
          let body = ''
          req.on('data', (c) => { body += c; if (body.length > 2_000_000) req.destroy() })
          req.on('end', () => {
            try { const j = JSON.parse(body); writeFileSync(join(root, 'library.json'), JSON.stringify(j, null, 2) + '\n'); send(200, { ok: true }) }
            catch { send(400, { error: 'Invalid data' }) }
          })
          return
        }
        // Temporary upload page: receives one video, cuts and compresses it into public/videos/uploads/.
        if (req.method === 'POST' && (req.url ?? '').startsWith('/upload')) {
          const origin = req.headers.origin
          if (origin && new URL(origin).host !== req.headers.host) return send(403, { error: 'Wrong origin' })
          const given = new URL(req.url ?? '', 'http://x').searchParams.get('name') ?? 'clip'
          const base = given.replace(/\.[^.]+$/, '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'clip'
          const dir = join(root, 'uploads')
          mkdirSync(dir, { recursive: true })
          let name = base
          for (let n = 2; existsSync(join(dir, `${name}.mp4`)); n++) name = `${base}-${n}`
          const tmp = join(tmpdir(), `valmart-${Date.now()}-${name}`)
          const ws = createWriteStream(tmp)
          req.pipe(ws)
          ws.on('finish', () => {
            prepareClip(tmp, join(dir, `${name}.mp4`))
              .then((r) => send(200, { file: `uploads/${name}.mp4`, ...r }))
              .catch((e: Error) => send(400, { error: /ENOENT/.test(e.message) ? 'ffmpeg is not installed' : e.message.slice(0, 160) }))
              .finally(() => rmSync(tmp, { force: true }))
          })
          return
        }
        send(404, { error: 'Not found' })
      })
    },
  }
}

export default defineConfig(({ mode, command }) => {
  const site = mode === 'site'
  const serve = command === 'serve'
  const plugins: PluginOption[] = site ? [react()] : [react(), viteSingleFile()]
  // `npm run dev:https`: a local certificate, so a phone on the same Wi-Fi may use its camera (browsers require https).
  if (serve && env.VALMART_HTTPS) plugins.push(basicSsl())
  if (serve) plugins.push(videoLibraryApi())
  return {
    base: './',
    publicDir: env.VALMART_NO_PUBLIC ? false : 'public',
    plugins,
    server: serve
      ? { host: true, proxy: { '/api': { target: 'http://127.0.0.1:8787', changeOrigin: true, rewrite: (p: string) => p.replace(/^\/api/, '') } } }
      : undefined,
    build: site
      ? { outDir: 'dist-site', chunkSizeWarningLimit: 4000 }
      : { assetsInlineLimit: 100_000_000, chunkSizeWarningLimit: 4000 },
  }
})
