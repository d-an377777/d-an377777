import {copyFile, mkdir, readFile, writeFile} from 'node:fs/promises';

const index = await readFile('index.html', 'utf8');
const subjects = '<div class="ui-subject-grid">';
const bjtCard = '<article class="ui-subject ui-subject-bjt"><span class="ui-subject-icon" aria-hidden="true">商</span><div><h3>BJT J2 · Tiếng Nhật thương mại</h3><p>Học theo tình huống công sở với lộ trình 90 ngày, luyện nghe–đọc, từ vựng có ví dụ và ôn tập theo lịch.</p><a href="./study-lab.html" style="display:inline-flex;align-items:center;min-height:44px">Bắt đầu luyện BJT →</a></div></article>';
const legacyBjt = /<article class="ui-subject">(?:(?!<\/article>).)*?<h3>Tiếng Nhật công việc<\/h3>(?:(?!<\/article>).)*?data-quiet="bjt"(?:(?!<\/article>).)*?<\/article>/s;
const matches = index.match(legacyBjt);
let home;
if (matches?.length === 1) {
  home = index.replace(legacyBjt, bjtCard);
} else if (index.includes('href="./study-lab.html"')) {
  home = index;
} else if (index.split(subjects).length === 2) {
  home = index.replace(subjects, subjects + bjtCard);
} else {
  throw new Error('Could not find one legacy BJT card or the home subject grid');
}
const html = home.replace(/(name="nihongo-app-version" content=")[^"]+/, (_, prefix) => prefix + '20.31-bjt-learning-20261206');

await mkdir('public', {recursive: true});
await writeFile('public/index.html', html);
await Promise.all(['study-lab.html', 'lab.css', 'lab-questions.js', 'lab-practice.js', 'lab-progress.js', 'aurora-offline-sw.js', 'bjt-vocabulary-01.js', 'bjt-vocabulary-02.js', 'bjt-vocabulary-03.js', 'bjt-vocabulary-04.js', 'bjt-vocabulary-05.js', 'bjt-vocabulary-06.js', 'bjt-vocabulary-07.js', 'bjt-vocabulary-08.js', 'bjt-vocabulary-09.js', 'bjt-vocabulary-10.js', 'bjt-vocabulary-11.js', 'bjt-vocabulary-12.js', 'bjt-vocabulary-13.js', 'bjt-vocabulary-14.js', 'bjt-vocabulary-15.js', 'bjt-vocabulary-16.js', 'bjt-vocabulary-17.js', 'bjt-vocabulary-18.js', 'bjt-vocabulary-19.js', 'bjt-vocabulary-20.js', 'bjt-vocabulary-21.js', 'bjt-vocabulary-22.js', 'bjt-vocabulary-23.js', 'bjt-grammar.html'].map(file => copyFile(file, 'public/' + file)));
