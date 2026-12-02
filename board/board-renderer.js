(() => {
  'use strict';
  const DATA = window.GAME_DATA;
  const TOKEN_OFFSETS = [[0,17],[-12,17],[12,17],[-19,8],[19,8],[-12,-9],[12,-9],[0,-17]];
  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  }
  function title(cell) {
    if (cell.kind === 'number') return 'Клетка ' + cell.number;
    return ({start:'Старт',finish:'Финиш',question:'Теоретический вопрос',task:'Практическое задание',bonus:'Бонусная карточка'})[cell.kind] || 'Игровая клетка';
  }
  function symbol(cell) {
    if (cell.kind === 'number') return String(cell.number);
    return ({start:'СТАРТ',finish:'ФИНИШ',question:'?',task:'✦',bonus:'★'})[cell.kind] || '';
  }
  function renderMarkup(options) {
    if (!DATA || !window.VectorBoardLayout) return '<div class="board-load-error">Не удалось загрузить данные или макет игрового поля.</div>';
    const settings = options || {};
    const players = Array.isArray(settings.players) ? settings.players : [];
    const activated = new Set(Array.isArray(settings.activatedCellIds) ? settings.activatedCellIds : []);
    const layout = window.VectorBoardLayout.create(DATA.rows);
    const points = layout.positions;
    const activePosition = settings.activePosition == null ? -1 : (Number.isFinite(Number(settings.activePosition)) ? Number(settings.activePosition) : -1);
    const route = points.map((p,i) => (i ? 'L ' : 'M ') + p.x + ' ' + p.y).join(' ');
    const out = [];
    out.push('<div class="board-field-shell"><svg class="board-field-svg" viewBox="0 0 '+layout.width+' '+layout.height+'" role="img" aria-label="Непрерывное игровое поле из '+points.length+' клеток" xmlns="http://www.w3.org/2000/svg">');
    out.push('<defs><pattern id="vector-board-stars" width="72" height="72" patternUnits="userSpaceOnUse"><circle cx="9" cy="12" r="1.1" fill="#7793c2" opacity=".45"/><circle cx="49" cy="31" r=".8" fill="#b5d5ef" opacity=".5"/><circle cx="27" cy="61" r=".7" fill="#6bd8e6" opacity=".4"/></pattern><linearGradient id="vector-board-track" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#21365e"/><stop offset="1" stop-color="#142440"/></linearGradient></defs>');
    out.push('<rect class="board-field-background" x="0" y="0" width="'+layout.width+'" height="'+layout.height+'" rx="22"/><rect x="0" y="0" width="'+layout.width+'" height="'+layout.height+'" rx="22" fill="url(#vector-board-stars)"/>');
    out.push('<path class="board-track-shadow" d="'+route+'"/><path class="board-track-line" d="'+route+'"/><path class="board-track-center" d="'+route+'"/>');
    points.forEach(point => {
      const cell = point.cell;
      const active = point.index === activePosition;
      const used = activated.has(cell.id);
      const kind = ['start','finish','number','question','task','bonus'].includes(cell.kind) ? cell.kind : 'number';
      out.push('<g class="board-cell board-cell--'+kind+(active?' is-active':'')+(used?' is-used':'')+'" transform="translate('+point.x+' '+point.y+')" data-path-index="'+point.index+'"><title>'+esc(title(cell))+' · шаг '+(point.index+1)+'</title>');
      if (active) out.push('<rect class="board-cell-halo" x="-29" y="-29" width="58" height="58" rx="14"/>');
      out.push('<rect class="board-cell-face" x="-23" y="-21" width="46" height="42" rx="10"/>');
      if (kind === 'number') out.push('<text class="board-cell-number" x="0" y="5">'+esc(symbol(cell))+'</text>');
      else out.push('<text class="board-cell-symbol board-cell-symbol--'+kind+'" x="0" y="'+(kind==='start'||kind==='finish'?'4':'5')+'">'+esc(symbol(cell))+'</text>');
      if (used) out.push('<circle class="board-used-dot" cx="17" cy="-15" r="4"/>');
      players.filter(player => Number(player.position) === point.index).forEach((player, playerIndex) => {
        const offset = TOKEN_OFFSETS[playerIndex % TOKEN_OFFSETS.length];
        const avatarNumber = Math.max(1,Math.min(8,parseInt(player.avatar,10)||1));
        const avatar = String(avatarNumber).padStart(2,'0');
        out.push('<g class="board-token" transform="translate('+(offset[0]-11)+' '+(offset[1]-11)+')" aria-label="'+esc(player.name||'Участник')+'"><title>'+esc(player.name||'Участник')+'</title><circle class="board-token-shadow" cx="11" cy="11" r="12" fill="'+esc(player.color||'#61dbe9')+'"/><image href="assets/tokens/alien-'+avatar+'.svg" x="0" y="0" width="22" height="22" preserveAspectRatio="xMidYMid meet"/></g>');
      });
      out.push('</g>');
    });
    out.push('<text class="board-end-label board-end-label--start" x="16" y="'+(layout.height-13)+'">VECTOR ROUTE / 09</text><text class="board-end-label board-end-label--finish" x="'+(layout.width-16)+'" y="'+(layout.height-13)+'" text-anchor="end">'+points.length+' POSITIONS</text></svg></div>');
    return out.join('');
  }
  function render(target, options) { if (target) target.innerHTML = renderMarkup(options); }
  window.VectorBoardRenderer = { render, renderMarkup };
})();