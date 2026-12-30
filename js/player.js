'use strict';
window.createMusicPlayer = function(audio, onTrack, onError) {
  let tracks = [], index = -1, url = null;
  function release() {
    audio.pause();
    audio.removeAttribute('src');
    audio.load();
    if (url) URL.revokeObjectURL(url);
    url = null;
  }
  function play(i) {
    if (i < 0 || i >= tracks.length) return;
    release();
    index = i;
    url = URL.createObjectURL(tracks[i].file);
    audio.src = url;
    onTrack(tracks[i], i);
    audio.play().catch(error => { if (error.name !== 'AbortError') onError('Playback could not start. Try the audio play button.'); });
  }
  function setTracks(value) {
    release();
    tracks = value;
    index = -1;
    onTrack(null, index);
  }
  function next() { if (index + 1 < tracks.length) play(index + 1); }
  function previous() { if (index > 0) play(index - 1); }
  audio.addEventListener('ended', next);
  audio.addEventListener('error', () => { if (audio.getAttribute('src')) onError('Unable to read this audio file. Check the USB connection and file format.'); });
  window.addEventListener('pagehide', release);
  return {setTracks, play, next, previous};
};
