# Vue 3 wave-audio-player

![Image demo](https://github.com/marifuli/vue3-wave-audio-player/raw/master/preview.png)

## NPM install :
```
npm i vue3-wave-audio-player
```

### Import ans use: 
```
<template>
  <div style="max-width: 250px">
    <Vue3WaveAudioPlayer
      :wave_width="250"
      :wave_height="40"
      wave_type="mirror"
      src="/samples/file.mp3"
    />  
    <!-- optional wave_options -->
    <Vue3WaveAudioPlayer
      :wave_width="250"
      :wave_height="40"
      :wave_options='{"samples":50}' 
      src="/samples/file.mp3"
      :load_audio_onmount="false"
    />  
    <Vue3WaveAudioPlayer
      :wave_width="250"
      :wave_height="40"
      :wave_options='{"samples":40,"type":"steps","width":192,"height":40}'
      src="/samples/file.mp3"
    />   
  </div>
</template>
<script>
import Vue3WaveAudioPlayer from 'vue3-wave-audio-player'

export default {
  name: 'App',
  components: {
    Vue3WaveAudioPlayer
  },
}
</script>
```
### Attributes
Name | Required | Type | Description
--- | --- | --- | --- 
src | True | audio file | Source path to audio file
wave_width | True | Integer | Width of the Waves. (Not responsive, Also remember that the buttons and the timing strings will take extra ~250px. For example, if(container === 500px) => wave_width = 500 - 250 = 250  )
wave_height | True | Integer | Height of the waves (Not Responsive)
wave_type | False | String | Type of wave. (Not working yet)
wave_options | False | Object | Set settings for the waves (Not working yet)
load_audio_onmount | False | Boolean | Load the path and audio data on mounted
disable_seeking | False | Boolean | Disable time seeking
show_progress | False | Boolean | Show the loading progress bar (default `true`)
show_errors | False | Boolean | Show error messages and the retry button inside the player (default `true`)
load_timeout | False | Integer | Give up when no data arrived for this many ms while downloading (default `30000`, `0` = never)
play_after_load | False | Boolean | With `load_audio_onmount=false`: start playing right after the first click has loaded the file (default `true`)
locale | False | String | `en` or `de`. By default the language of the browser is used (English if it is neither)
messages | False | Object | Replace single texts, e.g. `{ retry: 'Again' }`. Keys: `loading`, `preparing`, `network`, `timeout`, `not_found`, `forbidden`, `too_many`, `server`, `http`, `not_audio`, `empty`, `decode`, `wave_failed`, `media_network`, `media_decode`, `media_unsupported`, `blocked`, `unknown`, `retry`, `play`, `pause`. `:status` is replaced by the HTTP status.

### Loading, errors and big files
* The file is downloaded as a stream: a progress bar with the percentage and size is shown (an animated bar when the server sends no `Content-Length`).
* A failed load shows a clear message (no connection, not found, no access, too many requests, server error, the server did not send audio, empty file, unreadable file, stalled download) in English or German, and the play button turns into a retry button.
* The length of the audio is taken from the audio tag and updated on every `durationchange`; while the tag does not know it (long files, some formats report `Infinity`) the length of the decoded audio is used. A file whose waveform cannot be made still plays, with a flat wave (`on_warning`).
* The waveform is made with a small 8 kHz offline decoder: about 5x less memory than before for long files, and no `AudioContext` is left open.
* The button, the time and the wave always follow the real state of the audio: if something else pauses it (another script, `document.querySelectorAll('audio').forEach(a => a.pause())`, the browser) the player shows it.
* Everything is cleaned up when the player goes away (download cancelled, object URL released, animation stopped).

### Methods
Available through a template `ref`:
Name | Description
--- | ---
play() | Start (loads the file first when it is not loaded yet)
pause() | Pause
stop() | Pause and go back to 0:00
retry() | Load the file again after an error
audio | The `<audio>` element

### Styling
Parts: `player`, `play`, `button`, `currenttime`, `slider`, `svg`, `input`, `duration`, `progress`, `progress-label`, `progress-track`, `progress-bar`, `error`. The element `.player` has `data-state` (`idle`, `loading`, `ready`, `error`) and `data-playing` (`true` / `false`).

### Events
I have added all the events that html has in the audio tag with a "on_" prefix.
Additional events:
Name | Required | Type | Return | Description
--- | --- | --- | --- | ---  
tried_to_seek | False | Func  | Boolean | Triggered when user try to seek time
```
// Example 
<Vue3WaveAudioPlayer
:wave_width="250"
:wave_height="40"
src="/samples/file.mp3"

@on_error="onError"
@on_ended="customCallback" // ... many more
/> 
```
New events:
Name | Return | Description
--- | --- | ---
on_loadprogress | `{ loaded, total, percent }` | The download moves on (`total` / `percent` are `null` when the size is unknown)
on_loaded | `{ duration }` | Downloaded, analysed and ready to play
on_warning | `{ type, message }` | Something small went wrong that does not stop the audio (`wave_failed`)
on_error | `{ type, message, status?, serverMessage?, code? }` | Loading or playing failed. `type`: `network`, `timeout`, `http`, `not_audio`, `empty`, `decode`, `media_network`, `media_decode`, `media_unsupported`. `message` is the text the player shows. **Changed:** this used to be the raw DOM event / error of the browser. `serverMessage` is the `message` of a JSON answer of the server, if there was one.

Check [MDN Doc](https://developer.mozilla.org/en-US/docs/Web/HTML/Element/audio) for all the events.

### Report bug or Suggestion
please send a mail at imdarif122@mail.com or contact@arifdev.com. 
You can also open any issue in the [GitHub](https://github.com/marifuli/vue3-wave-audio-player) page. Thanks for using this package.

### Sponsored By:
[Kilo Code](https://kilo.ai/)

### Inspired by:
[wave-path-audio-player](https://www.npmjs.com/package/wave-audio-path-player) package
[waveform-path](https://jerosoler.github.io/waveform-path) package
 
