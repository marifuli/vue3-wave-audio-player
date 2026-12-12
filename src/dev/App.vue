<template>
  <!-- One player whose settings come from the address, used by the browser tests: /?single&src=/__gen.wav?seconds=60 -->
  <div v-if="single" style="max-width: 320px; padding: 20px">
    <Vue3WaveAudioPlayer ref="player" :key="reloadKey" v-bind="singleProps" @on_error="log('on_error', $event)"
      @on_warning="log('on_warning', $event)" @on_loaded="log('on_loaded', $event)" @on_ended="log('on_ended')"
      @on_loadprogress="log('on_loadprogress', $event)" @on_play="log('on_play')" @on_pause="log('on_pause')"
      @tried_to_seek="log('tried_to_seek', $event)" />
  </div>

  <!-- Gallery -->
  <div v-else style="max-width: 320px; padding: 20px">
    <h4>Normal</h4>
    <Vue3WaveAudioPlayer :wave_width="250" :wave_height="40" wave_type="mirror" src="hello_world.ogg" />

    <h4>Loads on the first click</h4>
    <Vue3WaveAudioPlayer :wave_width="250" :wave_height="40" :wave_options="{ samples: 50 }" src="hello_world.ogg"
      :load_audio_onmount="false" />

    <h4>Slow download (progress bar)</h4>
    <Vue3WaveAudioPlayer :wave_width="250" :wave_height="40" src="/__slow/hello_world.ogg?kbps=2" />

    <h4>Big file, 33 MB, no seeking</h4>
    <Vue3WaveAudioPlayer :wave_width="250" :wave_height="40" src="/__gen.wav?seconds=750&kbps=6000" disable_seeking />
    <h4>Remote Big file, 33 MB, no seeking</h4>
    <Vue3WaveAudioPlayer :wave_width="250" :wave_height="40" src="https://lernwelt-deutsch.de/storage/quizzes/audios/audio_of_11096_user_18_1796832234_.mp3" disable_seeking />

    <h4>Errors (browser language)</h4>
    <Vue3WaveAudioPlayer :wave_width="250" :wave_height="40" src="/__status/404" />
    <Vue3WaveAudioPlayer :wave_width="250" :wave_height="40" src="/__status/500" locale="de" />
    <Vue3WaveAudioPlayer :wave_width="250" :wave_height="40" src="/__html" />

    <h4>Stops after 100 KB (timeout 4 s)</h4>
    <Vue3WaveAudioPlayer :wave_width="250" :wave_height="40" src="/__gen.wav?seconds=60&stallAfter=100000" :load_timeout="4000" />

    <p style="margin-top: 20px">
      <button type="button" @click="stopAll">Pause every audio on the page</button>
    </p>
  </div>
</template>

<script>
import Vue3WaveAudioPlayer from '../index'

const params = new URLSearchParams(location.search)
const bool = (name, fallback) => (params.has(name) ? params.get(name) !== '0' : fallback)

export default {
  components: { Vue3WaveAudioPlayer },
  data() {
    window.__events = []
    return { single: params.has('single'), reloadKey: 0 }
  },
  computed: {
    singleProps() {
      return {
        src: params.get('src') || undefined,
        wave_width: Number(params.get('width')) || 250,
        wave_height: 40,
        load_audio_onmount: bool('onmount', true),
        disable_seeking: bool('noseek', false),
        show_progress: bool('progress', true),
        show_errors: bool('errors', true),
        play_after_load: bool('playafter', true),
        load_timeout: params.has('timeout') ? Number(params.get('timeout')) : 30000,
        locale: params.get('locale') || undefined,
      }
    },
  },
  methods: {
    log(name, payload) {
      window.__events.push({ name, payload: payload && payload.message ? { type: payload.type, message: payload.message, status: payload.status } : payload })
    },
    stopAll() {
      document.querySelectorAll('audio').forEach((a) => a.pause())
    },
  },
}
</script>
