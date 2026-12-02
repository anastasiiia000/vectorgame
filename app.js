(() => {
  'use strict';

  const DATA = window.GAME_DATA;
  const COLORS = ['#FFD84D', '#5FE2DB', '#9D7BFF', '#FF76B7', '#A6E66A', '#FF9A5F', '#78A6FF', '#F59AD1'];
  const STORAGE_KEY = 'vector-walk-game-v1';
  const path = [];
  const boardRows = DATA.rows.map((row, rowIndex) => row.map((sourceCell) => {
    const cell = { ...sourceCell, pathIndex: path.length, rowIndex };
    path.push(cell);
    return cell;
  }));
  const finishIndex = path.length - 1;
  const questionCount = DATA.questions.length;
  const taskCount = DATA.tasks.length;

  let setupMode = 'teams';
  let setupParticipants = ['Команда 1', 'Команда 2'];
  let state = null;

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, char => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[char]);
  }

  function shuffle(items) {
    const result = [...items];
    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }

  function randomItem(items) {
    return items[Math.floor(Math.random() * items.length)];
  }

  function getPlayer(id) {
    return state?.players.find(player => player.id === id) || null;
  }

  function getCurrentPlayer() {
    return getPlayer(state?.currentPlayerId);
  }

  function getCard(kind, id) {
    const source = kind === 'question' ? DATA.questions : DATA.tasks;
    return source.find(card => card.id === id) || null;
  }

  function quotaFor(kind) {
    return kind === 'question' ? state.questionQuota : state.taskQuota;
  }

  function countFor(player, kind) {
    return kind === 'question' ? player.questionsAssigned : player.tasksAssigned;
  }

  function setCountFor(player, kind, value) {
    if (kind === 'question') player.questionsAssigned = value;
    else player.tasksAssigned = value;
  }

  function remainingDeck(kind) {
    return kind === 'question' ? state.remainingQuestions : state.remainingTasks;
  }

  function sumOutstanding(kind) {
    const quota = quotaFor(kind);
    return state.players.reduce((sum, player) => sum + Math.max(0, quota - countFor(player, kind)), 0);
  }

  function canDrawForQuota(player, kind) {
    return countFor(player, kind) < quotaFor(kind) && remainingDeck(kind).length >= sumOutstanding(kind);
  }

  function canDrawBonusCard(player, kind) {
    const remaining = remainingDeck(kind).length;
    const outstanding = sumOutstanding(kind);
    const playerNeedsQuota = countFor(player, kind) < quotaFor(kind);
    if (playerNeedsQuota) return remaining >= outstanding;
    // Карточка сверх нормы может быть взята только из резерва, не предназначенного
    // для закрытия гарантированной нормы других команд.
    return remaining > outstanding;
  }

  function drawFromDeck(kind) {
    const deck = remainingDeck(kind);
    if (!deck.length) return null;
    return deck.shift();
  }

  function logEvent(message) {
    if (!state) return;
    const time = new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
    state.log.unshift({ time, message });
    state.log = state.log.slice(0, 100);
  }

  function saveState() {
    if (!state) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (error) {
      console.warn('Не удалось сохранить состояние игры:', error);
    }
  }

  function showToast(message) {
    const root = $('#toastRoot');
    if (!root) return;
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = message;
    root.appendChild(toast);
    window.setTimeout(() => toast.remove(), 3200);
  }

  function init() {
    const saved = loadState();
    if (saved && saved.mode === 'playing') {
      state = saved;
      setupMode = state.participantMode || 'teams';
      $('#setupScreen').classList.add('hidden');
      render();
      showToast('Предыдущая партия восстановлена.');
    } else if (saved && saved.mode === 'finished') {
      state = saved;
      $('#setupScreen').classList.add('hidden');
      render();
    } else {
      renderSetup();
    }
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || !['playing', 'finished'].includes(parsed.mode) || !Array.isArray(parsed.players)) return null;
      // Защита от устаревшей версии данных.
      if (!Array.isArray(parsed.remainingQuestions) || !Array.isArray(parsed.remainingTasks)) return null;
      return parsed;
    } catch (error) {
      console.warn('Не удалось восстановить партию:', error);
      return null;
    }
  }

  function updateQuotaPreview() {
    const count = setupParticipants.length;
    const qQuota = Math.floor(questionCount / count);
    const tQuota = Math.floor(taskCount / count);
    $('#quotaPreview').innerHTML = `
      <div class="quota-chip"><strong>${qQuota}</strong><span>вопросов на участника</span></div>
      <div class="quota-chip"><strong>${tQuota}</strong><span>заданий на участника</span></div>
      <div class="quota-chip"><strong>${questionCount - qQuota * count}</strong><span>вопросов в резерве</span></div>
      <div class="quota-chip"><strong>${taskCount - tQuota * count}</strong><span>заданий в резерве</span></div>`;
  }

  function renderSetup() {
    document.body.classList.remove('game-session-active');
    $('#setupScreen').classList.remove('hidden');
    $('#gameScreen').classList.add('hidden');
    $('#resultScreen').classList.add('hidden');
    $('#participantMode').value = setupMode;
    $('#participantsTitle').textContent = setupMode === 'teams' ? 'Команды' : 'Игроки';
    $('#participantCounter').textContent = `${setupParticipants.length} участника`;
    $('#participantsList').innerHTML = setupParticipants.map((name, index) => `
      <div class="participant-row">
        <div class="participant-number" style="--participant-color:${COLORS[index]}"><img src="assets/tokens/alien-${String(index + 1).padStart(2, '0')}.svg" alt="Фишка ${index + 1}"><span>${String(index + 1).padStart(2, '0')}</span></div>
        <input class="input-control" type="text" maxlength="32" value="${escapeHtml(name)}" data-participant-index="${index}" aria-label="Название участника ${index + 1}">
        <button class="icon-button" data-action="remove-participant" data-index="${index}" aria-label="Удалить участника" ${setupParticipants.length <= 2 ? 'disabled' : ''}>×</button>
      </div>`).join('');
    $('[data-action="add-participant"]').disabled = setupParticipants.length >= 8;
    updateQuotaPreview();
  }

  function addParticipant() {
    if (setupParticipants.length >= 8) return;
    const number = setupParticipants.length + 1;
    setupParticipants.push(setupMode === 'teams' ? `Команда ${number}` : `Игрок ${number}`);
    renderSetup();
  }

  function removeParticipant(index) {
    if (setupParticipants.length <= 2) return;
    setupParticipants.splice(index, 1);
    renderSetup();
  }

  function startGame() {
    const inputs = $$('[data-participant-index]');
    inputs.forEach(input => {
      const index = Number(input.dataset.participantIndex);
      setupParticipants[index] = input.value.trim() || `${setupMode === 'teams' ? 'Команда' : 'Игрок'} ${index + 1}`;
    });
    if (setupParticipants.length < 2 || setupParticipants.length > 8) {
      showToast('Для игры нужно от 2 до 8 участников.');
      return;
    }

    const players = setupParticipants.map((name, index) => ({
      id: `p${index + 1}`,
      name,
      color: COLORS[index],
      avatar: index + 1,
      position: 0,
      score: 0,
      questionsAssigned: 0,
      tasksAssigned: 0,
      activatedCells: [],
      rerolls: 0,
      storedCards: [],
      skipNext: false,
      turnsTaken: 0,
      finished: false,
      finishing: false
    }));
    const order = shuffle(players.map(player => player.id));
    const qQuota = Math.floor(DATA.questions.length / players.length);
    const tQuota = Math.floor(DATA.tasks.length / players.length);

    state = {
      mode: 'playing',
      participantMode: setupMode,
      players,
      order,
      orderIndex: 0,
      currentPlayerId: order[0],
      questionQuota: qQuota,
      taskQuota: tQuota,
      remainingQuestions: shuffle(DATA.questions.map(card => card.id)),
      remainingTasks: shuffle(DATA.tasks.map(card => card.id)),
      usedQuestions: [],
      usedTasks: [],
      activatedBonusDraws: 0,
      turnStage: 'ready',
      turnSerial: 0,
      dieRoll: null,
      hasRerolledThisTurn: false,
      hasUsedStoredCardThisTurn: false,
      pendingCard: null,
      pendingBonus: null,
      finishingPlayerId: null,
      showAnswer: false,
      log: []
    };

    startPlayerTurn(getCurrentPlayer(), false);
    logEvent(`Жеребьёвка завершена. Первым ходит ${getCurrentPlayer().name}.`);
    logEvent(`Норма на участника: ${qQuota} вопросов и ${tQuota} практических заданий.`);
    saveState();
    render();
  }

  function startPlayerTurn(player, addLog = true) {
    if (!player) return;
    player.turnsTaken += 1;
    state.turnSerial += 1;
    state.turnStage = 'ready';
    state.dieRoll = null;
    state.hasRerolledThisTurn = false;
    state.hasUsedStoredCardThisTurn = false;
    if (addLog) logEvent(`Ход команды «${player.name}».`);
  }

  function advanceTurn() {
    if (!state || state.mode !== 'playing') return;
    const total = state.order.length;
    for (let attempt = 0; attempt < total * 2; attempt++) {
      state.orderIndex = (state.orderIndex + 1) % total;
      const player = getPlayer(state.order[state.orderIndex]);
      if (!player || player.finished) continue;
      if (player.skipNext) {
        player.skipNext = false;
        logEvent(`${player.name}: ход пропущен из-за карточки «Рация заглушена».`);
        continue;
      }
      state.currentPlayerId = player.id;
      startPlayerTurn(player, true);
      saveState();
      render();
      return;
    }
    // Все участники завершили маршрут — партия заканчивается.
    finishGame();
  }

  function endTurn() {
    if (!state || state.mode !== 'playing') return;
    if (state.pendingCard || state.pendingBonus) return;
    const player = getCurrentPlayer();
    if (!player) return;
    if (state.turnStage !== 'action' && state.turnStage !== 'finishedThisTurn') {
      showToast('Сначала завершите текущие действия хода.');
      return;
    }
    if (player.finished && state.turnStage !== 'finishedThisTurn') return;
    advanceTurn();
  }

  function rollDice() {
    const player = getCurrentPlayer();
    if (!player || state.turnStage !== 'ready') return;
    state.dieRoll = 1 + Math.floor(Math.random() * 6);
    state.turnStage = 'rolled';
    logEvent(`${player.name}: выпало ${state.dieRoll}.`);
    saveState();
    render();
  }

  function rerollDice() {
    const player = getCurrentPlayer();
    if (!player || state.turnStage !== 'rolled' || state.hasRerolledThisTurn || player.rerolls <= 0) return;
    player.rerolls -= 1;
    state.hasRerolledThisTurn = true;
    const previous = state.dieRoll;
    state.dieRoll = 1 + Math.floor(Math.random() * 6);
    logEvent(`${player.name}: использовал переброс (${previous} → ${state.dieRoll}).`);
    saveState();
    render();
  }

  function commitRoll() {
    const player = getCurrentPlayer();
    if (!player || state.turnStage !== 'rolled' || !state.dieRoll) return;
    const oldPosition = player.position;
    player.position = Math.min(finishIndex, player.position + state.dieRoll);
    state.turnStage = 'resolving';
    logEvent(`${player.name}: перемещение ${path[oldPosition]?.label || path[oldPosition]?.number || 'СТАРТ'} → ${describePosition(player.position)}.`);
    saveState();
    processLanding('landing');
  }

  function describePosition(position) {
    const cell = path[position];
    if (!cell) return 'неизвестная клетка';
    if (cell.kind === 'start') return 'СТАРТ';
    if (cell.kind === 'finish') return 'ФИНИШ';
    if (cell.kind === 'number') return `клетка ${cell.number}`;
    const labels = { question: 'клетка с вопросом', task: 'клетка с заданием', bonus: 'бонусная клетка' };
    return labels[cell.kind] || 'специальная клетка';
  }

  function afterLanding(resume) {
    if (resume === 'finish') {
      continueFinishProcess();
      return;
    }
    const player = getCurrentPlayer();
    if (!player) return;
    if (player.position >= finishIndex) {
      beginFinish(player);
      return;
    }
    state.turnStage = 'action';
    saveState();
    render();
  }

  function processLanding(resume = 'landing') {
    const player = resume === 'finish' ? getPlayer(state.finishingPlayerId) : getCurrentPlayer();
    if (!player) return;

    if (player.position >= finishIndex) {
      if (resume === 'finish') continueFinishProcess();
      else beginFinish(player);
      return;
    }

    const cell = path[player.position];
    if (!cell || !['question', 'task', 'bonus'].includes(cell.kind)) {
      afterLanding(resume);
      return;
    }

    if (player.activatedCells.includes(cell.id)) {
      logEvent(`${player.name}: клетка ${cell.id} уже активировалась для этой команды; повторного события нет.`);
      afterLanding(resume);
      return;
    }
    player.activatedCells.push(cell.id);

    if (cell.kind === 'question' || cell.kind === 'task') {
      if (!canDrawForQuota(player, cell.kind)) {
        logEvent(`${player.name}: гарантированная норма типа «${cell.kind === 'question' ? 'вопрос' : 'задание'}» уже получена; клетка пройдена без карточки.`);
        afterLanding(resume);
        return;
      }
      const cardId = drawFromDeck(cell.kind);
      if (!cardId) {
        logEvent(`В общей колоде больше нет карточек типа «${cell.kind}».`);
        afterLanding(resume);
        return;
      }
      setCountFor(player, cell.kind, countFor(player, cell.kind) + 1);
      state.usedQuestions = state.usedQuestions || [];
      state.usedTasks = state.usedTasks || [];
      if (cell.kind === 'question') state.usedQuestions.push(cardId);
      else state.usedTasks.push(cardId);
      logEvent(`${player.name}: открыта ${cell.kind === 'question' ? 'теоретическая карточка' : 'практическая карточка'} (${cell.id}).`);
      openCard(cell.kind, cardId, player.id, 'field', resume);
      return;
    }

    const bonus = randomItem(DATA.bonuses);
    logEvent(`${player.name}: бонусная клетка — ${bonus.title}`);
    state.pendingBonus = { bonus: { ...bonus }, ownerId: player.id, resume };
    saveState();
    render();
  }

  function openCard(kind, cardId, ownerId, source, resume, resumeStage = null, countsTowardQuota = true) {
    const card = getCard(kind, cardId);
    if (!card) {
      showToast('Не удалось найти карточку. Проверьте колоду.');
      if (resume === 'finish') continueFinishProcess();
      else if (resume === 'landing') afterLanding('landing');
      return;
    }
    state.pendingCard = {
      kind,
      cardId,
      ownerId,
      source,
      resume,
      resumeStage,
      countsTowardQuota,
      phase: 'owner',
      selectedInterceptorId: null
    };
    state.showAnswer = false;
    saveState();
    render();
  }

  function useStoredCard() {
    const player = getCurrentPlayer();
    if (!player || state.pendingCard || state.pendingBonus || state.hasUsedStoredCardThisTurn) return;
    if (!['ready', 'rolled', 'action'].includes(state.turnStage)) return;
    const index = player.storedCards.findIndex(item => item.availableFromTurn <= player.turnsTaken);
    if (index < 0) {
      showToast('Пока нет доступной сохранённой карточки.');
      return;
    }
    const [stored] = player.storedCards.splice(index, 1);
    const resumeStage = state.turnStage;
    state.hasUsedStoredCardThisTurn = true;
    logEvent(`${player.name}: использует сохранённую ${stored.kind === 'question' ? 'вопрос-карточку' : 'практическую карточку'}.`);
    openCard(stored.kind, stored.cardId, player.id, 'stored', 'turn', resumeStage, stored.countsTowardQuota);
  }

  function ownerAnswer(result) {
    const pending = state?.pendingCard;
    if (!pending || pending.phase !== 'owner') return;
    const owner = getPlayer(pending.ownerId);
    if (!owner) return;

    if (result === 'correct') {
      const points = pending.kind === 'question' ? 1 : 2;
      owner.score += points;
      logEvent(`${owner.name}: правильный ответ на ${pending.kind === 'question' ? 'вопрос' : 'задание'}, +${points} балл${points === 1 ? '' : 'а'}.`);
      closePendingCard();
      return;
    }
    if (result === 'partial' && pending.kind === 'task') {
      owner.score += 1;
      logEvent(`${owner.name}: частично выполнено практическое задание, +1 балл.`);
      closePendingCard();
      return;
    }
    pending.phase = 'intercept';
    pending.selectedInterceptorId = null;
    logEvent(`${owner.name}: ответ неверный или отсутствует. Открыта одна попытка перехвата.`);
    saveState();
    render();
  }

  function selectedInterceptorId() {
    return $('#interceptorSelect')?.value || '';
  }

  function resolveIntercept(correct) {
    const pending = state?.pendingCard;
    if (!pending || pending.phase !== 'intercept') return;
    const chosenId = selectedInterceptorId() || pending.selectedInterceptorId;
    if (!chosenId || chosenId === pending.ownerId) {
      showToast('Сначала выберите команду, которая первой заявила перехват.');
      return;
    }
    const team = getPlayer(chosenId);
    if (!team) return;
    if (correct) {
      team.score += 1;
      logEvent(`${team.name}: успешно перехватил карточку, +1 дополнительный балл.`);
    } else {
      logEvent(`${team.name}: попытка перехвата неуспешна. Карточка закрыта.`);
    }
    closePendingCard();
  }

  function closeInterceptWithoutAnswer() {
    const pending = state?.pendingCard;
    if (!pending || pending.phase !== 'intercept') return;
    logEvent('Ни одна команда не воспользовалась возможностью перехвата. Карточка исключена из игры.');
    closePendingCard();
  }

  function closePendingCard() {
    const pending = state.pendingCard;
    if (!pending) return;
    const { resume, resumeStage } = pending;
    state.pendingCard = null;
    state.showAnswer = false;
    if (resume === 'landing') {
      afterLanding('landing');
      return;
    }
    if (resume === 'finish') {
      continueFinishProcess();
      return;
    }
    state.turnStage = resumeStage || 'action';
    saveState();
    render();
  }

  function drawStableIsotopeCard(player) {
    const eligible = ['question', 'task'].filter(kind => canDrawBonusCard(player, kind));
    if (!eligible.length) {
      logEvent(`${player.name}: «Стабильный изотоп» — все оставшиеся карточки зарезервированы под гарантированные возможности других команд; дополнительную карточку получить нельзя.`);
      return;
    }
    const kind = randomItem(eligible);
    const cardId = drawFromDeck(kind);
    if (!cardId) return;
    const contributesToQuota = countFor(player, kind) < quotaFor(kind);
    if (contributesToQuota) setCountFor(player, kind, countFor(player, kind) + 1);
    const stored = {
      kind,
      cardId,
      availableFromTurn: player.turnsTaken + 1,
      countsTowardQuota: contributesToQuota,
      source: 'stable-isotope'
    };
    player.storedCards.push(stored);
    if (kind === 'question') state.usedQuestions.push(cardId);
    else state.usedTasks.push(cardId);
    logEvent(`${player.name}: сохранена случайная ${kind === 'question' ? 'теоретическая карточка' : 'практическая карточка'} из бонуса «Стабильный изотоп».`);
  }

  function applyBonus() {
    const pending = state?.pendingBonus;
    if (!pending) return;
    const player = getPlayer(pending.ownerId);
    if (!player) return;
    const { bonus, resume } = pending;
    state.pendingBonus = null;

    if (bonus.effect === 'move') {
      const previous = player.position;
      player.position = Math.max(0, Math.min(finishIndex, player.position + bonus.steps));
      logEvent(`${player.name}: бонус «${bonus.title}» — ${bonus.steps > 0 ? '+' : ''}${bonus.steps} клетки; новая позиция: ${describePosition(player.position)}.`);
      saveState();
      if (player.position !== previous) {
        processLanding(resume);
      } else {
        afterLanding(resume);
      }
      return;
    }

    if (bonus.effect === 'reroll') {
      player.rerolls += 1;
      logEvent(`${player.name}: получено право на переброс. Всего доступно: ${player.rerolls}.`);
    } else if (bonus.effect === 'extra-card') {
      drawStableIsotopeCard(player);
    } else if (bonus.effect === 'skip') {
      if (!player.skipNext) {
        player.skipNext = true;
        logEvent(`${player.name}: назначен пропуск следующего хода.`);
      } else {
        logEvent(`${player.name}: пропуск следующего хода уже назначен; повторный штраф не накапливается.`);
      }
    }

    saveState();
    afterLanding(resume);
  }

  function beginFinish(player) {
    if (!player || player.finished || player.finishing) return;
    player.finishing = true;
    state.finishingPlayerId = player.id;
    state.turnStage = 'finish-clearance';
    player.skipNext = false;
    logEvent(`${player.name} достиг финиша. Проверяем гарантированные карточки и сохранённые задания.`);
    saveState();
    continueFinishProcess();
  }

  function continueFinishProcess() {
    if (!state || state.mode !== 'playing' || state.pendingCard || state.pendingBonus) return;
    const player = getPlayer(state.finishingPlayerId);
    if (!player) return;

    // Сначала команда разбирает ранее сохранённые карточки. Каждая из них — отдельное
    // завершающее действие, чтобы право «одна сохранённая карточка за ход» не терялось.
    if (player.storedCards.length) {
      const stored = player.storedCards.shift();
      logEvent(`${player.name}: завершает сохранённую карточку перед фиксацией финиша.`);
      openCard(stored.kind, stored.cardId, player.id, 'stored-finish', 'finish', null, stored.countsTowardQuota);
      return;
    }

    const missing = [];
    if (player.questionsAssigned < state.questionQuota) missing.push('question');
    if (player.tasksAssigned < state.taskQuota) missing.push('task');

    if (missing.length) {
      const kind = randomItem(missing);
      const cardId = drawFromDeck(kind);
      if (!cardId) {
        logEvent(`${player.name}: не удалось выдать недостающую карточку из общей колоды; требуется проверка данных.`);
        player.finished = true;
        player.finishing = false;
        state.finishingPlayerId = null;
        afterFinishClearance(player);
        return;
      }
      setCountFor(player, kind, countFor(player, kind) + 1);
      if (kind === 'question') state.usedQuestions.push(cardId);
      else state.usedTasks.push(cardId);
      logEvent(`${player.name}: финишная компенсация — выдана недостающая ${kind === 'question' ? 'теоретическая карточка' : 'практическая карточка'}.`);
      openCard(kind, cardId, player.id, 'finish', 'finish');
      return;
    }

    player.finished = true;
    player.finishing = false;
    state.finishingPlayerId = null;
    logEvent(`${player.name}: финиш подтверждён. Получено вопросов: ${player.questionsAssigned}/${state.questionQuota}; заданий: ${player.tasksAssigned}/${state.taskQuota}.`);
    afterFinishClearance(player);
  }

  function afterFinishClearance(player) {
    if (state.players.every(item => item.finished)) {
      finishGame();
      return;
    }
    state.turnStage = 'finishedThisTurn';
    saveState();
    render();
  }

  function finishGame() {
    state.mode = 'finished';
    state.turnStage = 'complete';
    state.pendingCard = null;
    state.pendingBonus = null;
    logEvent('Все участники достигли финиша. Партия завершена.');
    saveState();
    render();
  }

  function useCurrentSavedCardCount(player) {
    return player.storedCards.filter(item => item.availableFromTurn <= player.turnsTaken).length;
  }

  function render() {
    if (!state) return;
    $('#setupScreen').classList.add('hidden');
    document.body.classList.toggle('game-session-active', state.mode === 'playing');
    $('#gameScreen').classList.toggle('hidden', state.mode !== 'playing');
    $('#resultScreen').classList.toggle('hidden', state.mode !== 'finished');
    if (state.mode === 'finished') {
      renderResults();
    } else {
      renderBoard();
      renderCurrentPlayer();
      renderControls();
      renderScoreboard();
      renderLog();
      renderToolbar();
    }
    renderModal();
    saveState();
  }

  function renderToolbar() {
    const current = getCurrentPlayer();
    $('#gameHeading').textContent = state.participantMode === 'teams' ? 'Игровое поле · командная игра' : 'Игровое поле · индивидуальная игра';
    $('#turnOrderLabel').textContent = `Очередь: ${state.order.map(id => getPlayer(id)?.name).filter(Boolean).join(' → ')}`;
    const status = current?.finished ? 'Финиш' : state.turnStage === 'finish-clearance' ? 'Финишная проверка' : 'Партия идёт';
    $('#gameStatus').textContent = status;
  }

  function renderBoard() {
    const board = $('#board');
    const current = getCurrentPlayer();
    if (window.VectorBoardRenderer) {
      window.VectorBoardRenderer.render(board, {
        players: state.players.map(player => ({
          id: player.id,
          name: player.name,
          color: player.color,
          avatar: player.avatar,
          position: player.position
        })),
        activePosition: current?.position ?? null,
        activatedCellIds: current?.activatedCells || []
      });
      return;
    }
    board.innerHTML = '<p class="muted">Не удалось загрузить макет игрового поля. Проверьте файлы папки board/.</p>';
  }

  function renderCell(cell, current) {
    const occupants = state.players.filter(player => player.position === cell.pathIndex);
    const classes = ['cell', cell.kind];
    if (cell.connector) classes.push('connector');
    if (current?.position === cell.pathIndex) classes.push('active-cell');
    if (current?.activatedCells.includes(cell.id)) classes.push('used-by-current');
    let label = '';
    if (cell.kind === 'number') label = `<span class="cell-number">${cell.number}</span>`;
    else if (cell.kind === 'start') label = `<img class="cell-icon" src="assets/icons/radio.svg" alt=""><small>СТАРТ</small>`;
    else if (cell.kind === 'finish') label = `<img class="cell-icon" src="assets/icons/finish.svg" alt=""><small>ФИНИШ</small>`;
    else if (cell.kind === 'question') label = `<img class="cell-icon" src="assets/icons/question.svg" alt=""><small>ВОПРОС</small>`;
    else if (cell.kind === 'task') label = `<img class="cell-icon" src="assets/icons/challenge.svg" alt=""><small>ЗАДАНИЕ</small>`;
    else if (cell.kind === 'bonus') label = `<img class="cell-icon" src="assets/icons/bonus.svg" alt=""><small>БОНУС</small>`;
    const title = cell.kind === 'number' ? `Клетка ${cell.number}` : cell.kind === 'start' ? 'Старт' : cell.kind === 'finish' ? 'Финиш' : ({ question: 'Теоретический вопрос', task: 'Практическое задание', bonus: 'Бонусная карточка' }[cell.kind]);
    return `<div class="${classes.join(' ')}" data-cell-id="${escapeHtml(cell.id)}" title="${escapeHtml(title)}">${label}<div class="tokens">${occupants.map(player => `<span class="token" title="${escapeHtml(player.name)}" style="--token-color:${player.color}"><img src="assets/tokens/alien-${String(player.avatar || 1).padStart(2, '0')}.svg" alt="${escapeHtml(player.name)}"></span>`).join('')}</div></div>`;
  }

  function renderCurrentPlayer() {
    const panel = $('#currentPlayerPanel');
    const player = getCurrentPlayer();
    if (!player) {
      panel.innerHTML = '<p class="muted small">Нет активного участника.</p>';
      return;
    }
    const storedCards = player.storedCards.length;
    const usableCards = useCurrentSavedCardCount(player);
    const position = path[player.position];
    const positionLabel = position?.kind === 'finish' ? 'Финиш' : position?.kind === 'start' ? 'Старт' : position?.kind === 'number' ? `№ ${position.number}` : ({ question: 'Вопрос', task: 'Задание', bonus: 'Бонус' }[position?.kind] || '—');
    panel.innerHTML = `
      <div class="player-hud-main">
        <img class="current-player-avatar" src="assets/tokens/alien-${String(player.avatar || 1).padStart(2, '0')}.svg" alt="">
        <div class="player-hud-name">
          <span class="eyebrow">${player.finished ? 'МАРШРУТ ЗАВЕРШЁН' : 'СЕЙЧАС ХОДИТ'}</span>
          <strong>${escapeHtml(player.name)}</strong>
          <span class="player-hud-position">${escapeHtml(positionLabel)} · шаг ${player.position + 1} / ${path.length}</span>
        </div>
        <div class="player-hud-score"><strong>${player.score}</strong><span>БАЛЛЫ</span></div>
      </div>
      <div class="player-hud-meta">
        <span class="hud-chip hud-chip-question"><i></i>ВОПРОСЫ ${player.questionsAssigned}/${state.questionQuota}</span>
        <span class="hud-chip hud-chip-task"><i></i>ЗАДАНИЯ ${player.tasksAssigned}/${state.taskQuota}</span>
        <span class="hud-chip"><b>↻</b>ПЕРЕБРОСЫ ${player.rerolls}</span>
        <span class="hud-chip"><b>▤</b>СОХРАНЕНО ${storedCards}${usableCards !== storedCards ? ` · ДОСТУПНО ${usableCards}` : ''}</span>
        <span class="hud-chip ${player.skipNext ? 'hud-chip-warning' : ''}"><b>Ⅱ</b>ПРОПУСК ${player.skipNext ? 'ОЖИДАЕТ' : 'НЕТ'}</span>
      </div>`;
  }

  function renderControls() {
    const panel = $('#turnControls');
    const player = getCurrentPlayer();
    if (!player) {
      panel.innerHTML = '<p class="muted small">Ожидание участника.</p>';
      return;
    }
    if (state.turnStage === 'finish-clearance') {
      panel.innerHTML = `<div class="turn-control-copy"><span class="eyebrow">ФИНИШНАЯ ПРОВЕРКА</span><strong>${escapeHtml(player.name)}</strong><span>Подготавливаем гарантированные карточки.</span></div><div class="turn-control-actions"><span class="die-face die-face-finish">✓</span></div>`;
      return;
    }
    if (state.turnStage === 'finishedThisTurn') {
      panel.innerHTML = `<div class="turn-control-copy"><span class="eyebrow">МАРШРУТ ЗАВЕРШЁН</span><strong>${escapeHtml(player.name)} на финише</strong><span>Остальные экипажи продолжают движение.</span></div><div class="turn-control-actions"><button class="button button-primary" data-action="end-turn">Передать ход →</button></div>`;
      return;
    }
    if (player.finished) {
      panel.innerHTML = '<div class="turn-control-copy"><span class="eyebrow">ОЖИДАНИЕ</span><strong>Команда завершила маршрут</strong><span>Ожидаем остальных участников.</span></div>';
      return;
    }

    const canUseStored = useCurrentSavedCardCount(player) > 0 && !state.hasUsedStoredCardThisTurn && ['ready', 'rolled', 'action'].includes(state.turnStage);
    let diceHtml = '';
    if (state.turnStage === 'ready') {
      diceHtml = `<div class="turn-control-copy"><span class="eyebrow">КОМАНДА / БРОСОК</span><strong>Готовы к следующему шагу?</strong><span>Кубик определит перемещение от 1 до 6 клеток.</span></div><div class="turn-control-actions"><div class="die-face">🎲</div><button class="button button-primary" data-action="roll-dice">Бросить кубик</button></div>`;
    } else if (state.turnStage === 'rolled') {
      diceHtml = `<div class="turn-control-copy"><span class="eyebrow">РЕЗУЛЬТАТ БРОСКА</span><strong>Выпало ${state.dieRoll}</strong><span>Оставьте результат или используйте накопленный переброс.</span></div><div class="turn-control-actions"><div class="die-face die-face-result">${state.dieRoll}</div><button class="button button-primary" data-action="commit-roll">Переместить фишку</button>${player.rerolls > 0 && !state.hasRerolledThisTurn ? '<button class="button button-secondary button-reroll" data-action="reroll-dice">↻ Переброс</button>' : ''}</div>`;
    } else {
      diceHtml = `<div class="turn-control-copy"><span class="eyebrow">ПЕРЕМЕЩЕНИЕ ВЫПОЛНЕНО</span><strong>${escapeHtml(describePosition(player.position))}</strong><span>Проверьте событие клетки и передайте ход.</span></div><div class="turn-control-actions"><div class="die-face die-face-finish">✓</div><button class="button button-primary" data-action="end-turn">Завершить ход →</button></div>`;
    }
    panel.innerHTML = `<div class="turn-controls-inner">${diceHtml}${canUseStored ? '<button class="button button-secondary stored-card-action" data-action="use-stored-card">▤ Использовать сохранённую карточку</button>' : ''}</div>`;
  }

  function renderScoreboard() {
    const sorted = [...state.players].sort((a, b) => b.score - a.score || a.name.localeCompare(b.name, 'ru'));
    $('#scoreboard').innerHTML = `<div class="score-list">${sorted.map((player, index) => `
      <div class="score-entry ${index === 0 && player.score > 0 ? 'winner' : ''}">
        <span class="score-rank">${index + 1}</span>
        <span class="team-name"><img class="score-avatar" src="assets/tokens/alien-${String(player.avatar || 1).padStart(2, '0')}.svg" alt=""><span>${escapeHtml(player.name)}${player.finished ? ' · финиш' : ''}</span></span>
        <strong>${player.score}</strong>
      </div>`).join('')}</div>`;
  }

  function renderLog() {
    const entries = state.log || [];
    $('#eventLog').innerHTML = entries.length
      ? entries.map(entry => `<li><span class="muted">${escapeHtml(entry.time)}</span> — ${escapeHtml(entry.message)}</li>`).join('')
      : '<li class="empty-log">Пока нет событий.</li>';
  }

  function renderModal() {
    const root = $('#modalRoot');
    if (state?.pendingCard) {
      root.innerHTML = renderCardModal(state.pendingCard);
      return;
    }
    if (state?.pendingBonus) {
      root.innerHTML = renderBonusModal(state.pendingBonus);
      return;
    }
    root.innerHTML = '';
  }

  function renderCardModal(pending) {
    const card = getCard(pending.kind, pending.cardId);
    const owner = getPlayer(pending.ownerId);
    if (!card || !owner) return '';
    const isQuestion = pending.kind === 'question';
    const title = isQuestion ? 'Теоретический вопрос' : 'Практическое задание';
    const answer = card.answer;
    const extraLabel = pending.source === 'stored' || pending.source === 'stored-finish' ? 'Сохранённая карточка' : pending.source === 'finish' ? 'Финишная карточка' : 'Карточка с игрового поля';
    if (pending.phase === 'owner') {
      return `<div class="modal-backdrop"><div class="modal-card" role="dialog" aria-modal="true" aria-label="${title}">
        <div class="modal-top"><div class="modal-title-group"><img class="modal-type-icon" src="assets/icons/${isQuestion ? 'question' : 'challenge'}.svg" alt=""><div><p class="modal-kicker">${escapeHtml(extraLabel)} · ${escapeHtml(owner.name)}</p><h2>${title}</h2></div></div><button class="modal-close" data-action="show-card-answer" aria-label="Показать ответ">?</button></div>
        <div class="question-surface"><p class="prompt">${escapeHtml(card.prompt)}</p></div>
        ${state.showAnswer ? `<div class="answer-box"><strong>Ответ для ведущего</strong><br>${escapeHtml(answer)}</div>` : `<button class="text-button" data-action="show-card-answer">Показать правильный ответ (только ведущему)</button>`}
        <div class="modal-actions">
          <button class="button button-success" data-action="owner-correct">Верно · +${isQuestion ? 1 : 2}</button>
          ${!isQuestion ? '<button class="button button-secondary" data-action="owner-partial">Частично · +1</button>' : ''}
          <button class="button button-danger" data-action="owner-wrong">Неверно / нет ответа</button>
        </div>
        <p class="modal-hint">После неверного ответа остальные команды получают одну возможность перехвата. Ведущий вручную выбирает команду, которая первой заявила ответ.</p>
      </div></div>`;
    }
    const eligible = state.players.filter(player => player.id !== pending.ownerId);
    const options = eligible.map(player => `<option value="${player.id}" ${pending.selectedInterceptorId === player.id ? 'selected' : ''}>${escapeHtml(player.name)}${player.finished ? ' (финиш)' : ''}</option>`).join('');
    return `<div class="modal-backdrop"><div class="modal-card" role="dialog" aria-modal="true" aria-label="Перехват ответа">
      <div class="modal-top"><div class="modal-title-group"><img class="modal-type-icon" src="assets/icons/radio.svg" alt=""><div><p class="modal-kicker">ОДНА ПОПЫТКА ДЛЯ ОСТАЛЬНЫХ КОМАНД</p><h2>Перехват карточки</h2></div></div><span class="status-pill">ОЖИДАЕТ РЕШЕНИЯ</span></div>
      <div class="question-surface"><p class="prompt">${escapeHtml(card.prompt)}</p></div>
      <div class="intercept-box"><h3>Кто первым отреагировал?</h3><p class="small muted">Ведущий выбирает первую команду, которая заявила ответ.</p>
        <div class="intercept-controls"><select class="input-control" id="interceptorSelect"><option value="">Выберите команду</option>${options}</select><button class="button button-secondary" data-action="show-card-answer">Ответ ведущему</button></div>
        ${state.showAnswer ? `<div class="answer-box"><strong>Правильный ответ</strong><br>${escapeHtml(answer)}</div>` : ''}
      </div>
      <div class="modal-actions">
        <button class="button button-success" data-action="intercept-correct">Перехват верный · +1</button>
        <button class="button button-danger" data-action="intercept-wrong">Перехват неверный · 0</button>
        <button class="button button-quiet" data-action="intercept-none">Никто не ответил</button>
      </div>
      <p class="modal-hint">После одной попытки карточка навсегда исключается из общей колоды.</p>
    </div></div>`;
  }

  function renderBonusModal(pending) {
    const bonus = pending.bonus;
    const owner = getPlayer(pending.ownerId);
    return `<div class="modal-backdrop"><div class="modal-card" role="dialog" aria-modal="true" aria-label="Бонусная карточка">
      <div class="modal-top"><div class="modal-title-group"><img class="modal-type-icon" src="assets/icons/bonus.svg" alt=""><div><p class="modal-kicker">БОНУСНАЯ КАРТОЧКА · ${escapeHtml(owner?.name || '')}</p><h2>Случайное событие</h2></div></div><span class="status-pill">БОНУС</span></div>
      <div class="bonus-card"><div class="bonus-icon"><img src="assets/icons/${bonus.effect === 'reroll' ? 'reroll' : bonus.effect === 'extra-card' ? 'isotope' : bonus.effect === 'skip' ? 'radio' : bonus.steps > 0 ? 'bonus' : 'challenge'}.svg" alt=""></div><h2>${escapeHtml(bonus.title)}</h2><p>${escapeHtml(bonus.text)}</p></div>
      <div class="modal-actions"><button class="button button-primary button-wide" data-action="apply-bonus">Применить бонус</button></div>
      <p class="modal-hint">После применения бонусная карточка возвращается в общую колоду и может выпасть снова.</p>
    </div></div>`;
  }

  function renderResults() {
    const sorted = [...state.players].sort((a, b) => b.score - a.score || a.name.localeCompare(b.name, 'ru'));
    const highest = sorted[0]?.score ?? 0;
    const winners = sorted.filter(player => player.score === highest);
    const winnerNames = winners.map(player => escapeHtml(player.name)).join(', ');
    $('#resultScreen').innerHTML = `
      <div class="result-header"><div class="trophy">🏆</div><p class="eyebrow">Партия завершена</p><h2>Итоговый рейтинг</h2><p class="muted">Все участники достигли финиша. Победитель определяется по сумме баллов.</p></div>
      <div class="result-winner"><p class="eyebrow">${winners.length > 1 ? 'Победители' : 'Победитель'}</p><span class="winner-name">${winnerNames || '—'}</span><strong>${highest} баллов</strong></div>
      <table class="result-table"><thead><tr><th>Место</th><th>Участник</th><th>Вопросы</th><th>Задания</th><th>Баллы</th></tr></thead><tbody>
        ${sorted.map((player, index) => `<tr><td>${index + 1}</td><td>${escapeHtml(player.name)}</td><td>${player.questionsAssigned}</td><td>${player.tasksAssigned}</td><td>${player.score}</td></tr>`).join('')}
      </tbody></table>
      <div class="result-actions"><button class="button button-primary" data-action="new-game">Новая партия</button><button class="button button-secondary" data-action="show-final-log">Показать историю</button></div>
      <div id="finalLog" class="hidden" style="max-width:800px;margin:22px auto 0"><h3>История партии</h3><ol class="event-log">${state.log.map(entry => `<li><span class="muted">${escapeHtml(entry.time)}</span> — ${escapeHtml(entry.message)}</li>`).join('')}</ol></div>`;
  }

  function showRules() {
    const root = $('#modalRoot');
    root.innerHTML = `<div class="modal-backdrop"><div class="modal-card wide" role="dialog" aria-modal="true" aria-label="Правила игры">
      <div class="modal-top"><div><p class="modal-kicker">Памятка ведущему</p><h2>Правила цифровой игры</h2></div><button class="modal-close" data-action="close-modal">×</button></div>
      <div class="rules-content">
        <h3>Ход и перемещение</h3><ul><li>Порядок участников определяется случайной жеребьёвкой в начале партии.</li><li>Кубик выдаёт случайное значение от 1 до 6. Все клетки, в том числе специальные и переходные, считаются одним шагом.</li><li>Если выпавшее значение превышает расстояние до финиша, фишка останавливается на финише; лишние шаги не переносятся.</li><li>Промежуточные клетки не активируются — проверяется только конечная клетка.</li></ul>
        <h3>Специальные клетки</h3><ul><li>Чёрная клетка — вопрос; красная — практическое задание; жёлтый треугольник — случайный бонус.</li><li>Специальная клетка может активироваться для каждой команды один раз. Для другой команды она остаётся активной.</li><li>Если квота команды по вопросам или заданиям уже закрыта, клетка проходится без выдачи карточки.</li></ul>
        <h3>Общие колоды и равные возможности</h3><ul><li>Общие вопросы и задания используются один раз на всю партию. Бонусные карточки возвращаются в колоду после применения.</li><li>Гарантированная квота: целая часть от деления числа карточек соответствующего типа на число участников.</li><li>Если команда не набрала квоту на поле, на финише она получает недостающие карточки. На финише также разбираются сохранённые карточки.</li><li>«Стабильный изотоп» случайно выбирает вопрос или задание. Если команда ещё не набрала квоту, карточка засчитывается в неё; если квота закрыта — карточка может быть выдана только из резерва, не нужного другим командам.</li></ul>
        <h3>Проверка и перехват</h3><ul><li>Вопрос: правильный ответ +1. Практическое задание: выполнено +2, частично +1, не выполнено 0.</li><li>Если ответ неверный или отсутствует, остальные команды получают одну попытку перехвата. Ведущий выбирает первую отреагировавшую команду; правильный перехват приносит ей +1.</li><li>Карточка после разрешения ситуации исключается из общей колоды.</li></ul>
        <h3>Бонусы</h3><ul><li>Перемещение +3 или −5 применяется сразу; после перемещения проверяется только конечная клетка.</li><li>Переброс и сохранённая карточка хранятся у команды. За один ход можно использовать не более одной сохранённой карточки; переброс — не более одного раза за ход.</li><li>«Рация заглушена» пропускает следующий ход. Штрафы не накапливаются.</li><li>Бонусы перемещения могут привести к новой ещё не активированной специальной клетке; её событие запускается последовательно.</li></ul>
        <h3>Завершение</h3><ul><li>Финиш команды подтверждается после заполнения гарантированной квоты и разрешения всех сохранённых карточек.</li><li>Партия завершается, когда все команды достигли финиша. Побеждает участник с наибольшим количеством баллов; при равенстве фиксируется общая победа.</li></ul>
      </div>
    </div></div>`;
  }

  function newGame() {
    const hasGame = state && state.mode === 'playing';
    if (hasGame && !window.confirm('Текущая партия будет сброшена. Начать новую?')) return;
    state = null;
    localStorage.removeItem(STORAGE_KEY);
    setupParticipants = setupMode === 'teams' ? ['Команда 1', 'Команда 2'] : ['Игрок 1', 'Игрок 2'];
    $('#modalRoot').innerHTML = '';
    renderSetup();
  }

  function showFinalLog() {
    const el = $('#finalLog');
    if (el) el.classList.toggle('hidden');
  }

  function clearLog() {
    if (!state) return;
    if (!window.confirm('Очистить историю событий?')) return;
    state.log = [];
    saveState();
    renderLog();
  }

  document.addEventListener('input', event => {
    if (event.target.matches('[data-participant-index]')) {
      const index = Number(event.target.dataset.participantIndex);
      setupParticipants[index] = event.target.value;
    }
  });

  document.addEventListener('change', event => {
    if (event.target.id === 'participantMode') {
      setupMode = event.target.value;
      setupParticipants = setupParticipants.map((_, index) => `${setupMode === 'teams' ? 'Команда' : 'Игрок'} ${index + 1}`);
      renderSetup();
    }
    if (event.target.id === 'interceptorSelect' && state?.pendingCard) {
      state.pendingCard.selectedInterceptorId = event.target.value;
      saveState();
    }
  });

  document.addEventListener('click', event => {
    const button = event.target.closest('[data-action]');
    if (!button || button.disabled) return;
    const action = button.dataset.action;
    switch (action) {
      case 'add-participant': addParticipant(); break;
      case 'remove-participant': removeParticipant(Number(button.dataset.index)); break;
      case 'start-game': startGame(); break;
      case 'roll-dice': rollDice(); break;
      case 'reroll-dice': rerollDice(); break;
      case 'commit-roll': commitRoll(); break;
      case 'use-stored-card': useStoredCard(); break;
      case 'end-turn': endTurn(); break;
      case 'owner-correct': ownerAnswer('correct'); break;
      case 'owner-partial': ownerAnswer('partial'); break;
      case 'owner-wrong': ownerAnswer('wrong'); break;
      case 'intercept-correct': resolveIntercept(true); break;
      case 'intercept-wrong': resolveIntercept(false); break;
      case 'intercept-none': closeInterceptWithoutAnswer(); break;
      case 'show-card-answer':
        if (state) { state.showAnswer = !state.showAnswer; renderModal(); }
        else showRules();
        break;
      case 'apply-bonus': applyBonus(); break;
      case 'show-rules': showRules(); break;
      case 'close-modal': $('#modalRoot').innerHTML = ''; break;
      case 'new-game': newGame(); break;
      case 'show-final-log': showFinalLog(); break;
      case 'clear-log': clearLog(); break;
    }
  });

  // Открытие правил также доступно до начала партии.
  $('#participantMode').addEventListener('change', () => {});

  // При перезагрузке страницы незаконченная партия восстанавливается из localStorage.
  init();

  // Экспорт простых тестовых сведений в консоль без изменения игрового состояния.
  window.VectorWalkDiagnostics = {
    pathLength: path.length,
    finishIndex,
    numberedCells: path.filter(cell => cell.kind === 'number').length,
    questionCells: path.filter(cell => cell.kind === 'question').length,
    taskCells: path.filter(cell => cell.kind === 'task').length,
    bonusCells: path.filter(cell => cell.kind === 'bonus').length,
    questionCards: DATA.questions.length,
    taskCards: DATA.tasks.length,
    bonusCards: DATA.bonuses.length
  };
})();
