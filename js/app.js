'use strict';
const el = id => document.getElementById(id);
let tracks = [], current = null;
const player = createMusicPlayer(el('audio'), (track, index) => {
  current = track;
  el('now-playing').textContent = track ? track.title : 'Nothing playing';
  el('previous').disabled = index <= 0;
  el('next').disabled = index < 0 || index >= tracks.length - 1;
  render();
}, message => { el('status').textContent = message; });
function render() {
  const list = el('tracks');
  const matches = MusicLibrary.search(tracks, el('search').value);
  const fragment = document.createDocumentFragment();
  for (const track of matches) {
    const li = document.createElement('li');
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = track.path;
    if (track === current) button.setAttribute('aria-current', 'true');
    button.addEventListener('click', () => player.play(tracks.indexOf(track)));
    li.append(button);
    fragment.append(li);
  }
  list.replaceChildren(fragment);
  if (tracks.length) el('status').textContent = matches.length + ' of ' + tracks.length + ' tracks';
}
function importFiles(event) {
  tracks = MusicLibrary.fromFiles(event.target.files);
  player.setTracks(tracks);
  el('status').textContent = tracks.length ? tracks.length + ' tracks loaded' : 'No MP3 files found.';
  event.target.value = '';
}
el('folder').addEventListener('change', importFiles);
el('files').addEventListener('change', importFiles);
el('search').addEventListener('input', render);
el('previous').addEventListener('click', player.previous);
el('next').addEventListener('click', player.next);
