import {copyFile, mkdir, readFile, writeFile} from 'node:fs/promises';

// Keep the large standalone source page intact and add the Study Lab entry to the deployed copy.
const index = await readFile('index.html', 'utf8');
const home = '<section id="homeView"></section>';
if (index.split(home).length !== 2) throw new Error('Expected one home view in index.html');

const link = '<section class="card" aria-label="Study Lab"><h2><a href="./study-lab.html">Study Lab v1.0</a></h2><p class="muted">Lộ trình 90 ngày, flashcard, trò chơi và luyện nghe BJT J2 / JLPT N2.</p></section>';
const html = index.replace(home, link + home)
  .replace(/(name="nihongo-app-version" content=")[^"]+/, (_, prefix) => prefix + '20.28-study-lab-20261205');

await mkdir('public', {recursive: true});
await writeFile('public/index.html', html);
await Promise.all(['study-lab.html', 'aurora-offline-sw.js'].map(file => copyFile(file, 'public/' + file)));
