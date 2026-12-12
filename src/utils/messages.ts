// Texts the player shows (loading, errors). English and German are built in; the language comes from the browser
// unless the `locale` prop says otherwise, and any text can be replaced with the `messages` prop.

export type Locale = 'en' | 'de'

export type MessageKey =
  | 'loading'
  | 'preparing'
  | 'network'
  | 'timeout'
  | 'not_found'
  | 'forbidden'
  | 'too_many'
  | 'server'
  | 'http'
  | 'not_audio'
  | 'empty'
  | 'decode'
  | 'wave_failed'
  | 'media_network'
  | 'media_decode'
  | 'media_unsupported'
  | 'blocked'
  | 'unknown'
  | 'retry'
  | 'play'
  | 'pause'

export type Messages = Partial<Record<MessageKey, string>>

const en: Record<MessageKey, string> = {
  loading: 'Loading audio…',
  preparing: 'Preparing audio…',
  network: 'The audio could not be downloaded. Please check your connection and try again.',
  timeout: 'Loading the audio takes too long. Please try again.',
  not_found: 'The audio file was not found (:status).',
  forbidden: 'You are not allowed to open this audio file (:status).',
  too_many: 'Too many requests. Please wait a moment and try again.',
  server: 'The server reported an error (:status). Please try again later.',
  http: 'The audio could not be loaded (error :status).',
  not_audio: 'The server did not send an audio file.',
  empty: 'The audio file is empty.',
  decode: 'This audio file cannot be read. The format may not be supported.',
  wave_failed: 'The waveform could not be created. The audio still plays.',
  media_network: 'A network error stopped the audio.',
  media_decode: 'The audio file is damaged or not supported.',
  media_unsupported: 'This browser does not support the audio format.',
  blocked: 'The browser blocked the playback. Press play again.',
  unknown: 'The audio could not be loaded.',
  retry: 'Try again',
  play: 'Play',
  pause: 'Pause',
}

const de: Record<MessageKey, string> = {
  loading: 'Audio wird geladen…',
  preparing: 'Audio wird vorbereitet…',
  network: 'Die Audiodatei konnte nicht geladen werden. Bitte prüfe deine Internetverbindung und versuche es erneut.',
  timeout: 'Das Laden der Audiodatei dauert zu lange. Bitte versuche es erneut.',
  not_found: 'Die Audiodatei wurde nicht gefunden (:status).',
  forbidden: 'Du hast keinen Zugriff auf diese Audiodatei (:status).',
  too_many: 'Zu viele Anfragen. Bitte warte einen Moment und versuche es erneut.',
  server: 'Der Server hat einen Fehler gemeldet (:status). Bitte versuche es später erneut.',
  http: 'Die Audiodatei konnte nicht geladen werden (Fehler :status).',
  not_audio: 'Der Server hat keine Audiodatei gesendet.',
  empty: 'Die Audiodatei ist leer.',
  decode: 'Diese Audiodatei kann nicht gelesen werden. Das Format wird möglicherweise nicht unterstützt.',
  wave_failed: 'Die Wellenform konnte nicht erstellt werden. Das Audio wird trotzdem abgespielt.',
  media_network: 'Ein Netzwerkfehler hat das Audio unterbrochen.',
  media_decode: 'Die Audiodatei ist beschädigt oder wird nicht unterstützt.',
  media_unsupported: 'Dieser Browser unterstützt das Audioformat nicht.',
  blocked: 'Der Browser hat die Wiedergabe blockiert. Drücke erneut auf Play.',
  unknown: 'Das Audio konnte nicht geladen werden.',
  retry: 'Erneut versuchen',
  play: 'Abspielen',
  pause: 'Pause',
}

const catalog: Record<Locale, Record<MessageKey, string>> = { en, de }

/**
 * The language of the page (`window.app_language`, if the host app sets it) wins, then the `locale` prop, then the
 * browser's languages in order. Only "en" and "de" exist: anything else (e.g. "fr", "de-DE" is fine) is skipped and
 * English is the fallback.
 */
export function detectLocale(preferred?: string | null): Locale {
  const candidates: string[] = []
  const host = typeof window !== 'undefined' ? (window as unknown as { app_language?: unknown }).app_language : undefined
  if (host) candidates.push(String(host))
  if (preferred) candidates.push(preferred)
  if (typeof navigator !== 'undefined') {
    if (Array.isArray(navigator.languages)) candidates.push(...navigator.languages)
    if (navigator.language) candidates.push(navigator.language)
  }
  for (const candidate of candidates) {
    const code = String(candidate).toLowerCase().slice(0, 2)
    if (code === 'de') return 'de'
    if (code === 'en') return 'en'
  }
  return 'en'
}

export function translate(key: MessageKey, locale: Locale, overrides?: Messages, params: Record<string, string | number> = {}): string {
  let text = overrides?.[key] ?? catalog[locale][key] ?? catalog.en[key] ?? key
  for (const name of Object.keys(params)) {
    text = text.split(':' + name).join(String(params[name]))
  }
  return text
}
