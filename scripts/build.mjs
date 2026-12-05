import {copyFile, mkdir, readFile, writeFile} from 'node:fs/promises';

// Keep the large standalone source page intact and add the Study Lab entry to the deployed copy.
const index = await readFile('index.html', 'utf8');
const subjects = '<div class="ui-subject-grid">';
if (index.split(subjects).length !== 2) throw new Error('Expected one subject grid on the home page');

const link = '<article class="ui-subject"><span class="ui-subject-icon" aria-hidden="true">学</span><div><h3>Study Lab BJT &amp; N2</h3><p>Lộ trình 90 ngày, flashcard, trò chơi và luyện nghe BJT J2 / JLPT N2.</p><a href="./study-lab.html" style="display:inline-flex;align-items:center;min-height:44px">Mở Study Lab →</a></div></article>';
const html = index.replace(subjects, subjects + link)
  .replace(/(name="nihongo-app-version" content=")[^"]+/, (_, prefix) => prefix + '20.29-study-lab-20261206');

await mkdir('public', {recursive: true});
await writeFile('public/index.html', html);
await Promise.all(['study-lab.html', 'lab.css', 'lab-questions.js', 'lab-practice.js', 'aurora-offline-sw.js'].map(file => copyFile(file, 'public/' + file)));
