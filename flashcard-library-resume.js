function openLibraryFlashcards(action) {
  const modal = window.AURORA_FC;
  const saved = modal.saved();
  if (action === 'resume' && !saved) return cardsPage();
  if (action === 'start' && saved) return openLibraryFlashcards('resume');
  if (action === 'restart' && saved && !confirm('Bắt đầu lượt mới và bỏ vị trí đang học dở?')) return;
  if (action === 'resume') {
    const cfg = saved.config;
    if (!cfg || (cfg.level !== 'note' && !data[cfg.level]) ||
      !['all', 'vocab', 'grammar'].includes(cfg.type) ||
      !Number.isInteger(cfg.unit) || cfg.unit < -1 ||
      (cfg.level !== 'note' && cfg.unit >= data[cfg.level].units.length)) {
      alert('Bộ thẻ đã thay đổi. Hãy chọn Bắt đầu lại.');
      return;
    }
    Object.assign(DS, cfg);
  }

  const all = deckAll();
  const ready = dpick(all, DS.status);
  const limit = modal.size;
  const config = {level: DS.level, type: DS.type, unit: DS.unit, status: DS.status};
  const title = DS.level === 'note' ? 'Sổ tay' : DS.level + (DS.unit >= 0 ? ' · Chặng ' + (DS.unit + 1) : '');
  const opts = {title, resumeConfig: config, cards: limit > 0 ? ready.slice(0, limit) : ready,
    onClose: () => { if (!root.hidden && root.querySelector('.deck-page')) cardsPage(); }};
  if (action === 'resume') {
    if (!modal.resume({...opts, title: saved.title, cards: all}, saved)) {
      alert('Một số thẻ trong lượt cũ đã thay đổi. Hãy chọn Bắt đầu lại.');
    }
    return;
  }
  if (!modal.open(opts)) alert('Chưa có thẻ phù hợp. Hãy đổi bộ lọc.');
}
