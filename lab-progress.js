(() => {
  const track = () => document.getElementById('n2')?.getAttribute('aria-pressed') === 'true' ? 'n2' : 'bjt';
  const key = name => name + '-' + track();
  const read = name => {
    try { return JSON.parse(localStorage.getItem(key(name))) || {}; }
    catch { return {}; }
  };
  const dateKey = date => [date.getFullYear(), String(date.getMonth()+1).padStart(2,'0'), String(date.getDate()).padStart(2,'0')].join('-');
  const activityKey = () => key('aurora-activity-v1');
  const activity = () => {
    try { return JSON.parse(localStorage.getItem(activityKey())) || {}; }
    catch { return {}; }
  };
  const record = type => {
    const all = activity();
    const today = dateKey(new Date());
    all[today] ||= {count:0, practice:0, review:0, days:0};
    all[today].count++;
    if (type in all[today]) all[today][type]++;
    try { localStorage.setItem(activityKey(), JSON.stringify(all)); } catch {}
    render();
  };
  const n = id => document.getElementById(id);
  const render = () => {
    if (!n('statQuestions')) return;
    const history = read('aurora-lab-practice-v1');
    const records = read('aurora-srs');
    const completed = read('aurora-lab-days-v1');
    const attempts = Object.values(history).reduce((sum, item) => sum + (Number(item.attempts)||0), 0);
    const correct = Object.values(history).reduce((sum, item) => sum + (Number(item.correct)||0), 0);
    const learned = Object.values(records).filter(item => Number(item.level)>0).length;
    const total = Number(n('statLearned').dataset[track() + 'Total'] || 0);
    const due = Object.values(records).filter(item => Number(item.level)>0 && Number(item.due)<=Date.now()).length;
    const wrong = Object.values(history).filter(item => item.last===false).length;
    n('statQuestions').textContent = attempts.toLocaleString('vi-VN');
    n('statAccuracy').textContent = attempts ? Math.round(correct/attempts*100)+'%' : '—';
    n('statLearned').textContent = learned.toLocaleString('vi-VN');
    n('statLearnedHint').textContent = 'trong ' + total.toLocaleString('vi-VN') + ' từ';
    n('statDue').textContent = due.toLocaleString('vi-VN');
    n('statWrong').textContent = wrong.toLocaleString('vi-VN');
    n('statDays').textContent = Array.isArray(completed) ? completed.length : '0';
    const log = activity(), today = new Date(), todayId = dateKey(today);
    let streak = 0;
    const anchor = (log[todayId]?.count || 0) ? today : new Date(today.getFullYear(),today.getMonth(),today.getDate()-1);
    for (let i=0;i<365;i++) {
      const day = new Date(anchor.getFullYear(),anchor.getMonth(),anchor.getDate()-i);
      if (!(log[dateKey(day)]?.count>0)) break;
      streak++;
    }
    n('streakValue').textContent = streak+' ngày';
    let weekly = 0;
    for (let i=0;i<7;i++) {
      const day = new Date(today.getFullYear(),today.getMonth(),today.getDate()-i);
      const item=log[dateKey(day)]||{};
      weekly += (Number(item.practice)||0)+(Number(item.review)||0);
    }
    n('weeklyProgress').value = Math.min(weekly,25);
    n('weeklyLabel').textContent = Math.min(weekly,25)+'/25 lượt';
    n('overviewGreeting').textContent = due
      ? 'Bạn có '+due+' thẻ đến hạn. Ôn trước vài phút để củng cố trí nhớ.'
      : 'Hoàn thành một bài ngắn hôm nay để giữ nhịp học.';
  };
  document.addEventListener('click', event => {
    const target = event.target.closest('button');
    if (!target) return;
    if (target.closest('#labChoices, #choices, #listenChoices')) record('practice');
    else if (target.id === 'remembered' || target.id === 'forgot') record('review');
    else if (target.id === 'complete') record('days');
    if (target.dataset.openView) {
      const view = target.dataset.openView;
      document.querySelector('.dock [data-view="' + view + '"]')?.click();
      setTimeout(() => {
        if (target.dataset.target === 'cards' && n('statDue').textContent !== '0') n('due')?.click();
        n(target.dataset.target || view)?.scrollIntoView({block:'start',behavior:'smooth'});
      }, 0);
    }
  });
  window.addEventListener('storage', render);
  document.getElementById('bjt')?.addEventListener('click', () => setTimeout(render,0));
  document.getElementById('n2')?.addEventListener('click', () => setTimeout(render,0));
  render();
})();