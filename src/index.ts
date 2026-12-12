import Vue3WaveAudioPlayer from './components/Vue3WaveAudioPlayer.vue'
import type { Props, Emits, PlayerError } from './components/Vue3WaveAudioPlayer.vue'

// Optional: allow app.use(Vue3WaveAudioPlayer)
Vue3WaveAudioPlayer.install = (app: any) => {
  app.component(
    Vue3WaveAudioPlayer.name || 'Vue3WaveAudioPlayer',
    Vue3WaveAudioPlayer
  )
}

export default Vue3WaveAudioPlayer
export type { Props as Vue3WaveAudioPlayerProps, Emits as Vue3WaveAudioPlayerEmits, PlayerError as Vue3WaveAudioPlayerError }
