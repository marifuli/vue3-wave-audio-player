<template>
  <div part="player" ref="player" class="player" :data-state="status" :data-playing="audio_paused ? 'false' : 'true'"
    :aria-busy="status === 'loading'">
    <button id="play" part="play" ref="play" type="button" v-if="status === 'loading'" disabled
      :aria-label="t('loading')">
      <svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink"
        style="margin: auto; background: rgba(255, 255, 255, 0); display: block; shape-rendering: auto" width="34px"
        height="34px" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid">
        <circle cx="50" cy="50" fill="none" stroke="#858a8d" stroke-width="10" r="35"
          stroke-dasharray="164.93361431346415 56.97787143782138">
          <animateTransform attributeName="transform" type="rotate" repeatCount="indefinite" dur="1s"
            values="0 50 50;360 50 50" keyTimes="0;1"></animateTransform>
        </circle>
      </svg>
    </button>
    <button id="play" part="play" ref="play" type="button" v-else-if="status === 'error' && show_errors" @click="retry"
      :aria-label="t('retry')" :title="t('retry')">
      <svg viewBox="-5 -5 34 34" width="34" height="34" part="button">
        <path
          d="M17.65 6.35A7.958 7.958 0 0 0 12 4c-4.42 0-7.99 3.58-7.99 8s3.57 8 7.99 8c3.73 0 6.84-2.55 7.73-6h-2.08A5.99 5.99 0 0 1 12 18c-3.31 0-6-2.69-6-6s2.69-6 6-6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z">
        </path>
      </svg>
    </button>
    <button id="play" part="play" ref="play" type="button" v-else @click="playPause"
      :aria-label="audio_paused ? t('play') : t('pause')">
      <svg viewBox="0 0 34 34" width="34" height="34" part="button" ref="button">
        <path id="playPathButton" :d="audio_paused ? playPath : pausePath"></path>
      </svg>
    </button>
    <div id="current-time" part="currenttime" ref="currenttime">
      {{ currentTimeText }}
    </div>
    <div id="slider" part="slider" ref="slider">
      <svg id="svg" part="svg" ref="svg" xmlns="http://www.w3.org/2000/svg"
        :viewBox="'0 0 ' + wave_width + ' ' + wave_height" :width="wave_width" :height="wave_height"
        :style="{ visibility: status === 'loading' || (status === 'error' && show_errors) ? 'hidden' : 'visible' }">
        <defs>
          <clipPath :id="clipPathX">
            <rect x="-1" y="-100" :width="wave_width + 2" :height="wave_height + 200">
              <animate id="animationsvgx" ref="animationsvgx" attributeName="x" :values="'-1;' + (wave_width + 2)"
                :dur="animationsvgx_dur" fill="freeze" />
            </rect>
          </clipPath>
          <clipPath :id="clipPathA">
            <rect :x="-1 * (wave_width + 2)" y="-100" :width="wave_width + 2" :height="wave_height + 200">
              <animate id="animationsvg" ref="animationsvg" attributeName="x" :values="animationsvg_val"
                :dur="animationsvg_dur" fill="freeze" />
            </rect>
          </clipPath>
        </defs>
        <path id="path1" ref="path1" stroke-width="2" :d="path1_d" :clip-path="'url(#' + clipPathX + ')'"></path>
        <path id="path2" ref="path2" stroke-width="2" :d="path2_d" :clip-path="'url(#' + clipPathA + ')'"
          :style="{ display: path2_display }"></path>
      </svg>
      <input type="range" part="input" id="seek-slider" ref="seekSlider" min="0" :max="duration || 100" value="0"
        step="any" :disabled="status !== 'ready' || !duration" :style="{
          height: wave_height + 'px'
        }" @input="sliderInput" @change="sliderChange" />
      <div v-if="show_progress && status === 'loading'" class="wap-overlay wap-progress" part="progress" role="progressbar"
        aria-valuemin="0" aria-valuemax="100" :aria-valuenow="progressPercent ?? undefined" :aria-valuetext="progressLabel">
        <div class="wap-progress-label" part="progress-label">{{ progressLabel }}</div>
        <div class="wap-progress-track" part="progress-track">
          <div class="wap-progress-fill" part="progress-bar" :class="{ 'wap-indeterminate': progressPercent === null }"
            :style="progressPercent === null ? undefined : { width: progressPercent + '%' }"></div>
        </div>
      </div>
      <div v-else-if="show_errors && (status === 'error' || notice)" class="wap-overlay"
        :class="status === 'error' ? 'wap-error' : 'wap-notice'" part="error" role="alert"
        :title="error?.serverMessage || error?.message || notice">
        {{ status === 'error' ? error?.message : notice }}
      </div>
    </div>
    <div id="duration" part="duration">{{ durationLabel }}</div>
  </div>

  <audio ref="audio_tag" preload="auto" @ended="onFinish" @abort="$emit('on_abort', $event)"
    @canplay="$emit('on_canplay', $event)" @canplaythrough="$emit('on_canplaythrough', $event)"
    @durationchange="onDurationChange" @emptied="onEmptied" @error="onMediaError"
    @loadeddata="$emit('on_loadeddata', $event)" @loadedmetadata="onMetadata"
    @loadstart="$emit('on_loadstart', $event)" @pause="onPause" @play="onPlay" @playing="onPlaying"
    @progress="$emit('on_progress', $event)" @ratechange="$emit('on_ratechange', $event)"
    @seeked="$emit('on_seeked', $event)" @seeking="$emit('on_seeking', $event)" @stalled="$emit('on_stalled', $event)"
    @suspend="$emit('on_suspend', $event)" @timeupdate="onTimeUpdate"
    @volumechange="$emit('on_volumechange', $event)" @waiting="$emit('waiting', $event)"></audio>
</template>

<script setup lang="ts">
import { ref, computed, watch, nextTick, onMounted, onBeforeMount, onBeforeUnmount } from 'vue'
import { buildLinearPath, waveData, flatWaveData } from '../utils/wave'
import type { PlayerOptions } from '../utils/wave'
import { fetchAudio, decodeForWave, AudioLoadError } from '../utils/loader'
import type { LoadProgress } from '../utils/loader'
import { detectLocale, translate } from '../utils/messages'
import type { MessageKey, Messages } from '../utils/messages'
import { formatTime, formatBytes } from '../utils/format'

/** What `on_error` sends (and what the player shows as its message). */
interface PlayerError {
  /** network | timeout | http | not_audio | empty | decode | media_network | media_decode | media_unsupported */
  type: string
  /** the text the player shows, in the current language */
  message: string
  /** HTTP status, for type "http" and "not_audio" */
  status?: number
  /** the "message" of a JSON answer of the server, if it sent one */
  serverMessage?: string
  /** MediaError code of the audio element, for the media_* types */
  code?: number
  original?: unknown
}

interface Props {
  wave_width?: number
  src?: string
  wave_height?: number
  wave_options?: {
    samples?: number
    width?: number
    height?: number
  }
  wave_animation?: boolean
  wave_type?: string
  load_audio_onmount?: boolean
  disable_seeking?: boolean
  /** show the loading progress bar */
  show_progress?: boolean
  /** show error messages (and the retry button) inside the player */
  show_errors?: boolean
  /** give up when no data arrived for this many ms while downloading (0 = never) */
  load_timeout?: number
  /** with load_audio_onmount=false: start playing as soon as the file is loaded after the first click */
  play_after_load?: boolean
  /** "en" or "de"; by default the language of the browser is used */
  locale?: string
  /** replaces single texts, e.g. { retry: 'Again' } */
  messages?: Messages
}

interface Emits {
  (e: 'tried_to_seek', value: boolean): void
  (e: 'waiting', event: Event): void
  (e: 'on_volumechange', event: Event): void
  (e: 'on_timeupdate', event: Event): void
  (e: 'on_suspend', event: Event): void
  (e: 'on_stalled', event: Event): void
  (e: 'on_seeking', event: Event): void
  (e: 'on_seeked', event: Event): void
  (e: 'on_ratechange', event: Event): void
  (e: 'on_progress', event: Event): void
  (e: 'on_playing', event: Event): void
  (e: 'on_play', event: Event): void
  (e: 'on_pause', event: Event): void
  (e: 'on_loadstart', event: Event): void
  (e: 'on_loadeddata', event: Event): void
  (e: 'on_error', error: PlayerError): void
  (e: 'on_emptied', event: Event): void
  (e: 'on_durationchange', event: Event): void
  (e: 'on_canplaythrough', event: Event): void
  (e: 'on_canplay', event: Event): void
  (e: 'on_abort', event: Event): void
  (e: 'on_loadedmetadata', event: Event): void
  (e: 'on_ended', event: Event): void
  /** the download of the file moves on */
  (e: 'on_loadprogress', progress: LoadProgress): void
  /** the file is downloaded, analysed and ready to play */
  (e: 'on_loaded', info: { duration: number }): void
  /** something went wrong that does not stop the audio (e.g. the waveform could not be drawn) */
  (e: 'on_warning', warning: { type: string; message: string; original?: unknown }): void
}

// Props and Emits
const props = withDefaults(defineProps<Props>(), {
  wave_width: 200,
  src: undefined,
  wave_height: 40,
  wave_options: undefined,
  wave_animation: false,
  wave_type: 'mirror',
  load_audio_onmount: true,
  disable_seeking: false,
  show_progress: true,
  show_errors: true,
  load_timeout: 30000,
  play_after_load: true,
  locale: undefined,
  messages: undefined,
})

const emit = defineEmits<Emits>()

// Refs of the template
const player = ref<HTMLDivElement | null>(null)
const play = ref<HTMLButtonElement | null>(null)
const button = ref<SVGElement | null>(null)
const currenttime = ref<HTMLDivElement | null>(null)
const slider = ref<HTMLDivElement | null>(null)
const svg = ref<SVGSVGElement | null>(null)
const path1 = ref<SVGPathElement | null>(null)
const path2 = ref<SVGPathElement | null>(null)
const animationsvg = ref<SVGAnimateElement | null>(null)
const animationsvgx = ref<SVGAnimateElement | null>(null)
const audio_tag = ref<HTMLAudioElement | null>(null)
const seekSlider = ref<HTMLInputElement | null>(null)

const playPath = "M8.5 8.7c0-1.7 1.2-2.4 2.6-1.5l14.4 8.3c1.4.8 1.4 2.2 0 3l-14.4 8.3c-1.4.8-2.6.2-2.6-1.5V8.7z"
const pausePath = "M9.2 25c0 .5.4 1 .9 1h3.6c.5 0 .9-.4.9-1V9c0-.5-.4-.9-.9-.9h-3.6c-.4-.1-.9.3-.9.9v16zm11-17c-.5 0-1 .4-1 .9V25c0 .5.4 1 1 1h3.6c.5 0 1-.4 1-1V9c0-.5-.4-.9-1-.9 0-.1-3.6-.1-3.6-.1z"

// Where the player is: idle (not loaded yet) -> loading -> ready, or error
const status = ref<'idle' | 'loading' | 'ready' | 'error'>('idle')
const phase = ref<'downloading' | 'decoding'>('downloading')
const progress = ref<LoadProgress | null>(null)
const error = ref<PlayerError | null>(null)
const notice = ref('')

const duration = ref(0)
const currentTimeText = ref('0:00')
const audio_paused = ref(true)
const animationsvg_dur = ref('999s')
const animationsvgx_dur = ref('999s')
const path2_display = ref('block')
const path1_d = ref<string | undefined>(undefined)
const path2_d = ref<string | undefined>(undefined)
const clipPathX = ref('left-to-right-x')
const clipPathA = ref('left-to-right')

// Not reactive: bookkeeping of the loading / animation
let loadToken = 0
let abortController: AbortController | null = null
let objectUrl: string | null = null
let bufferDuration = 0
let raf = 0
let dragging = false
let pendingPlay = false
let noticeTimer: ReturnType<typeof setTimeout> | undefined
let lastSeekWarning = 0

// Texts
const locale = computed(() => detectLocale(props.locale))
const t = (key: MessageKey, params?: Record<string, string | number>) => translate(key, locale.value, props.messages, params)

const animationsvg_val = computed(() => '-' + (props.wave_width + 2) + ';-1')

const progressPercent = computed<number | null>(() => {
  if (phase.value === 'decoding') return 100
  return progress.value?.percent ?? null
})

const progressLabel = computed(() => {
  if (phase.value === 'decoding') return t('preparing')
  const base = t('loading')
  const p = progress.value
  if (!p) return base
  if (p.percent !== null && p.total) return `${base} ${p.percent}% (${formatBytes(p.loaded)} / ${formatBytes(p.total)})`
  return p.loaded > 0 ? `${base} ${formatBytes(p.loaded)}` : base
})

const durationLabel = computed(() => {
  if (status.value === 'loading') {
    return phase.value === 'downloading' && progressPercent.value !== null ? `${progressPercent.value}%` : '…'
  }
  return formatTime(duration.value)
})

onBeforeMount(() => {
  clipPathX.value += '-' + Math.random().toString(36).slice(2)
  clipPathA.value += '-' + Math.random().toString(36).slice(2)
})

onMounted(() => {
  svg.value?.pauseAnimations()
  if (props.load_audio_onmount && props.src) loadAudio()
})

onBeforeUnmount(() => {
  cancelLoad()
  stopRaf()
  if (noticeTimer) clearTimeout(noticeTimer)
  const el = audio_tag.value
  if (el) {
    el.pause()
    el.removeAttribute('src')
  }
  revokeObjectUrl()
})

// A new src loads again. A player that waits for the first click (load_audio_onmount=false) only remembers it.
watch(() => props.src, (newSrc) => {
  if (!newSrc) return
  if (!props.load_audio_onmount && status.value === 'idle') return
  loadAudio()
})

// ---------------------------------------------------------------------------------------------------------------
// Wave and time display
// ---------------------------------------------------------------------------------------------------------------

const buildOptions = (): PlayerOptions => ({
  samples: props.wave_options?.samples || 40,
  type: props.wave_type,
  width: props.wave_options?.width || props.wave_width,
  height: props.wave_options?.height || props.wave_height,
  paths: [{ d: 'V', sy: 0, x: 50, ey: 100 }],
  channel: 0,
  top: 0,
  left: 0,
  animation: props.wave_animation,
  animationframes: 10,
  normalize: true,
  distance: 50,
  length: 100,
  startdeg: 0,
  enddeg: 360,
  invertdeg: false,
  invertpath: false,
})

const drawWave = (buffer: AudioBuffer | null) => {
  const options = buildOptions()
  const path = buildLinearPath(buffer ? waveData(buffer, options) : flatWaveData(options), options)
  if (!props.wave_animation) {
    path1_d.value = path
    path2_d.value = path
  } else {
    animationsvg.value?.setAttribute('values', path)
  }
}

/** The wave "progress" is an SVG animation; this puts it at the given time. */
const syncWave = (time?: number) => {
  const s = svg.value
  if (!s) return
  try {
    s.setCurrentTime(time ?? audio_tag.value?.currentTime ?? 0)
    if (audio_paused.value) s.pauseAnimations()
    else s.unpauseAnimations()
  } catch {
    /* the svg is not ready yet */
  }
}

/** Slider, time text and wave follow the real position of the audio. */
const update = () => {
  const el = audio_tag.value
  if (!el) return
  const time = el.currentTime
  if (seekSlider.value && !dragging) seekSlider.value.value = String(time)
  currentTimeText.value = formatTime(time)
  try {
    svg.value?.setCurrentTime(time)
  } catch {
    /* not ready */
  }
}

/**
 * The length of the audio. It comes from the audio tag; while the tag does not know it (big files, some formats say
 * "Infinity" or NaN until they are fully read) the length of the decoded audio is used. Called again on every
 * durationchange, so a length that arrives late is picked up.
 */
const applyDuration = () => {
  const el = audio_tag.value
  const media = el ? el.duration : NaN
  const known = Number.isFinite(media) && media > 0 ? media : bufferDuration > 0 ? bufferDuration : 0
  duration.value = known
  if (known > 0) {
    animationsvg_dur.value = known + 's'
    if (!props.wave_animation) animationsvgx_dur.value = known + 's'
  }
  // the attributes above reach the DOM on the next tick
  nextTick(() => {
    syncWave()
    update()
  })
}

// Some formats (webm / ogg from a recorder) report Infinity. Seeking far past the end makes the browser compute it.
let probingDuration = false
const resolveInfiniteDuration = () => {
  const el = audio_tag.value
  if (!el || probingDuration || el.duration !== Infinity || bufferDuration > 0) return
  probingDuration = true
  const done = () => {
    el.removeEventListener('timeupdate', done)
    el.currentTime = 0
    probingDuration = false
    applyDuration()
  }
  el.addEventListener('timeupdate', done)
  el.currentTime = 1e101
}

// ---------------------------------------------------------------------------------------------------------------
// Animation loop: only runs while the audio really plays
// ---------------------------------------------------------------------------------------------------------------

const tick = () => {
  raf = 0
  const el = audio_tag.value
  if (!el || el.paused || dragging) return
  update()
  raf = requestAnimationFrame(tick)
}
const startRaf = () => {
  if (!raf) raf = requestAnimationFrame(tick)
}
const stopRaf = () => {
  if (raf) cancelAnimationFrame(raf)
  raf = 0
}

/**
 * Makes the button, the wave and the animation loop follow the real state of the <audio> tag. This is what keeps the
 * player right when something else pauses the audio (another script, a "stop all audio" call, the browser).
 */
const syncState = () => {
  const el = audio_tag.value
  if (!el) return
  const paused = el.paused || el.ended
  audio_paused.value = paused
  if (paused) {
    stopRaf()
    update()
    try {
      svg.value?.pauseAnimations()
    } catch {
      /* not ready */
    }
  } else {
    path2_display.value = 'block'
    try {
      svg.value?.unpauseAnimations()
    } catch {
      /* not ready */
    }
    startRaf()
  }
}

// ---------------------------------------------------------------------------------------------------------------
// Events of the <audio> tag
// ---------------------------------------------------------------------------------------------------------------

const onPlay = (e: Event) => {
  syncState()
  emit('on_play', e)
}
const onPlaying = (e: Event) => {
  syncState()
  emit('on_playing', e)
}
const onPause = (e: Event) => {
  syncState()
  emit('on_pause', e)
}
const onEmptied = (e: Event) => {
  syncState()
  emit('on_emptied', e)
}
const onMetadata = (e: Event) => {
  applyDuration()
  resolveInfiniteDuration()
  emit('on_loadedmetadata', e)
}
const onDurationChange = (e: Event) => {
  applyDuration()
  emit('on_durationchange', e)
}
const onTimeUpdate = (e: Event) => {
  // while the loop is not running (paused, background tab) the display still follows
  if (!raf) update()
  emit('on_timeupdate', e)
}

const onFinish = (e: Event) => {
  const el = audio_tag.value
  audio_paused.value = true
  stopRaf()
  if (el) {
    const end = Number.isFinite(el.duration) && el.duration > 0 ? el.duration : duration.value
    if (seekSlider.value) seekSlider.value.value = String(end)
    currentTimeText.value = formatTime(end)
    try {
      svg.value?.setCurrentTime(end)
      svg.value?.pauseAnimations()
    } catch {
      /* not ready */
    }
  }
  emit('on_ended', e)
}

const fail = (info: PlayerError) => {
  stopRaf()
  const el = audio_tag.value
  if (el && !el.paused) el.pause()
  audio_paused.value = true
  pendingPlay = false
  error.value = info
  notice.value = ''
  status.value = 'error'
  emit('on_error', info)
}

const onMediaError = (e: Event) => {
  const el = audio_tag.value
  // while the player loads it decides itself what an error means; an emptied tag is not an error
  if (!el || status.value === 'loading' || !el.getAttribute('src')) return
  const code = el.error?.code
  if (code === 1) return // MEDIA_ERR_ABORTED: stopped on purpose
  const type: MessageKey = code === 2 ? 'media_network' : code === 3 ? 'media_decode' : 'media_unsupported'
  fail({ type, message: t(type), code, original: e })
}

// ---------------------------------------------------------------------------------------------------------------
// Loading
// ---------------------------------------------------------------------------------------------------------------

const revokeObjectUrl = () => {
  if (objectUrl) URL.revokeObjectURL(objectUrl)
  objectUrl = null
}

const cancelLoad = () => {
  loadToken++
  abortController?.abort()
  abortController = null
}

const showNotice = (text: string) => {
  notice.value = text
  if (noticeTimer) clearTimeout(noticeTimer)
  noticeTimer = setTimeout(() => (notice.value = ''), 6000)
}

/** Waits until the audio tag knows the length (true), or it failed / took too long (false). */
const waitForMetadata = (el: HTMLAudioElement, ms: number) =>
  new Promise<boolean>((resolve) => {
    if (el.readyState >= 1) return resolve(true)
    const finish = (ok: boolean) => {
      clearTimeout(timer)
      el.removeEventListener('loadedmetadata', onOk)
      el.removeEventListener('error', onBad)
      resolve(ok)
    }
    const onOk = () => finish(true)
    const onBad = () => finish(false)
    const timer = setTimeout(() => finish(el.readyState >= 1), ms)
    el.addEventListener('loadedmetadata', onOk)
    el.addEventListener('error', onBad)
  })

const errorFromLoad = (e: unknown): PlayerError => {
  if (e instanceof AudioLoadError) {
    let key: MessageKey = e.type === 'aborted' ? 'unknown' : (e.type as MessageKey)
    if (e.type === 'http') {
      const s = e.status || 0
      key = s === 404 || s === 410 ? 'not_found' : s === 401 || s === 403 ? 'forbidden' : s === 429 ? 'too_many' : s >= 500 ? 'server' : 'http'
    }
    return { type: e.type, message: t(key, { status: e.status ?? '' }), status: e.status, serverMessage: e.serverMessage, original: e.original }
  }
  return { type: 'unknown', message: t('unknown'), original: e }
}

const loadAudio = async (): Promise<boolean> => {
  const src = props.src
  const el = audio_tag.value
  if (!src || !el) return false

  cancelLoad()
  const token = ++loadToken
  const controller = new AbortController()
  abortController = controller
  const stale = () => token !== loadToken

  // back to a clean start
  stopRaf()
  el.pause()
  el.removeAttribute('src')
  el.load()
  revokeObjectUrl()
  status.value = 'loading'
  phase.value = 'downloading'
  progress.value = null
  error.value = null
  notice.value = ''
  duration.value = 0
  bufferDuration = 0
  currentTimeText.value = '0:00'
  audio_paused.value = true
  path1_d.value = undefined
  path2_d.value = undefined
  if (seekSlider.value) seekSlider.value.value = '0'

  try {
    const blob = await fetchAudio(src, {
      signal: controller.signal,
      stallTimeout: props.load_timeout,
      onProgress: (p) => {
        if (stale()) return
        progress.value = p
        emit('on_loadprogress', p)
      },
    })
    if (stale()) return false

    phase.value = 'decoding'
    objectUrl = URL.createObjectURL(blob)
    el.src = objectUrl // the tag reads the length while the wave is analysed below

    let buffer: AudioBuffer | null = null
    try {
      buffer = await decodeForWave(blob)
    } catch (e) {
      if (stale()) return false
      // The wave cannot be made. If the tag still reads the file the audio is playable: show a flat wave.
      const readable = await waitForMetadata(el, 10000)
      if (stale()) return false
      if (!readable) throw new AudioLoadError('decode', 'The audio could not be read', { original: e })
      emit('on_warning', { type: 'wave_failed', message: t('wave_failed'), original: e })
    }
    if (stale()) return false

    bufferDuration = buffer?.duration ?? 0
    drawWave(buffer)
    status.value = 'ready'
    applyDuration()
    resolveInfiniteDuration()
    emit('on_loaded', { duration: duration.value })

    if (pendingPlay) {
      pendingPlay = false
      startPlayback()
    }
    return true
  } catch (e) {
    if (stale() || (e instanceof AudioLoadError && e.type === 'aborted')) return false
    fail(errorFromLoad(e))
    return false
  }
}

const retry = () => {
  pendingPlay = false
  loadAudio()
}

// ---------------------------------------------------------------------------------------------------------------
// Controls
// ---------------------------------------------------------------------------------------------------------------

const handlePlayError = (e: any) => {
  if (e?.name === 'AbortError') return // a pause() or a new load interrupted play()
  if (e?.name === 'NotAllowedError') return showNotice(t('blocked'))
  fail({ type: 'media_unsupported', message: t('media_unsupported'), original: e })
}

const startPlayback = async () => {
  const el = audio_tag.value
  if (!el) return
  try {
    await el.play()
  } catch (e) {
    handlePlayError(e)
  }
}

const playPause = async () => {
  const el = audio_tag.value
  if (!el) return
  if (status.value === 'error') return retry()
  if (status.value === 'idle') {
    if (props.src) {
      pendingPlay = props.play_after_load
      await loadAudio()
    }
    return
  }
  if (status.value !== 'ready') return
  if (el.paused) await startPlayback()
  else el.pause()
}

const pause = () => audio_tag.value?.pause()

const stop = () => {
  const el = audio_tag.value
  if (!el) return
  el.pause()
  if (status.value === 'ready') el.currentTime = 0
  update()
}

const triedToSeek = (value: boolean) => {
  const now = Date.now()
  if (!value && now - lastSeekWarning < 500) return
  lastSeekWarning = now
  emit('tried_to_seek', value)
}

const sliderInput = () => {
  if (!seekSlider.value) return
  if (props.disable_seeking) {
    // the thumb goes straight back; the host is told once in a while
    update()
    triedToSeek(false)
    return
  }
  dragging = true
  stopRaf()
  path2_display.value = 'block'
  const value = parseFloat(seekSlider.value.value)
  currentTimeText.value = formatTime(value)
  try {
    svg.value?.setCurrentTime(value)
  } catch {
    /* not ready */
  }
}

const sliderChange = () => {
  const el = audio_tag.value
  if (!el || !seekSlider.value) return
  dragging = false

  if (props.disable_seeking) {
    update()
    if (!el.paused) startRaf()
    return triedToSeek(false)
  }

  triedToSeek(true)
  const value = parseFloat(seekSlider.value.value)
  if (Number.isFinite(value)) el.currentTime = value
  path2_display.value = 'block'
  update()
  if (!el.paused) startRaf()
}

defineExpose({
  /** starts (loads first when needed) */
  play: playPause,
  pause,
  /** pauses and goes back to 0:00 */
  stop,
  /** loads the file again after an error */
  retry,
  /** the <audio> element */
  audio: audio_tag,
})

export type { Props, Emits, PlayerError }
</script>

<style scoped>
*,
:after,
:before {
  box-sizing: border-box;
  margin: 0;
}

:host {
  display: flex;
}

.player {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

#play {
  background: transparent;
  border: none;
  cursor: pointer;
  padding: 0 0 0 10px;
  margin: 0px;
}

#play svg {
  fill: #858a8d;
  position: relative;
  transition: transform 0.3s;
  top: -0.5px;
}

#play svg:hover {
  transform: scale(1.2);
}

#play svg path {
  stroke-linecap: round;
  stroke-linejoin: round;
  transition: 0.2s;
}

#svg {
  margin: 0 10px;
  overflow: visible;
  stroke-width: 1px;
  fill: none;
}

#path1 {
  stroke: #dadcdd;
  overflow: visible;
  stroke-linecap: round;
}

#path2 {
  stroke: #858a8d;
  overflow: visible;
  stroke-linecap: round;
}

#slider {
  position: relative;
}

#duration,
#current-time {
  position: relative;
  top: -1.1px;
  color: #858a8d;
  margin: 0px 10px;
  font-size: 16px;
  font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
  min-width: 32px;
  font-size: 12px;
}

#seek-slider {
  position: absolute;
  width: 100%;
  left: 0;
}

input[type='range'] {
  -webkit-appearance: none;
  width: 100%;
  background: transparent;
  padding: 0px;
  margin: 0px;
  border: 0px;
}

input[type='range']::-webkit-slider-thumb {
  -webkit-appearance: none;
}

input[type='range']:focus {
  outline: none;
}

input[type='range']::-ms-track {
  width: 100%;
  cursor: pointer;
  background: transparent;
  border-color: transparent;
  color: transparent;
}

input[type='range']::-webkit-slider-thumb {
  -webkit-appearance: none;
  position: relative;
  height: 12.5px;
  width: 12.5px;
  border-radius: 50%;
  background: #4fc3f7;
  cursor: pointer;
  box-shadow: none;
}

input[type='range']::-webkit-slider-thumb {
  transition: transform 0.3s;
}

input[type='range']:active::-webkit-slider-thumb {
  transform: scale(1.5);
}

input[type='range']::-moz-range-thumb {
  height: 12.5px;
  width: 12.5px;
  border-radius: 50%;
  background: #4fc3f7;
  cursor: pointer;
  box-shadow: none;
  border: 0px;
}

input[type='range']:active::-moz-range-thumb {
  transform: scale(1.5);
}

span {
  color: red;
}
#play:disabled {
  cursor: default;
}

#play:disabled svg:hover {
  transform: none;
}

#play:focus-visible,
#seek-slider:focus-visible {
  outline: 2px solid #4fc3f7;
  outline-offset: 2px;
}

#seek-slider:disabled {
  cursor: default;
}

/* nothing to seek while the file loads or failed: no thumb on top of the progress bar / message */
.player[data-state='loading'] #seek-slider,
.player[data-state='error'] #seek-slider {
  visibility: hidden;
}

/* loading progress and messages are drawn over the (still empty) wave */
.wap-overlay {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  justify-content: center;
  padding: 0 10px;
  font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
  font-size: 11px;
  line-height: 1.2;
  color: #858a8d;
  overflow: hidden;
  margin-left: 10px;
}

.wap-overlay.wap-error {
  color: #c0392b;
  overflow-y: auto;
}

.wap-overlay.wap-notice {
  color: #8a6d1d;
}

.wap-progress-label {
  margin-bottom: 4px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  margin-left: 10px;
}

.wap-progress-track {
  position: relative;
  height: 6px;
  border-radius: 3px;
  background: #e3e5e6;
  overflow: hidden;
}

.wap-progress-fill {
  height: 100%;
  border-radius: 3px;
  background: #4fc3f7;
  transition: width 0.2s linear;
}

.wap-progress-fill.wap-indeterminate {
  width: 40%;
  animation: wave-player-indeterminate 1.1s ease-in-out infinite;
}

@keyframes wave-player-indeterminate {
  0% {
    transform: translateX(-100%);
  }
  100% {
    transform: translateX(250%);
  }
}

@media (prefers-reduced-motion: reduce) {
  .wap-progress-fill.wap-indeterminate {
    animation-duration: 3s;
  }
}
</style>