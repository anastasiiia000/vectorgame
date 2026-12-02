/* Пошаговая демонстрация для преподавателя.
   Работает отдельно от активной партии и использует те же учебные материалы data.js. */
(() => {
  'use strict';

  const DATA = window.GAME_DATA;
  if (!DATA) return;

  const $ = (selector, root = document) => root.querySelector(selector);
  const COLORS = ['#FFD84D', '#5FE2DB', '#9D7BFF', '#FF76B7'];
  const PARTICIPANTS = ['Команда «Векторы»', 'Команда «Геометры»', 'Команда «Пифагор»', 'Команда «Архимед»'];
  const STEPS = [
    'Знакомство с игрой',
    'Настройка и жеребьёвка',
    'Поле и перемещение',
    'Вопрос и перехват',
    'Практическое задание',
    'Бонусные карточки',
    'Инвентарь и финиш',
    'Итоговый рейтинг'
  ];
  const PATH = DATA.rows.flat();
  const FINISH_INDEX = PATH.length - 1;

  let openedFrom = null;
  let step = 0;
  let order = [...PARTICIPANTS];
  let demoPosition = 0;
  let demoDie = null;
  let questionState = 'waiting';
  let questionAnswerVisible = false;
  let interceptTeam = PARTICIPANTS[1];
  let taskState = 'waiting';
  let taskAnswerVisible = false;
  let questionScore = 0;
  let taskScore = 0;
  let interceptScore = 0;
  let bonusScore = 0;
  let bonusPosition = 20;
  let bonusRerolls = 0;
  let bonusExtraCards = [];
  let bonusSkip = false;
  let lastBonus = null;
  let finishCompensated = false;
  let finishAssignedQuestions = [];
  let finishAssignedTasks = [];
  let materialType = 'questions';
  let materialsVisible = false;

  function esc(value) {
    return String(value ?? '').replace(/[&<>"']/g, ch => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[ch]));
  }

  function shuffle(items) {
    const result = [...items];
    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }

  function showDemo() {
    const setup = $('#setupScreen');
    const game = $('#gameScreen');
    const result = $('#resultScreen');
    const demo = $('#demoScreen');
    if (!demo) return;
    document.body.classList.remove('game-session-active');
    openedFrom = {
      setupHidden: setup.classList.contains('hidden'),
      gameHidden: game.classList.contains('hidden'),
      resultHidden: result.classList.contains('hidden')
    };
    setup.classList.add('hidden');
    game.classList.add('hidden');
    result.classList.add('hidden');
    $('#modalRoot').innerHTML = '';
    demo.classList.remove('hidden');
    step = 0;
    questionState = 'waiting';
    questionAnswerVisible = false;
    taskState = 'waiting';
    taskAnswerVisible = false;
    demoPosition = 0;
    demoDie = null;
    finishCompensated = false;
    finishAssignedQuestions = [];
    finishAssignedTasks = [];
    materialsVisible = false;
    render();
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  function closeDemo() {
    const demo = $('#demoScreen');
    if (!demo) return;
    demo.classList.add('hidden');
    if (openedFrom) {
      document.body.classList.toggle('game-session-active', !openedFrom.gameHidden);
      $('#setupScreen').classList.toggle('hidden', openedFrom.setupHidden);
      $('#gameScreen').classList.toggle('hidden', openedFrom.gameHidden);
      $('#resultScreen').classList.toggle('hidden', openedFrom.resultHidden);
    } else {
      $('#setupScreen').classList.remove('hidden');
    }
    openedFrom = null;
  }

  function renderHeader() {
    const progress = ((step + 1) / STEPS.length) * 100;
    return `
      <header class="demo-header panel">
        <div>
          <p class="eyebrow">Демонстрационный режим · для преподавателя</p>
          <h2>Как работает «Векторный маршрут»</h2>
          <p class="muted small">Пошаговое знакомство с экранами, правилами и учебными материалами. Демонстрация не изменяет текущую партию.</p>
          <div class="demo-progress" aria-label="Прогресс демонстрации"><div class="demo-progress-fill" style="width:${progress}%"></div></div>
        </div>
        <div class="demo-header-actions">
          <button class="button button-secondary" data-demo-action="materials-toggle">${materialsVisible ? 'Скрыть материалы' : 'Учебные материалы'}</button>
          <button class="button button-quiet" data-demo-action="close">Вернуться</button>
        </div>
      </header>`;
  }

  function renderStepNav() {
    return `<nav class="demo-steps panel" aria-label="Шаги демонстрации">
      ${STEPS.map((title, index) => `
        <button class="demo-step-button ${index === step ? 'active' : ''}" data-demo-action="go-step" data-step="${index}" aria-current="${index === step ? 'step' : 'false'}">
          <span class="demo-step-number">${index + 1}</span><span>${esc(title)}</span>
        </button>`).join('')}
    </nav>`;
  }

  function renderBoard(positions = [4, 19, 34, 52], activePosition = null) {
    const demoPlayers = positions.map((position, pIndex) => ({
      id: `demo-player-${pIndex + 1}`,
      name: PARTICIPANTS[pIndex % PARTICIPANTS.length],
      color: COLORS[pIndex % COLORS.length],
      avatar: pIndex + 1,
      position
    }));
    const boardMarkup = window.VectorBoardRenderer
      ? window.VectorBoardRenderer.renderMarkup({ players: demoPlayers, activePosition })
      : '<div class="demo-board-fallback">Макет игрового поля не загружен.</div>';
    return `<div class="demo-board-wrap">${boardMarkup}</div>`;
  }

  function renderSetupStep() {
    return `
      <h3>1. Подготовка партии</h3>
      <p class="demo-lead">Преподаватель выбирает командный или индивидуальный формат, задаёт названия участников и запускает жеребьёвку. В демонстрации используются четыре условные команды.</p>
      <div class="demo-grid">
        <section class="demo-card">
          <h4>Участники демонстрационной партии</h4>
          <div class="demo-order">
            ${PARTICIPANTS.map((name, i) => `<div class="demo-order-item"><i class="demo-token-dot" style="background:${COLORS[i]}"></i><span>${esc(name)}</span></div>`).join('')}
          </div>
          <div class="demo-callout">В реальной партии ведущий может добавить от 2 до 8 команд или игроков и отредактировать их названия.</div>
          <button class="button button-secondary" data-demo-action="shuffle-order">Провести жеребьёвку ещё раз</button>
        </section>
        <section class="demo-card">
          <h4>Результат жеребьёвки</h4>
          ${renderOrder()}
          <div class="demo-callout">Порядок определяется случайно и остаётся постоянным до конца партии. Участники, достигшие финиша, пропускаются в очереди.</div>
        </section>
      </div>
      <div class="demo-score-grid" style="margin-top:13px">
        <div class="demo-metric"><span>Теоретические вопросы</span><strong>25</strong><span>общая колода</span></div>
        <div class="demo-metric"><span>Практические задания</span><strong>8</strong><span>общая колода</span></div>
        <div class="demo-metric"><span>Бонусные карточки</span><strong>12</strong><span>с возвращением</span></div>
      </div>`;
  }

  function renderOrder() {
    return `<div class="demo-order">${order.map((name, index) => {
      const colorIndex = PARTICIPANTS.indexOf(name);
      return `<div class="demo-order-item"><strong>${index + 1}</strong><img class="demo-order-avatar" src="assets/tokens/alien-${String(Math.max(0, colorIndex) + 1).padStart(2, '0')}.svg" alt="">${esc(name)}</div>`;
    }).join('')}</div>`;
  }

  function renderFieldStep() {
    const currentCell = PATH[demoPosition];
    return `
      <h3>2. Игровое поле и перемещение</h3>
      <p class="demo-lead">На экране отображается непрерывная космическая трасса из 146 последовательных позиций. Номерные, вопросные, практические и бонусные сегменты образуют одну дорожку от старта до финиша.</p>
      <div class="demo-legend"><span><i style="background:var(--yellow)"></i>Вопрос</span><span><i style="background:var(--violet)"></i>Практическое задание</span><span><i style="background:var(--cyan)"></i>Бонус</span><span><i style="background:#e5f8ff"></i>Номерные клетки</span></div>
      ${renderBoard([demoPosition, 18, 38, 63], demoPosition)}
      <div class="demo-grid">
        <section class="demo-card">
          <h4>Пример броска кубика</h4>
          <div class="demo-dice-row"><div class="demo-die">${demoDie ?? '🎲'}</div><div><strong>${demoDie === null ? 'Бросок ещё не выполнен' : `Выпало ${demoDie}`}</strong><p>${demoDie === null ? 'Нажмите кнопку, чтобы смоделировать ход.' : `Фишка переместилась на позицию ${currentCell?.number ? `№ ${currentCell.number}` : currentCell?.kind === 'finish' ? 'ФИНИШ' : currentCell?.kind === 'start' ? 'СТАРТ' : 'специальную клетку'}.`}</p></div></div>
          <button class="button button-primary" data-demo-action="roll-move">Смоделировать бросок кубика</button>
        </section>
        <section class="demo-card">
          <h4>Что проверяет система</h4>
          <p>После перемещения анализируется только конечная клетка. Промежуточные специальные клетки не запускают события. Если значение кубика превышает остаток пути, фишка останавливается на финише.</p>
          <div class="demo-callout">Позиция команды в демонстрации не связана с настоящей партией и может изменяться кнопкой броска.</div>
        </section>
      </div>`;
  }

  function renderQuestionStep() {
    const card = DATA.questions[0];
    const answerPanel = questionAnswerVisible ? `<div class="answer-box demo-answer"><strong>Ответ для ведущего:</strong><br>${esc(card.answer)}</div>` : '';
    let statePanel = '';
    if (questionState === 'waiting') {
      statePanel = `<div class="demo-actions"><button class="button button-success" data-demo-action="question-correct">Ответ верный</button><button class="button button-danger" data-demo-action="question-wrong">Ответ неверный</button><button class="button button-secondary" data-demo-action="question-no-answer">Команда не ответила</button></div>`;
    } else if (questionState === 'intercept') {
      statePanel = `<div class="intercept-box"><h4>Открыт перехват</h4><p>Ведущий выбирает первую отреагировавшую команду. Ей предоставляется одна попытка.</p><div class="intercept-controls"><select class="input-control" id="demoInterceptor">${PARTICIPANTS.slice(1).map(name => `<option ${name === interceptTeam ? 'selected' : ''}>${esc(name)}</option>`).join('')}</select><button class="button button-primary" data-demo-action="intercept-correct">Ответ перехватчика верный (+1)</button></div><div class="demo-actions"><button class="button button-danger" data-demo-action="intercept-wrong">Ответ перехватчика неверный</button><button class="button button-quiet" data-demo-action="intercept-none">Перехват не состоялся</button></div></div>`;
    } else {
      statePanel = `<div class="demo-interaction-state"><strong>Карточка завершена.</strong> ${questionState === 'owner-correct' ? 'Исходная команда получила +1 балл.' : questionState === 'intercept-correct' ? `${esc(interceptTeam)} получила +1 балл за перехват.` : 'Карточка закрыта без дополнительных баллов.'} Она исключена из общей колоды и больше не выдаётся.</div><button class="button button-secondary" data-demo-action="question-reset">Повторить демонстрацию карточки</button>`;
    }
    return `
      <h3>3. Теоретический вопрос и перехват</h3>
      <p class="demo-lead">При остановке на чёрной клетке система выбирает ещё не использованный вопрос из общей колоды. Ведущий видит вопрос и отдельно открывает ответ для проверки.</p>
      <section class="demo-card">
        <div class="panel-title-row"><span class="demo-pill">Теоретический вопрос · пример № 1</span><span class="muted small">Команда «Векторы»</span></div>
        <div class="question-surface"><p class="prompt">${esc(card.prompt)}</p></div>
        <button class="button button-quiet" data-demo-action="question-answer-toggle">${questionAnswerVisible ? 'Скрыть ответ' : 'Показать ответ ведущему'}</button>
        ${answerPanel}
        ${statePanel}
      </section>
      <div class="demo-callout">Правильный ответ основной команды: +1 балл. При неправильном ответе или отсутствии ответа открывается одна попытка перехвата. Правильный перехват приносит другой команде +1 балл.</div>
      <div class="demo-score-grid">
        <div class="demo-metric"><span>Ответ основной команды</span><strong>+1</strong><span>за верный ответ</span></div>
        <div class="demo-metric"><span>Перехват</span><strong>+1</strong><span>дополнительный балл</span></div>
        <div class="demo-metric"><span>Неверный ответ</span><strong>0</strong><span>без снятия баллов</span></div>
      </div>`;
  }

  function renderTaskStep() {
    const card = DATA.tasks[5];
    let resultText = taskState === 'correct' ? 'Начислено 2 балла.' : taskState === 'partial' ? 'Начислен 1 балл.' : taskState === 'wrong' ? 'Баллы не начислены.' : 'Оценка ещё не выставлена.';
    return `
      <h3>4. Практическое задание</h3>
      <p class="demo-lead">На красной клетке открывается случайное неиспользованное задание из общей колоды «Векторный вызов». Ведущий может показать решение и оценить полноту выполнения.</p>
      <section class="demo-card">
        <div class="panel-title-row"><span class="demo-pill">${esc(card.title)}</span><span class="muted small">Пример задания № 6</span></div>
        <div class="question-surface"><p class="prompt">${esc(card.prompt)}</p></div>
        <button class="button button-quiet" data-demo-action="task-answer-toggle">${taskAnswerVisible ? 'Скрыть решение' : 'Показать решение ведущему'}</button>
        ${taskAnswerVisible ? `<div class="answer-box demo-answer"><strong>Решение:</strong><br>${esc(card.answer)}</div>` : ''}
        <div class="demo-actions">
          <button class="button button-success" data-demo-action="task-correct">Выполнено (+2)</button>
          <button class="button button-secondary" data-demo-action="task-partial">Частично (+1)</button>
          <button class="button button-danger" data-demo-action="task-wrong">Не выполнено (0)</button>
        </div>
        <div class="demo-interaction-state">Результат демонстрационной проверки: <strong>${resultText}</strong></div>
        <button class="button button-quiet" data-demo-action="task-reset">Сбросить пример проверки</button>
      </section>
      <div class="demo-callout">Задания на построение и доказательство оценивает преподаватель устно. Автоматический ввод математического решения в этой версии не требуется.</div>`;
  }

  function bonusGroups() {
    const groups = new Map();
    DATA.bonuses.forEach((card) => {
      const key = card.effect;
      if (!groups.has(key)) groups.set(key, { ...card, count: 0 });
      groups.get(key).count += 1;
    });
    return [...groups.values()];
  }

  function renderBonusStep() {
    const groups = bonusGroups();
    const selected = lastBonus;
    const detail = selected ? `<div class="demo-interaction-state"><strong>${esc(selected.title)}</strong><br>${esc(selected.text)}<br><span class="muted">${esc(bonusEffectDescription(selected))}</span></div>` : '<div class="demo-interaction-state">Нажмите «Вытянуть случайный бонус», чтобы увидеть пример реального эффекта из колоды.</div>';
    return `
      <h3>5. Бонусные карточки</h3>
      <p class="demo-lead">Бонусная колода содержит 12 карточек пяти типов. Система выбирает карточку случайно; после применения она возвращается в колоду, поэтому повторное выпадение допустимо.</p>
      <div class="demo-bonus-list">
        ${groups.map(card => `<article class="demo-bonus-item"><strong>${esc(card.title)} <span class="demo-pill">${card.count} шт.</span></strong><p>${esc(card.text)}</p><p style="margin-top:7px"><strong>Действие:</strong> ${esc(bonusEffectDescription(card))}</p></article>`).join('')}
      </div>
      <div class="demo-card" style="margin-top:13px">
        <h4>Интерактивный пример вытягивания</h4>
        <div class="demo-actions"><button class="button button-primary" data-demo-action="draw-bonus">Вытянуть случайный бонус</button><button class="button button-secondary" data-demo-action="reset-bonus">Сбросить пример</button></div>
        ${detail}
        <div class="demo-grid" style="margin-top:10px">
          <div class="demo-metric"><span>Позиция в последовательности клеток</span><strong>${bonusPosition}</strong><span>из ${FINISH_INDEX}</span></div>
          <div class="demo-metric"><span>Сохранённые перебросы</span><strong>${bonusRerolls}</strong><span>пример инвентаря</span></div>
          <div class="demo-metric"><span>Сохранённые карточки</span><strong>${bonusExtraCards.length}</strong><span>в инвентаре</span></div>
          <div class="demo-metric"><span>Ожидающий пропуск</span><strong>${bonusSkip ? 'Да' : 'Нет'}</strong><span>одновременно не более одного</span></div>
        </div>
      </div>
      <div class="demo-callout">Мгновенные перемещения проверяют только конечную клетку. Сохранённые перебросы и карточки команда использует в любой свой последующий ход. За один ход разрешено использовать не более одного сохранённого дополнительного вопроса или задания.</div>`;
  }

  function bonusEffectDescription(card) {
    if (card.effect === 'move') return card.steps > 0 ? `Сразу переместить фишку вперёд на ${card.steps} клетки.` : `Сразу переместить фишку назад на ${Math.abs(card.steps)} клеток.`;
    if (card.effect === 'reroll') return 'Добавить одно сохранённое право на повторный бросок; не более одного переброса за ход.';
    if (card.effect === 'extra-card') return 'Случайно выбрать вопрос или практическое задание и сохранить его за командой.';
    if (card.effect === 'skip') return 'Установить один ожидающий пропуск следующего хода; повторные штрафы не накапливаются.';
    return 'Специальное событие.';
  }

  function drawBonus() {
    const card = DATA.bonuses[Math.floor(Math.random() * DATA.bonuses.length)];
    lastBonus = card;
    if (card.effect === 'move') {
      bonusPosition = Math.max(0, Math.min(FINISH_INDEX, bonusPosition + card.steps));
      bonusScore += 0;
    } else if (card.effect === 'reroll') {
      bonusRerolls += 1;
    } else if (card.effect === 'extra-card') {
      const kind = Math.random() < 0.5 ? 'question' : 'task';
      const pool = kind === 'question' ? DATA.questions : DATA.tasks;
      const chosen = pool[Math.floor(Math.random() * pool.length)];
      bonusExtraCards.push({ kind, card: chosen });
    } else if (card.effect === 'skip') {
      bonusSkip = true;
    }
    render();
  }

  function renderFinishStep() {
    const questionQuota = Math.floor(DATA.questions.length / 4);
    const taskQuota = Math.floor(DATA.tasks.length / 4);
    const assignedQuestions = finishCompensated ? questionQuota : 4;
    const assignedTasks = finishCompensated ? taskQuota : 1;
    const remainQuestions = questionQuota - assignedQuestions;
    const remainTasks = taskQuota - assignedTasks;
    const sampleQuestions = finishCompensated ? finishAssignedQuestions : DATA.questions.slice(4, 4 + Math.max(0, remainQuestions));
    const sampleTasks = finishCompensated ? finishAssignedTasks : DATA.tasks.slice(1, 1 + Math.max(0, remainTasks));
    return `
      <h3>6. Инвентарь и завершение маршрута</h3>
      <p class="demo-lead">Каждая команда хранит собственные сохранённые возможности и полученные карточки. Если к моменту финиша гарантированная квота не набрана, система предлагает недостающие карточки из общего резерва.</p>
      <div class="demo-grid">
        <section class="demo-card">
          <h4>Пример инвентаря команды</h4>
          <div class="demo-score-grid">
            <div class="demo-metric"><span>Перебросы</span><strong>2</strong><span>можно использовать в будущих ходах</span></div>
            <div class="demo-metric"><span>Сохранённые карточки</span><strong>1</strong><span>можно использовать в свой ход</span></div>
          </div>
          <div class="demo-callout">За один ход команда может использовать одну сохранённую карточку. Неиспользованные карточки не сгорают.</div>
        </section>
        <section class="demo-card">
          <h4>Финишная компенсация · 4 команды</h4>
          <div class="quota-row"><span>Гарантированная норма вопросов</span><strong>${questionQuota}</strong></div>
          <div class="quota-row"><span>Получено на поле</span><strong>${assignedQuestions}</strong></div>
          <div class="quota-row"><span>Осталось вопросов</span><strong>${remainQuestions}</strong></div>
          <div class="quota-row"><span>Гарантированная норма заданий</span><strong>${taskQuota}</strong></div>
          <div class="quota-row"><span>Получено заданий</span><strong>${assignedTasks}</strong></div>
          <div class="quota-row"><span>Осталось заданий</span><strong>${remainTasks}</strong></div>
        </section>
      </div>
      <div class="demo-card" style="margin-top:12px">
        <h4>Демонстрация выдачи недостающих карточек</h4>
        <button class="button button-primary" data-demo-action="finish-compensate" ${finishCompensated ? 'disabled' : ''}>${finishCompensated ? 'Компенсация выполнена' : 'Смоделировать финишную компенсацию'}</button>
        ${finishCompensated ? `<div class="demo-interaction-state"><strong>Недостающие карточки выданы:</strong>${sampleQuestions.length ? `<ul>${sampleQuestions.map(card => `<li>Вопрос: ${esc(card.prompt)}</li>`).join('')}</ul>` : ''}${sampleTasks.length ? `<ul>${sampleTasks.map(card => `<li>Задание: ${esc(card.title)} — ${esc(card.prompt)}</li>`).join('')}</ul>` : ''}<p>Полученные карточки проходят обычную проверку ведущим и могут быть перехвачены по общим правилам.</p></div>` : '<p class="muted small" style="margin:10px 0 0">Нажмите кнопку, чтобы показать, как система закрывает недостающую квоту.</p>'}
      </div>
      <div class="demo-callout">Финиш не означает автоматическую победу. Партия заканчивается, когда все команды завершили маршрут и обязательные карточки, а рейтинг определяется только по набранным баллам.</div>`;
  }

  function renderResultsStep() {
    const standings = [
      { name: 'Команда «Векторы»', questions: 6, tasks: 2, score: 18, color: COLORS[0] },
      { name: 'Команда «Геометры»', questions: 6, tasks: 2, score: 15, color: COLORS[1] },
      { name: 'Команда «Пифагор»', questions: 6, tasks: 2, score: 11, color: COLORS[2] },
      { name: 'Команда «Архимед»', questions: 6, tasks: 2, score: 9, color: COLORS[3] }
    ];
    return `
      <h3>7. Завершение партии и рейтинг</h3>
      <p class="demo-lead">Когда все участники достигли финиша и завершили обязательные карточки, игра формирует рейтинг. Скорость прохождения не даёт дополнительных баллов и не определяет победителя.</p>
      <section class="demo-card" style="text-align:center;padding:24px">
        <div style="font-size:38px">🏆</div><p class="eyebrow">Победитель демонстрационной партии</p><h3 style="font-size:25px;margin-bottom:4px">Команда «Векторы»</h3><p class="muted small">18 баллов · 1 место</p>
      </section>
      <section class="demo-card" style="margin-top:12px">
        <h4>Итоговая таблица</h4>
        <div style="overflow:auto"><table class="demo-ranking"><thead><tr><th>Место</th><th>Участник</th><th>Вопросы</th><th>Задания</th><th>Баллы</th></tr></thead><tbody>
          ${standings.map((item, index) => `<tr><td>${index + 1}</td><td><i class="demo-token-dot" style="display:inline-block;vertical-align:middle;margin-right:6px;background:${item.color}"></i>${esc(item.name)}</td><td>${item.questions}</td><td>${item.tasks}</td><td>${item.score}</td></tr>`).join('')}
        </tbody></table></div>
      </section>
      <div class="demo-grid" style="margin-top:12px">
        <div class="demo-card"><h4>Что сохраняет система</h4><p>Итоговые баллы, количество проверенных вопросов и заданий, использованные бонусы и порядок финиширования.</p></div>
        <div class="demo-card"><h4>Что видит преподаватель</h4><p>Рейтинг всех команд, победителя и историю событий партии. При равенстве баллов фиксируется общая победа.</p></div>
      </div>
      <div class="demo-actions"><button class="button button-primary" data-demo-action="materials-toggle">Открыть все учебные материалы</button><button class="button button-secondary" data-demo-action="restart-demo">Повторить демонстрацию</button></div>`;
  }

  function renderContent() {
    if (step === 0) {
      return `<h3>Демонстрационная версия для преподавателя</h3>
        <p class="demo-lead">Этот режим показывает, как устроена цифровая игра «Векторный маршрут», какие действия выполняет ведущий и какие учебные материалы доступны внутри платформы.</p>
        <div class="demo-grid">
          <article class="demo-card"><h4>Игровой сценарий</h4><p>Настройка участников, случайная жеребьёвка, перемещение фишек по полю, срабатывание специальных клеток и завершение партии.</p></article>
          <article class="demo-card"><h4>Работа ведущего</h4><p>Открытие вопросов и заданий, просмотр правильных ответов, оценивание, выбор команды-перехватчика и контроль бонусов.</p></article>
          <article class="demo-card"><h4>Система баллов</h4><p>Автоматическое начисление очков, учёт гарантированной квоты карточек и итоговый рейтинг.</p></article>
          <article class="demo-card"><h4>Учебные материалы</h4><p>25 теоретических вопросов, 8 практических заданий и 12 бонусных карточек с правилами применения.</p></article>
        </div>
        <div class="demo-callout"><strong>Важно:</strong> все действия в этой демонстрации условные. Они не меняют настоящую партию, не записывают результаты в сохранение и не расходуют реальные карточки.</div>
        <div class="demo-actions"><button class="button button-primary" data-demo-action="next">Начать просмотр экранов</button><button class="button button-secondary" data-demo-action="materials-toggle">Посмотреть учебные материалы</button></div>`;
    }
    if (step === 1) return renderSetupStep();
    if (step === 2) return renderFieldStep();
    if (step === 3) return renderQuestionStep();
    if (step === 4) return renderTaskStep();
    if (step === 5) return renderBonusStep();
    if (step === 6) return renderFinishStep();
    return renderResultsStep();
  }

  function renderMaterials() {
    if (!materialsVisible) return '';
    const lists = {
      questions: { title: `Теоретические вопросы · ${DATA.questions.length}`, items: DATA.questions.map((card, index) => ({ title: `Вопрос ${index + 1}`, prompt: card.prompt, answer: card.answer })) },
      tasks: { title: `Практические задания · ${DATA.tasks.length}`, items: DATA.tasks.map((card, index) => ({ title: `Задание ${index + 1}. ${card.title}`, prompt: card.prompt, answer: card.answer })) },
      bonuses: { title: `Бонусные карточки · ${DATA.bonuses.length}`, items: DATA.bonuses.map((card, index) => ({ title: `Бонус ${index + 1}. ${card.title}`, prompt: card.text, answer: bonusEffectDescription(card) })) }
    };
    const selected = lists[materialType];
    return `<section class="demo-card" style="margin-top:14px" id="demoMaterialsPanel">
      <div class="panel-title-row"><div><p class="eyebrow">Материалы преподавателя</p><h3>Карточки и ответы</h3></div><span class="demo-pill">${selected.items.length} элементов</span></div>
      <div class="demo-card-type-tabs" style="margin-top:13px">
        <button class="button button-quiet ${materialType === 'questions' ? 'active' : ''}" data-demo-action="material-type" data-type="questions">Вопросы (${DATA.questions.length})</button>
        <button class="button button-quiet ${materialType === 'tasks' ? 'active' : ''}" data-demo-action="material-type" data-type="tasks">Задания (${DATA.tasks.length})</button>
        <button class="button button-quiet ${materialType === 'bonuses' ? 'active' : ''}" data-demo-action="material-type" data-type="bonuses">Бонусы (${DATA.bonuses.length})</button>
      </div>
      <div class="demo-material-list">
        ${selected.items.map((item, index) => `<details class="demo-material-item"><summary>${esc(item.title)} · ${esc(item.prompt)}</summary><p class="demo-answer"><strong>${materialType === 'bonuses' ? 'Эффект:' : 'Ответ / решение:'}</strong><br>${esc(item.answer)}</p></details>`).join('')}
      </div>
      <p class="muted small" style="margin:10px 0 0">Ответы и решения доступны в этом демонстрационном разделе преподавателю. Участникам они не показываются автоматически.</p>
    </section>`;
  }

  function render() {
    const root = $('#demoScreen');
    if (!root || root.classList.contains('hidden')) return;
    root.innerHTML = `<div class="demo-shell">${renderHeader()}<div class="demo-layout">${renderStepNav()}<main class="demo-content panel">
      <div class="panel-title-row"><span class="demo-pill">Шаг ${step + 1} из ${STEPS.length}</span><span class="muted small">${esc(STEPS[step] || '')}</span></div>
      ${renderContent()}
      <div class="demo-nav"><button class="button button-quiet" data-demo-action="previous" ${step === 0 ? 'disabled' : ''}>← Назад</button><span class="demo-nav-label">${step + 1} / ${STEPS.length}</span><button class="button button-primary" data-demo-action="next" ${step === STEPS.length - 1 ? 'disabled' : ''}>Далее →</button></div>
    </main></div>${renderMaterials()}</div>`;
  }

  function nextStep() { step = Math.min(STEPS.length - 1, step + 1); render(); }
  function previousStep() { step = Math.max(0, step - 1); render(); }

  document.addEventListener('click', event => {
    const button = event.target.closest('[data-demo-action]');
    if (!button || button.disabled) return;
    const action = button.dataset.demoAction;
    if (action === 'open') { showDemo(); return; }
    if (action === 'close') { closeDemo(); return; }
    if (!$('#demoScreen') || $('#demoScreen').classList.contains('hidden')) return;

    switch (action) {
      case 'next': nextStep(); break;
      case 'previous': previousStep(); break;
      case 'go-step': step = Math.max(0, Math.min(STEPS.length - 1, Number(button.dataset.step))); render(); break;
      case 'shuffle-order': order = shuffle(PARTICIPANTS); render(); break;
      case 'roll-move': {
        demoDie = Math.floor(Math.random() * 6) + 1;
        demoPosition = Math.min(FINISH_INDEX, demoPosition + demoDie);
        render();
        break;
      }
      case 'question-answer-toggle': questionAnswerVisible = !questionAnswerVisible; render(); break;
      case 'question-correct': questionState = 'owner-correct'; questionScore += 1; render(); break;
      case 'question-wrong':
      case 'question-no-answer': questionState = 'intercept'; questionAnswerVisible = false; render(); break;
      case 'intercept-correct':
        interceptTeam = $('#demoInterceptor')?.value || PARTICIPANTS[1];
        questionState = 'intercept-correct'; interceptScore += 1; render(); break;
      case 'intercept-wrong': questionState = 'intercept-wrong'; render(); break;
      case 'intercept-none': questionState = 'intercept-none'; render(); break;
      case 'question-reset': questionState = 'waiting'; questionAnswerVisible = false; interceptTeam = PARTICIPANTS[1]; render(); break;
      case 'task-answer-toggle': taskAnswerVisible = !taskAnswerVisible; render(); break;
      case 'task-correct': taskState = 'correct'; taskScore = 2; render(); break;
      case 'task-partial': taskState = 'partial'; taskScore = 1; render(); break;
      case 'task-wrong': taskState = 'wrong'; taskScore = 0; render(); break;
      case 'task-reset': taskState = 'waiting'; taskScore = 0; taskAnswerVisible = false; render(); break;
      case 'draw-bonus': drawBonus(); break;
      case 'reset-bonus': bonusPosition = 20; bonusRerolls = 0; bonusExtraCards = []; bonusSkip = false; lastBonus = null; render(); break;
      case 'finish-compensate':
        finishAssignedQuestions = DATA.questions.slice(4, 4 + Math.max(0, Math.floor(DATA.questions.length / 4) - 4));
        finishAssignedTasks = DATA.tasks.slice(1, 1 + Math.max(0, Math.floor(DATA.tasks.length / 4) - 1));
        finishCompensated = true; render(); break;
      case 'materials-toggle': materialsVisible = !materialsVisible; render(); if (materialsVisible) $('#demoMaterialsPanel')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); break;
      case 'material-type': materialType = button.dataset.type; materialsVisible = true; render(); $('#demoMaterialsPanel')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); break;
      case 'restart-demo':
        step = 0; order = [...PARTICIPANTS]; demoPosition = 0; demoDie = null;
        questionState = 'waiting'; questionAnswerVisible = false; taskState = 'waiting'; taskAnswerVisible = false;
        questionScore = 0; taskScore = 0; interceptScore = 0; bonusScore = 0; bonusPosition = 20; bonusRerolls = 0; bonusExtraCards = []; bonusSkip = false; lastBonus = null; finishCompensated = false; finishAssignedQuestions = []; finishAssignedTasks = []; materialsVisible = false;
        render(); window.scrollTo({ top: 0, behavior: 'smooth' }); break;
    }
  });
})();
