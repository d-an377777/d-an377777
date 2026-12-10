(() => {
  let loading;
  let launcher;
  const open = async button => {
    if (button.disabled) return;
    const label = button.textContent;
    button.disabled = true;
    button.setAttribute('aria-busy', 'true');
    try {
      loading ||= import('/game-center/app.mjs').catch(error => {
        loading = null;
        throw error;
      });
      const {openGameCenter} = await loading;
      await openGameCenter();
    } catch (error) {
      console.error('Game Center:', error);
      button.textContent = 'Thử mở lại Game Center';
    } finally {
      button.disabled = false;
      button.removeAttribute('aria-busy');
      if (button.textContent === label && launcher) button.focus();
    }
  };

  const addEntry = () => {
    const home = document.querySelector('.ui-subject-grid');
    if (!home || home.querySelector('[data-aurora-game]')) return;
    const card = document.createElement('article');
    card.className = 'ui-subject';
    card.innerHTML = '<span class="ui-subject-icon" aria-hidden="true">遊</span><div><h3>Game Center</h3><p>Khám phá thành phố Nhật Bản và luyện tiếng Nhật qua chín trò chơi.</p><button type="button" data-aurora-game>Mở Game Center →</button></div>';
    home.append(card);
  };

  const host = document.querySelector('#homeView');
  if (host) {
    new MutationObserver(addEntry).observe(host, {childList: true, subtree: true});
    addEntry();
  }
  const tools = document.querySelector('#cinHeader .tools, .header-inner .tools, .header-inner');
  if (tools) {
    launcher = document.createElement('button');
    launcher.type = 'button';
    launcher.dataset.auroraGame = 'true';
    launcher.textContent = 'Game Center';
    tools.append(launcher);
  }
  document.addEventListener('click', event => {
    const button = event.target.closest('button[data-aurora-game], button[data-open-games]');
    if (!button || !button.hasAttribute('data-aurora-game')) return;
    event.preventDefault();
    open(button);
  });
})();
