/** 75 -> "1:15", 3725 -> "1:02:05". Unknown / invalid lengths show "0:00" instead of "NaN:NaN". */
export function formatTime(secs: number): string {
  if (!Number.isFinite(secs) || secs < 0) secs = 0
  const total = Math.floor(secs)
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  const seconds = total % 60
  const ss = seconds < 10 ? `0${seconds}` : `${seconds}`
  if (hours > 0) {
    const mm = minutes < 10 ? `0${minutes}` : `${minutes}`
    return `${hours}:${mm}:${ss}`
  }
  return `${minutes}:${ss}`
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB'
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}
