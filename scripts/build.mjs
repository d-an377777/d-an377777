import {copyFile, mkdir, readFile, writeFile} from 'node:fs/promises';

// Keep the large standalone source page intact and add the Study Lab entry to the deployed copy.
const index = await readFile('index.html', 'utf8');
const subjects = '<div class="ui-subject-grid">';
if (index.split(subjects).length !== 2) throw new Error('Expected one subject grid on the home page');

const link = '<article class="ui-subject ui-subject-bjt"><span class="ui-subject-icon" aria-hidden="true">商</span><div><h3>BJT J2 · Tiếng Nhật thương mại</h3><p>Học theo tình huống công sở với lộ trình 90 ngày, luyện nghe–đọc, từ vựng có ví dụ và ôn tập theo lịch.</p><a href="./study-lab.html" style="display:inline-flex;align-items:center;min-height:44px">Bắt đầu luyện BJT →</a></div></article>';
const html = index.replace(subjects, subjects + link)
  .replace(/(name="nihongo-app-version" content=")[^"]+/, (_, prefix) => prefix + '20.30-study-lab-20261206');

await mkdir('public', {recursive: true});
await writeFile('public/index.html', html);
await Promise.all(['study-lab.html', 'lab.css', 'lab-questions.js', 'lab-practice.js', 'aurora-offline-sw.js'].map(file => copyFile(file, 'public/' + file)));
