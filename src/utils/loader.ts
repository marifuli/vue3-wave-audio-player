// Downloads the audio with progress and decodes it for the waveform. Every failure is an AudioLoadError with a `type`
// the player turns into a message.

export type LoadErrorType = 'network' | 'timeout' | 'http' | 'not_audio' | 'empty' | 'decode' | 'aborted'

export class AudioLoadError extends Error {
  type: LoadErrorType
  status?: number
  serverMessage?: string
  original?: unknown

  constructor(type: LoadErrorType, message: string, extra: { status?: number; serverMessage?: string; original?: unknown } = {}) {
    super(message)
    this.name = 'AudioLoadError'
    this.type = type
    this.status = extra.status
    this.serverMessage = extra.serverMessage
    this.original = extra.original
  }
}

export interface LoadProgress {
  loaded: number
  /** Content-Length, or null when the server did not send it */
  total: number | null
  /** 0..99 while downloading (100 is reported by the player when the file is complete), null when the size is unknown */
  percent: number | null
}

export interface FetchOptions {
  signal?: AbortSignal
  /** ms without a single new byte before the download is given up (0 = never) */
  stallTimeout?: number
  onProgress?: (progress: LoadProgress) => void
}

// Error pages come back as text / json / html; a real file never does.
const NOT_AUDIO = /^(text\/|application\/(json|xhtml|xml|problem))/i

/** The "message" an API put into a JSON body (e.g. "You reached your maximum playbacks"), if there is one. */
async function readServerMessage(res: Response): Promise<string | undefined> {
  try {
    const text = (await res.text()).slice(0, 4000)
    try {
      const json = JSON.parse(text)
      const message = json?.message ?? json?.error
      return typeof message === 'string' ? message : undefined
    } catch {
      return undefined
    }
  } catch {
    return undefined
  }
}

export async function fetchAudio(url: string, options: FetchOptions = {}): Promise<Blob> {
  const controller = new AbortController()
  let timedOut = false
  let stallTimer: ReturnType<typeof setTimeout> | undefined

  const arm = () => {
    if (stallTimer) clearTimeout(stallTimer)
    if (options.stallTimeout && options.stallTimeout > 0) {
      stallTimer = setTimeout(() => {
        timedOut = true
        controller.abort()
      }, options.stallTimeout)
    }
  }
  const onExternalAbort = () => controller.abort()
  if (options.signal) {
    if (options.signal.aborted) throw new AudioLoadError('aborted', 'Loading was cancelled')
    options.signal.addEventListener('abort', onExternalAbort)
  }

  const fail = (original: unknown): never => {
    if (options.signal?.aborted) throw new AudioLoadError('aborted', 'Loading was cancelled', { original })
    if (timedOut) throw new AudioLoadError('timeout', 'No data received for too long', { original })
    throw new AudioLoadError('network', 'The audio could not be downloaded', { original })
  }

  try {
    arm()
    let res: Response
    try {
      res = await fetch(url, { signal: controller.signal })
    } catch (e) {
      return fail(e)
    }

    if (!res.ok) {
      const serverMessage = await readServerMessage(res)
      throw new AudioLoadError('http', `HTTP ${res.status}`, { status: res.status, serverMessage })
    }

    const contentType = res.headers.get('Content-Type') || ''
    if (NOT_AUDIO.test(contentType)) {
      const serverMessage = await readServerMessage(res)
      throw new AudioLoadError('not_audio', `Unexpected content type: ${contentType}`, { status: res.status, serverMessage })
    }

    const length = Number(res.headers.get('Content-Length'))
    const total = Number.isFinite(length) && length > 0 ? length : null
    const report = (loaded: number) => {
      options.onProgress?.({
        loaded,
        total,
        // compressed responses report more bytes than Content-Length: never show 100% before the file is complete
        percent: total ? Math.min(99, Math.floor((loaded / total) * 100)) : null,
      })
    }

    let blob: Blob
    if (res.body && typeof res.body.getReader === 'function') {
      const reader = res.body.getReader()
      const chunks: Uint8Array[] = []
      let loaded = 0
      report(0)
      try {
        for (;;) {
          const { done, value } = await reader.read()
          if (done) break
          if (value) {
            chunks.push(value)
            loaded += value.byteLength
            arm()
            report(loaded)
          }
        }
      } catch (e) {
        return fail(e)
      }
      blob = new Blob(chunks as BlobPart[], { type: contentType })
    } else {
      // very old browsers: no streaming, so no progress
      try {
        blob = await res.blob()
      } catch (e) {
        return fail(e)
      }
    }

    if (blob.size === 0) throw new AudioLoadError('empty', 'The audio file is empty')
    return blob
  } finally {
    if (stallTimer) clearTimeout(stallTimer)
    options.signal?.removeEventListener('abort', onExternalAbort)
  }
}

/**
 * Decodes the audio only to draw the waveform and to know the exact length. A small offline context at 8 kHz is used:
 * the wave does not need more, and a long file takes about 5x less memory than at 44.1 kHz. It also does not count
 * against the browser's limit of live AudioContexts and does not need a user gesture.
 */
export async function decodeForWave(blob: Blob): Promise<AudioBuffer> {
  const arrayBuffer = await blob.arrayBuffer()
  const w = window as any
  const Offline = w.OfflineAudioContext || w.webkitOfflineAudioContext
  const Live = w.AudioContext || w.webkitAudioContext

  let ctx: any
  let closable = false
  if (Offline) {
    try {
      ctx = new Offline(1, 1, 8000)
    } catch {
      ctx = undefined
    }
  }
  if (!ctx && Live) {
    ctx = new Live()
    closable = true
  }
  if (!ctx) throw new AudioLoadError('decode', 'Web Audio is not available')

  try {
    return await new Promise<AudioBuffer>((resolve, reject) => {
      // callbacks AND promise: older Safari only knows the callback form
      const result = ctx.decodeAudioData(arrayBuffer, resolve, reject)
      if (result && typeof result.catch === 'function') result.catch(reject)
    })
  } catch (e) {
    throw new AudioLoadError('decode', 'The audio could not be decoded', { original: e })
  } finally {
    if (closable && typeof ctx.close === 'function') ctx.close().catch(() => {})
  }
}
