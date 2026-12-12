import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import cssInjectedByJsPlugin from 'vite-plugin-css-injected-by-js'
import path from 'path'
import fs from 'fs'

// Dev server only (never part of the published package): test files for the demo page in src/dev.
//   /__gen.wav?seconds=300&kbps=2000&stallAfter=1000000  a generated WAV (22.05 kHz, 16 bit), e.g. 750 s = 33 MB
//   /__slow/hello_world.ogg?kbps=20                      a file from src/dev, sent slowly
//   /__status/404                                        any HTTP status, with a JSON message
//   /__html                                              a 200 answer that is not audio
//   kbps = KB per second (default: as fast as possible), stallAfter = bytes after which the server stops sending
function devTestFiles() {
  const chunk = 32 * 1024
  const send = (res, total, makeChunk, kbps, stallAfter) => {
    let sent = 0
    const next = () => {
      if (res.destroyed) return
      if (stallAfter && sent >= stallAfter) return // hangs on purpose, the player's timeout must catch it
      if (sent >= total) return res.end()
      const size = Math.min(chunk, total - sent)
      res.write(makeChunk(sent, size))
      sent += size
      setTimeout(next, kbps ? (size / (kbps * 1024)) * 1000 : 0)
    }
    next()
  }
  return {
    name: 'dev-test-files',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use((req, res, nextMiddleware) => {
        const url = new URL(req.url, 'http://localhost')
        const kbps = Number(url.searchParams.get('kbps')) || 0
        const stallAfter = Number(url.searchParams.get('stallAfter')) || 0

        if (url.pathname === '/__gen.wav') {
          const seconds = Math.max(1, Number(url.searchParams.get('seconds')) || 10)
          const rate = 22050
          const dataSize = seconds * rate * 2
          const header = Buffer.alloc(44)
          header.write('RIFF', 0); header.writeUInt32LE(36 + dataSize, 4); header.write('WAVE', 8)
          header.write('fmt ', 12); header.writeUInt32LE(16, 16); header.writeUInt16LE(1, 20); header.writeUInt16LE(1, 22)
          header.writeUInt32LE(rate, 24); header.writeUInt32LE(rate * 2, 28); header.writeUInt16LE(2, 32); header.writeUInt16LE(16, 34)
          header.write('data', 36); header.writeUInt32LE(dataSize, 40)
          res.writeHead(200, { 'Content-Type': 'audio/wav', 'Content-Length': 44 + dataSize })
          res.write(header)
          return send(res, dataSize, (offset, size) => {
            const out = Buffer.alloc(size)
            for (let i = 0; i < size; i += 2) {
              const t = (offset + i) / 2 / rate
              const envelope = 0.55 + 0.45 * Math.sin((2 * Math.PI * t) / 4)
              out.writeInt16LE(Math.round(Math.sin(2 * Math.PI * (220 + 80 * Math.sin(t / 3)) * t) * envelope * 12000), i)
            }
            return out
          }, kbps, stallAfter)
        }

        if (url.pathname.startsWith('/__slow/')) {
          const file = path.resolve(__dirname, 'src/dev', path.basename(url.pathname))
          if (!fs.existsSync(file)) { res.statusCode = 404; return res.end('not found') }
          const data = fs.readFileSync(file)
          res.writeHead(200, { 'Content-Type': 'audio/ogg', 'Content-Length': data.length })
          return send(res, data.length, (offset, size) => data.subarray(offset, offset + size), kbps, stallAfter)
        }

        if (url.pathname.startsWith('/__status/')) {
          const status = Number(url.pathname.split('/').pop()) || 500
          res.writeHead(status, { 'Content-Type': 'application/json' })
          return res.end(JSON.stringify({ message: `Test answer ${status}` }))
        }

        if (url.pathname === '/__html') {
          res.writeHead(200, { 'Content-Type': 'text/html' })
          return res.end('<html><body>Login</body></html>')
        }
        nextMiddleware()
      })
    },
  }
}

export default defineConfig(({ command }) => ({
  plugins: [
    vue(),
    cssInjectedByJsPlugin(),
    devTestFiles()
  ],
  root: command === 'serve' ? 'src/dev' : process.cwd(),
  build: {
    lib: {
      entry: path.resolve(__dirname, 'src/index.ts'),
      name: 'Vue3WaveAudioPlayer',
      fileName: (format) => `vue3-wave-audio-player.${format}.js`
    },
    rollupOptions: {
      external: ['vue'],
      output: { globals: { vue: 'Vue' } }
    }
  }
}))
