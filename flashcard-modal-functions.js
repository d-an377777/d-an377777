function nextUnrated(from){for(let i=from;i<s.queue.length;i++)if(!s.rated.has(i))return i;for(let i=0;i<from;i++)if(!s.rated.has(i))return i;return -1}
function move(delta){if(!s||s.queue.length<2)return;s.pos=(s.pos+delta+s.queue.length)%s.queue.length;s.flipped=s.rated.has(s.pos);draw(true)}
function rate(v){const c=current();if(!c||!s.flipped||s.rated.has(s.pos))return;const index=s.pos;c.rate(v);s.rated.set(index,v);s.count[v]++;if(v!=='good')s.weak.set(c.id,c);else s.done.add(c.id);if(v==='again')s.queue.push(c);const target=nextUnrated(index+1);if(target<0){summary();return}s.pos=target;s.flipped=false;draw(true)}

