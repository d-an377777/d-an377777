const flashcardTools = new Map();

function moveFlashcardNode(parent, element, before = null) {
  if (typeof parent.moveBefore === 'function') parent.moveBefore(element, before);
  else parent.insertBefore(element, before);
}

function mountFlashcardTools() {
  const toolbar = document.createElement('div');
  toolbar.className = 'fc-global-tools';
  toolbar.setAttribute('role', 'group');
  toolbar.setAttribute('aria-label', 'Nhạc, tìm kiếm và bút khoanh');
  d.prepend(toolbar);
  for (const id of ['musicDock', 'studyLens', 'auroraPenDock']) {
    const element = document.getElementById(id);
    if (!element?.parentNode) continue;
    const placeholder = document.createComment(id);
    element.before(placeholder);
    flashcardTools.set(element, placeholder);
    moveFlashcardNode(toolbar, element);
  }
  d.addEventListener('close', () => { if (!d.open) restoreFlashcardTools(); }, {once:true});
}

function restoreFlashcardTools() {
  for (const [element, placeholder] of flashcardTools) {
    moveFlashcardNode(placeholder.parentNode, element, placeholder);
    placeholder.remove();
  }
  flashcardTools.clear();
  d.querySelector('.fc-global-tools')?.remove();
}
