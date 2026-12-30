'use strict';
window.MusicLibrary = {
  fromFiles(files) {
    return Array.from(files).filter(file => /\.mp3$/i.test(file.name)).map(file => ({
      file,
      title: file.name.replace(/\.mp3$/i, ''),
      path: file.webkitRelativePath || file.name
    })).sort((a, b) => a.path.localeCompare(b.path, undefined, {numeric: true}));
  },
  search(tracks, query) {
    const q = query.trim().toLowerCase();
    return tracks.filter(track => track.path.toLowerCase().includes(q));
  }
};
