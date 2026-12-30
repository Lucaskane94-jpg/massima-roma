// Il marchio per le immagini generate: il solido PC in tre quarti (vedi scripts/logo3d.py), PNG con sfondo trasparente.
import fs from 'node:fs'; import path from 'node:path';
export const logo = () => `data:image/png;base64,${fs.readFileSync(path.resolve('src/lib/logo.png')).toString('base64')}`;
