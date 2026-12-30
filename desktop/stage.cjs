const fs = require('node:fs');
const path = require('node:path');
fs.copyFileSync(path.join(__dirname, '..', 'Pocket Player.html'), path.join(__dirname, 'player.html'));
