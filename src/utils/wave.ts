// Wave drawing: turns decoded audio into the SVG path of the waveform.

export interface PathConfig {
  d: string
  sx?: number
  sy?: number
  x?: number
  y?: number
  ex?: number
  ey?: number
  sr?: number
  er?: number
  r?: number
  rx?: number
  ry?: number
  angle?: number
  arc?: number
  sweep?: number
  sdeg?: number
  edeg?: number
  deg?: number
  minshow?: number
  maxshow?: number
  normalize?: boolean
}

export interface PlayerOptions {
  samples: number
  type: string | null
  width: number | null
  height: number | null
  paths: PathConfig[]
  channel: number
  top: number
  left: number
  animation: boolean
  animationframes: number
  normalize: boolean
  distance: number
  length: number
  startdeg: number
  enddeg: number
  invertdeg: boolean
  invertpath: boolean
}


export const buildLinearPath = (normalizeData: number[][], options: PlayerOptions): string => {
  let {
    samples = 40,
    height = 100,
    width = 800,
    top = 0,
    left = 0,
    type = 'steps',
    paths = [{ d: 'Q', sx: 0, sy: 0, x: 50, y: 100, ex: 100, ey: 0 }],
  } = options
  if (!height) height = 100
  if (!width) width = 800
  if (!samples || samples < 1) samples = 1

  let path = ''

  const fixHeight = type != 'bars' ? (height + top * 2) / 2 : height + top
  const fixWidth = width / samples
  const pathslength = paths.length
  const fixpathslength = type == 'mirror' ? pathslength * 2 : pathslength

  const normalizeDataLength = normalizeData.length

  for (let f = 0; f < normalizeDataLength; f++) {
    if (f > 0) {
      const pathlength = path.length
      const lastvalue = path.charAt(pathlength - 1)
      if (lastvalue == ';' || pathlength === 0) {
        path += ' M 0 0 ;'
      } else {
        path += ';'
      }
    }

    let last_pos_x = -9999
    let last_pos_y = -9999

    for (let i = 0; i < samples; i++) {
      const positive = type != 'bars' ? (i % 2 ? 1 : -1) : 1
      let mirror = 1
      for (let j = 0; j < fixpathslength; j++) {
        let k = j
        if (j >= pathslength) {
          k = j - pathslength
          mirror = -1
        }
        paths[k].minshow = paths[k].minshow ?? 0
        paths[k].maxshow = paths[k].maxshow ?? 1
        paths[k].normalize = paths[k].normalize ?? false
        const normalizeDataValue = paths[k].normalize ? 1 : normalizeData[f][i]
        if (
          paths[k].minshow! <= normalizeData[f][i] &&
          paths[k].maxshow! >= normalizeData[f][i]
        ) {
          switch (paths[k].d) {
            case 'L': {
              const pos_x = i * fixWidth + (fixWidth * (paths[k].sx || 0)) / 100 + left
              const pos_y =
                fixHeight +
                (normalizeDataValue * (paths[k].sy || 0) / 100) *
                (type != 'bars' ? height / 2 : height) *
                -positive *
                mirror

              const end_pos_x =
                i * fixWidth + (fixWidth * (paths[k].ex || 0)) / 100 + left
              const end_pos_y =
                fixHeight +
                (normalizeDataValue * (paths[k].ey || 0) / 100) *
                (type != 'bars' ? height / 2 : height) *
                -positive *
                mirror

              if (pos_x !== last_pos_x || pos_y !== last_pos_y) {
                path += `M ${pos_x} ${pos_y} `
              }

              path += `L ${end_pos_x} ${end_pos_y} `

              last_pos_x = end_pos_x
              last_pos_y = end_pos_y
              break
            }

            case 'H': {
              const pos_x = i * fixWidth + (fixWidth * (paths[k].sx || 0)) / 100 + left
              const pos_y =
                fixHeight +
                (normalizeDataValue * (paths[k].y || 0) / 100) *
                (type != 'bars' ? height / 2 : height) *
                -positive *
                mirror

              const end_pos_x =
                i * fixWidth + (fixWidth * (paths[k].ex || 0)) / 100 + left
              const end_pos_y = pos_y

              if (pos_x !== last_pos_x || pos_y !== last_pos_y) {
                path += `M ${pos_x} ${pos_y} `
              }

              path += `H ${end_pos_x} `

              last_pos_x = end_pos_x
              last_pos_y = end_pos_y
              break
            }

            case 'V': {
              const pos_x = i * fixWidth + (fixWidth * (paths[k].x || 0)) / 100 + left
              const pos_y =
                fixHeight +
                (normalizeDataValue * (paths[k].sy || 0) / 100) *
                (type != 'bars' ? height / 2 : height) *
                -positive *
                mirror

              const end_pos_x = pos_x
              const end_pos_y =
                fixHeight +
                (normalizeDataValue * (paths[k].ey || 0) / 100) *
                (type != 'bars' ? height / 2 : height) *
                -positive *
                mirror

              if (pos_x !== last_pos_x || pos_y !== last_pos_y) {
                path += `M ${pos_x} ${pos_y} `
              }

              path += `V ${end_pos_y} `

              last_pos_x = end_pos_x
              last_pos_y = end_pos_y
              break
            }

            case 'C': {
              const pos_x = i * fixWidth + (fixWidth * (paths[k].sx || 0)) / 100 + left
              const pos_y = fixHeight - (fixHeight * (paths[k].sy || 0)) / 100 * positive

              const center_pos_x =
                i * fixWidth + (fixWidth * (paths[k].x || 0)) / 100 + left
              const center_pos_y =
                fixHeight +
                (normalizeDataValue * (paths[k].y || 0) / 100) *
                (type != 'bars' ? height : height * 2) *
                -positive *
                mirror

              const end_pos_x =
                i * fixWidth + (fixWidth * (paths[k].ex || 0)) / 100 + left
              const end_pos_y = fixHeight - (fixHeight * (paths[k].ey || 0)) / 100 * positive

              if (pos_x !== last_pos_x || pos_y !== last_pos_y) {
                path += `M ${pos_x} ${pos_y} `
              }

              path += `C ${pos_x} ${pos_y} ${center_pos_x} ${center_pos_y} ${end_pos_x} ${end_pos_y} `

              last_pos_x = end_pos_x
              last_pos_y = end_pos_y
              break
            }

            case 'Q': {
              const pos_x = i * fixWidth + (fixWidth * (paths[k].sx || 0)) / 100 + left
              const pos_y =
                fixHeight +
                (normalizeDataValue * (paths[k].sy || 0) / 100) *
                (type != 'bars' ? height / 2 : height) *
                -positive *
                mirror

              const center_pos_x =
                i * fixWidth + (fixWidth * (paths[k].x || 0)) / 100 + left
              const center_pos_y =
                fixHeight +
                (normalizeDataValue * (paths[k].y || 0) / 100) *
                (type != 'bars' ? height : height * 2) *
                -positive *
                mirror

              const end_pos_x =
                i * fixWidth + (fixWidth * (paths[k].ex || 0)) / 100 + left
              const end_pos_y =
                fixHeight +
                (normalizeDataValue * (paths[k].ey || 0) / 100) *
                (type != 'bars' ? height / 2 : height) *
                -positive *
                mirror

              if (pos_x !== last_pos_x || pos_y !== last_pos_y) {
                path += `M ${pos_x} ${pos_y} `
              }

              path += `Q ${center_pos_x} ${center_pos_y} ${end_pos_x} ${end_pos_y} `

              last_pos_x = end_pos_x
              last_pos_y = end_pos_y
              break
            }

            case 'A': {
              const pos_x = i * fixWidth + (fixWidth * (paths[k].sx || 0)) / 100 + left
              const pos_y =
                fixHeight +
                (normalizeDataValue * (paths[k].sy || 0) / 100) *
                (type != 'bars' ? height / 2 : height) *
                -positive *
                mirror

              const end_pos_x =
                i * fixWidth + (fixWidth * (paths[k].ex || 0)) / 100 + left
              const end_pos_y =
                fixHeight +
                (normalizeDataValue * (paths[k].ey || 0) / 100) *
                (type != 'bars' ? height / 2 : height) *
                -positive *
                mirror

              if (pos_x !== last_pos_x || pos_y !== last_pos_y) {
                path += `M ${pos_x} ${pos_y} `
              }
              const rx = (paths[k].rx || 0) * fixWidth / 100
              const ry = (paths[k].ry || 0) * fixWidth / 100
              let sweep = paths[k].sweep || 0
              if (positive == -1) {
                if (sweep == 1) {
                  sweep = 0
                } else {
                  sweep = 1
                }
              }
              if (mirror == -1) {
                if (sweep == 1) {
                  sweep = 0
                } else {
                  sweep = 1
                }
              }
              path += `A ${rx} ${ry} ${paths[k].angle || 0} ${paths[k].arc || 0} ${sweep} ${end_pos_x} ${end_pos_y} `

              last_pos_x = end_pos_x
              last_pos_y = end_pos_y
              break
            }

            case 'Z':
              path += 'Z '
              break

            default:
              break
          }
        }
      }
    }
  }
  return path
}


/**
 * Peaks of a decoded buffer, one list per animation frame, already normalized (0..1).
 * Long buffers are sampled with a stride, so a one hour file does not block the page.
 */
export const waveData = (audioBuffer: AudioBuffer, options: PlayerOptions): number[][] => {
  const channel = Math.min(Math.max(options.channel || 0, 0), Math.max(audioBuffer.numberOfChannels - 1, 0))
  const samples = Math.max(1, options.samples || 40)
  const framesData = getFramesData(audioBuffer, channel, options.animation, options.animationframes)
  const filteredData = getFilterData(framesData, samples)
  return options.normalize ? getNormalizeData(filteredData) : filteredData
}

/** A calm flat wave, used when the audio could not be analysed but still plays. */
export const flatWaveData = (options: PlayerOptions): number[][] => {
  const samples = Math.max(1, options.samples || 40)
  return [Array.from({ length: samples }, () => 0.08)]
}

const getFramesData = (
  audioBuffer: AudioBuffer,
  channel: number,
  animation: boolean,
  animationframes: number
): Float32Array[] => {
  const rawData = audioBuffer.getChannelData(channel)
  const framesData: Float32Array[] = []

  if (animation) {
    const frames = Math.max(1, Math.floor(audioBuffer.sampleRate / Math.max(1, animationframes)))
    for (let index = 0; index < rawData.length; index += frames) {
      framesData.push(rawData.subarray(index, index + frames))
    }
  } else {
    framesData.push(rawData)
  }

  return framesData
}

const getFilterData = (framesData: Float32Array[], samples: number): number[][] => {
  const filteredData: number[][] = []

  for (const frame of framesData) {
    const blockSize = Math.max(1, Math.floor(frame.length / samples))
    // look at ~512 values per block at most: enough for a wave, and fast for very long files
    const step = Math.max(1, Math.floor(blockSize / 512))
    const block: number[] = []

    for (let i = 0; i < samples; i++) {
      const blockStart = blockSize * i
      let sum = 0
      let count = 0
      for (let j = 0; j < blockSize; j += step) {
        const value = frame[blockStart + j]
        if (value === undefined) break
        sum += Math.abs(value)
        count++
      }
      block.push(count ? sum / count : 0)
    }

    filteredData.push(block)
  }

  return filteredData
}

const getNormalizeData = (filteredData: number[][]): number[][] => {
  let peak = 0
  for (const block of filteredData) {
    for (const value of block) {
      if (value > peak) peak = value
    }
  }
  // silence: nothing to scale (dividing by 0 would turn the whole wave into NaN)
  const multiplier = peak > 0 ? 1 / peak : 1
  return filteredData.map((block) => block.map((n) => n * multiplier))
}
