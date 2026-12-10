import assert from 'node:assert/strict';
import {test} from 'node:test';
import {summarize} from './summary.mjs';
const storage=o=>({getItem:k=>JSON.stringify(o[k]??null)});
test('separate modes and no notes, exact exam answers, or unknown categories in export',()=>{
  const s=storage({
    'aurora-lab-days-v1-bjt':[1,3,3,999],
    'aurora-lab-practice-v1-bjt':{bjtQ:{attempts:4,correct:2,last:false},secretNote:{attempts:1,correct:0,last:false}},
    'aurora-lab-practice-v1-n2':{n2Q:{attempts:3,correct:3,last:true}},
    'aurora-activity-v1-bjt':{'2026-11-01':{count:1},'2026-12-10':{count:4},'=formula':{count:9}},
    'aurora-srs-n2':{due:{level:2,due:5},next:{level:1,due:100}},
    'aurora_notebook_v1':{secret:'not transmitted'},
    'nihongo_bjt_studio_v1':{lastBjtExam:{questions:[{bjtSection:'document',answer:1,content:'secret phrase'}],answers:{0:0}}}
  });
  const [b,n]=summarize(s,{bjt:{bjtQ:'reading'},n2:{n2Q:'listen'}},10);
  assert.deepEqual([b.days,b.lastDay,b.attempts,b.correct,b.wrong],[2,'2026-12-10',5,2,2]);
  assert.deepEqual([n.track,n.due,n.attempts,n.correct],['n2',1,3,3]);
  assert.deepEqual(b.weak.map(x=>x.category),['reading']);
  assert.deepEqual(b.recentExam[0],{category:'document',label:'Nghe kèm tài liệu',attempts:1,correct:0});
  assert.doesNotMatch(JSON.stringify([b,n]),/secret|answer|formula/);
});
test('empty/corrupt browser data is preserved and summarized safely',()=>{
  const s={getItem(){throw Error('denied')},setItem(){throw Error('must not write')}};
  assert.equal(summarize(s).length,2);
  assert.ok(summarize(s).every(x=>!x.attempts&&!x.lastDay&&!x.weak.length));
});
