// Controles de navegação e tabelas compartilhados entre todas as páginas.
(() => {
  const nav = document.querySelector('nav');
  const bar = nav?.querySelector('.nav-bar');
  const menu = bar?.querySelector('.menu');
  const account = bar?.querySelector('.user-container');
  const panel = account?.querySelector('.user-modal');
  if (bar && menu) {
    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'nav-toggle';
    toggle.setAttribute('aria-label', 'Abrir menu');
    toggle.setAttribute('aria-controls', menu.id);
    toggle.setAttribute('aria-expanded', 'false');
    toggle.innerHTML = '<i class="bx bx-menu" aria-hidden="true"></i>';
    bar.append(toggle);
    let accountTrigger = account?.querySelector('button.session');
    const name = account?.querySelector(':scope > span');
    if (!accountTrigger && name) {
      accountTrigger = document.createElement('button');
      accountTrigger.type = 'button';
      accountTrigger.className = 'session logged-session';
      const symbol = document.createElement('i');
      symbol.className = 'bx bxs-user';
      symbol.setAttribute('aria-hidden', 'true');
      const label = document.createElement('span');
      label.textContent = name.textContent;
      accountTrigger.append(symbol, label);
      name.replaceWith(accountTrigger);
    }
    if (accountTrigger && panel) {
      panel.id = 'account-menu';
      accountTrigger.setAttribute('aria-label', 'Menu da conta');
      accountTrigger.setAttribute('aria-expanded', 'false');
      accountTrigger.setAttribute('aria-controls', panel.id);
      accountTrigger.type = 'button';
    }
    const setMenu = open => {
      nav.classList.toggle('nav-open', open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
      toggle.firstElementChild.className = open ? 'bx bx-x' : 'bx bx-menu';
    };
    const setAccount = open => {
      account?.classList.toggle('account-open', open);
      accountTrigger?.setAttribute('aria-expanded', String(open));
    };
    toggle.addEventListener('click', () => {
      const open = !nav.classList.contains('nav-open');
      setAccount(false);
      setMenu(open);
    });
    accountTrigger?.addEventListener('click', () => {
      const open = !account.classList.contains('account-open');
      setMenu(false);
      setAccount(open);
    });
    document.addEventListener('click', event => {
      if (!nav.contains(event.target)) setMenu(false);
      if (!account?.contains(event.target)) setAccount(false);
    });
    menu.addEventListener('click', event => {
      if (event.target.closest('a')) setMenu(false);
    });
    document.addEventListener('keydown', event => {
      if (event.key !== 'Escape') return;
      if (nav.classList.contains('nav-open')) { setMenu(false); toggle.focus(); }
      if (account?.classList.contains('account-open')) { setAccount(false); accountTrigger?.focus(); }
    });
    window.matchMedia('(max-width: 1023px)').addEventListener('change', () => {
      setMenu(false);
      setAccount(false);
    });
    const search = bar.querySelector('.search-field');
    const input = search?.querySelector('input[name="query"]');
    if (input) {
      input.type = 'search';
      input.setAttribute('aria-label', 'Pesquisar notícias');
      input.setAttribute('enterkeyhint', 'search');
      let button = search.querySelector('button');
      if (!button) {
        button = document.createElement('button');
        button.type = 'submit';
        button.innerHTML = '<i class="bx bx-search" aria-hidden="true"></i>';
        search.append(button);
      }
      button.setAttribute('aria-label', 'Pesquisar');
    }
    // Somente depois de instalar os controles, habilita o menu recolhível.
    nav.classList.add('nav-ready');
  }
  // Em telas pequenas, cada linha vira um cartão de dados com rótulos,
  // sem alterar a ordem nem o conteúdo das células.
  document.querySelectorAll('.page-cooperativas .conteudo table, .page-listar table').forEach(table => {
    const headers = [...(table.rows[0]?.querySelectorAll('th') || [])].map(cell => cell.textContent.trim());
    if (!headers.length) return;
    const rows = [...table.rows].filter(row => row.querySelector('td'));
    if (!rows.every(row => row.cells.length === headers.length)) return;
    table.classList.add('responsive-table');
    table.setAttribute('role', 'table');
    [...table.rows].forEach(row => {
      row.setAttribute('role', 'row');
      [...row.cells].forEach((cell, index) => {
        cell.setAttribute('role', cell.tagName === 'TH' ? 'columnheader' : 'cell');
        if (cell.tagName === 'TD') {
          cell.dataset.label = headers[index];
          if (headers[index] === 'Ações') cell.classList.add('table-actions');
        }
      });
    });
    const wrapper = document.createElement('div');
    wrapper.className = 'table-scroll';
    table.before(wrapper);
    wrapper.append(table);
  });
})();
