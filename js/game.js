(() => {
  'use strict';

  const ELEMENTS = {
    dawn: { label: 'Dawn', symbol: '●', frequency: 523.25 },
    tide: { label: 'Tide', symbol: '≈', frequency: 587.33 },
    moss: { label: 'Moss', symbol: '◆', frequency: 659.25 },
    ember: { label: 'Ember', symbol: '▲', frequency: 783.99 },
    prism: { label: 'Prism', symbol: '✣', frequency: 880 },
  };
  const BASIC_TYPES = ['dawn', 'tide', 'moss', 'ember'];
  const BOARD_SIZE = 5;
  const STORAGE_KEY = 'threadlight-best-score';
  const AI_PROFILES = {
    guided: { baseLength: 5, maxLength: 7, pathPrisms: 2, scoreMultiplier: .9 },
    balanced: { baseLength: 6, maxLength: 9, pathPrisms: 1, scoreMultiplier: 1 },
    expert: { baseLength: 7, maxLength: 11, pathPrisms: 0, scoreMultiplier: 1.2 },
  };

  const boardElement = document.querySelector('[data-board]');
  const sequenceElement = document.querySelector('[data-sequence]');
  const scoreElement = document.querySelector('[data-score]');
  const bestElement = document.querySelector('[data-best]');
  const roundElement = document.querySelector('[data-round]');
  const difficultyElement = document.querySelector('[data-difficulty]');
  const sparksElement = document.querySelector('[data-sparks]');
  const messageElement = document.querySelector('[data-message]');
  const progressElement = document.querySelector('[data-progress-text]');
  const undoButton = document.querySelector('[data-undo]');
  const soundButton = document.querySelector('[data-sound]');
  const resultDialog = document.querySelector('[data-result]');
  const instructionsDialog = document.querySelector('[data-instructions]');

  const state = {
    board: [],
    solutionPath: [],
    sequence: [],
    selected: [],
    score: 0,
    best: readBest(),
    round: 1,
    sparks: 3,
    streak: 0,
    locked: false,
    sound: false,
    audioContext: null,
    resultMode: 'success',
    aiProfile: 'balanced',
    roundStartedAt: performance.now(),
    metrics: { attempts: 0, correct: 0, mistakes: 0, undos: 0, hints: 0 },
  };

  function randomInt(max) {
    if (window.crypto?.getRandomValues) {
      const values = new Uint32Array(1);
      window.crypto.getRandomValues(values);
      return values[0] % max;
    }
    return Math.floor(Math.random() * max);
  }

  function shuffle(items) {
    const copy = [...items];
    for (let index = copy.length - 1; index > 0; index -= 1) {
      const swapIndex = randomInt(index + 1);
      [copy[index], copy[swapIndex]] = [copy[swapIndex], copy[index]];
    }
    return copy;
  }

  function neighbours(index) {
    const row = Math.floor(index / BOARD_SIZE);
    const column = index % BOARD_SIZE;
    const values = [];
    if (row > 0) values.push(index - BOARD_SIZE);
    if (row < BOARD_SIZE - 1) values.push(index + BOARD_SIZE);
    if (column > 0) values.push(index - 1);
    if (column < BOARD_SIZE - 1) values.push(index + 1);
    return values;
  }

  function createPath(length) {
    for (let attempt = 0; attempt < 200; attempt += 1) {
      const path = [randomInt(BOARD_SIZE * BOARD_SIZE)];
      while (path.length < length) {
        const options = shuffle(neighbours(path.at(-1)).filter((index) => !path.includes(index)));
        if (!options.length) break;
        path.push(options[0]);
      }
      if (path.length === length) return path;
    }
    return [0, 1, 2, 3, 4, 9, 8, 7, 6, 11, 12].slice(0, length);
  }

  function createSequence(length) {
    const sequence = [];
    while (sequence.length < length) {
      const next = BASIC_TYPES[randomInt(BASIC_TYPES.length)];
      if (sequence.length < 2 || next !== sequence.at(-1) || next !== sequence.at(-2)) sequence.push(next);
    }
    return sequence;
  }

  function generateRound({ resetSparks = true } = {}) {
    const profile = AI_PROFILES[state.aiProfile];
    const length = Math.min(profile.baseLength + state.round - 1, profile.maxLength);
    state.sequence = createSequence(length);
    state.solutionPath = createPath(length);
    state.board = Array.from({ length: BOARD_SIZE * BOARD_SIZE }, () => BASIC_TYPES[randomInt(BASIC_TYPES.length)]);
    state.solutionPath.forEach((boardIndex, sequenceIndex) => {
      state.board[boardIndex] = state.sequence[sequenceIndex];
    });

    if (profile.pathPrisms) {
      const eligibleSteps = shuffle(Array.from({ length: Math.max(1, length - 2) }, (_, index) => index + 1));
      eligibleSteps.slice(0, profile.pathPrisms).forEach((step) => {
        state.board[state.solutionPath[step]] = 'prism';
      });
    }
    if (state.round >= 4 && state.aiProfile !== 'guided') {
      const available = state.board.map((_, index) => index).filter((index) => !state.solutionPath.includes(index));
      state.board[available[randomInt(available.length)]] = 'prism';
    }

    state.selected = [];
    state.streak = 0;
    state.locked = false;
    state.roundStartedAt = performance.now();
    state.metrics = { attempts: 0, correct: 0, mistakes: 0, undos: 0, hints: 0 };
    if (resetSparks) state.sparks = 3;
    renderBoard();
    renderSequence();
    updateInterface();
    setMessage(`${capitalize(state.aiProfile)} weave ready. Choose a ${ELEMENTS[state.sequence[0]].label} star to begin.`);
    window.dispatchEvent(new CustomEvent('threadlight:roundstart', { detail: getSnapshot() }));
  }

  function renderBoard() {
    boardElement.innerHTML = `
      <svg class="thread-layer" aria-hidden="true" preserveAspectRatio="none">
        <defs>
          <linearGradient id="thread-gradient" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stop-color="#65d9ea"/>
            <stop offset=".5" stop-color="#c8a7ff"/>
            <stop offset="1" stop-color="#ffb454"/>
          </linearGradient>
        </defs>
        <g data-lines></g>
      </svg>`;

    state.board.forEach((type, index) => {
      const row = Math.floor(index / BOARD_SIZE) + 1;
      const column = (index % BOARD_SIZE) + 1;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'star-node';
      button.dataset.index = String(index);
      button.dataset.type = type;
      button.setAttribute('aria-rowindex', String(row));
      button.setAttribute('aria-colindex', String(column));
      button.setAttribute('aria-label', `${ELEMENTS[type].label} star, row ${row}, column ${column}`);
      button.innerHTML = `<span class="node-symbol" aria-hidden="true">${ELEMENTS[type].symbol}</span>`;
      button.addEventListener('click', () => selectNode(index));
      button.addEventListener('keydown', handleBoardKeydown);
      boardElement.append(button);
    });
  }

  function renderSequence() {
    sequenceElement.innerHTML = '';
    state.sequence.forEach((type, index) => {
      const item = document.createElement('li');
      item.dataset.type = type;
      item.title = ELEMENTS[type].label;
      item.setAttribute('aria-label', `${index + 1}: ${ELEMENTS[type].label}`);
      item.textContent = ELEMENTS[type].symbol;
      if (index < state.selected.length) item.classList.add('is-complete');
      if (index === state.selected.length) item.classList.add('is-current');
      sequenceElement.append(item);
    });
  }

  function selectNode(index) {
    if (state.locked) return;
    state.metrics.attempts += 1;
    const button = boardElement.querySelector(`[data-index="${index}"]`);
    const expected = state.sequence[state.selected.length];
    const type = state.board[index];
    const previous = state.selected.at(-1);
    const isUnused = !state.selected.includes(index);
    const isAdjacent = previous === undefined || neighbours(previous).includes(index);
    const isMatch = type === expected || type === 'prism';

    if (isUnused && isAdjacent && isMatch) {
      state.metrics.correct += 1;
      state.selected.push(index);
      state.streak += 1;
      state.score += Math.round((100 + (state.streak * 20) + (state.round * 15)) * AI_PROFILES[state.aiProfile].scoreMultiplier);
      button.classList.add('is-selected');
      button.setAttribute('aria-pressed', 'true');
      playTone(type, .08);
      drawThread();
      renderSequence();
      updateInterface();

      if (state.selected.length === state.sequence.length) {
        completeRound();
      } else {
        const next = ELEMENTS[state.sequence[state.selected.length]].label;
        setMessage(`Thread held. Find an adjacent ${next} star.`);
      }
      return;
    }

    registerMistake(button, { isUnused, isAdjacent, isMatch });
  }

  function registerMistake(button, checks) {
    state.metrics.mistakes += 1;
    state.sparks -= 1;
    state.streak = 0;
    state.score = Math.max(0, state.score - 35);
    button.classList.remove('is-wrong');
    requestAnimationFrame(() => button.classList.add('is-wrong'));
    playErrorTone();
    updateInterface();

    let reason = 'That star does not match the next element.';
    if (!checks.isUnused) reason = 'That star is already part of your thread.';
    else if (!checks.isAdjacent) reason = 'The thread can only move to an edge-adjacent star.';
    setMessage(`${reason} ${state.sparks} ${state.sparks === 1 ? 'spark' : 'sparks'} remaining.`, 'error');

    if (state.sparks === 0) breakThread();
  }

  function completeRound() {
    state.locked = true;
    const bonus = Math.round((state.sparks * 125 + state.round * 80) * AI_PROFILES[state.aiProfile].scoreMultiplier);
    state.score += bonus;
    updateBest();
    updateInterface();
    setMessage(`Constellation complete. Round bonus: ${bonus}.`, 'success');
    playSuccessTone();
    state.resultMode = 'success';
    document.querySelector('[data-result-kicker]').textContent = 'Constellation complete';
    document.querySelector('[data-result-title]').textContent = 'The thread is glowing.';
    document.querySelector('[data-result-copy]').textContent = `You completed round ${state.round} with ${state.sparks} ${state.sparks === 1 ? 'spark' : 'sparks'} remaining.`;
    document.querySelector('[data-result-score]').textContent = formatScore(state.score);
    document.querySelector('[data-next-round]').textContent = 'Next weave';
    publishRoundResult(true);
    window.setTimeout(() => resultDialog.showModal(), 420);
  }

  function breakThread() {
    state.locked = true;
    state.solutionPath.forEach((index) => boardElement.querySelector(`[data-index="${index}"]`)?.classList.add('is-solution'));
    setMessage('The thread broke. The glowing outline reveals one possible route.', 'error');
    state.resultMode = 'retry';
    document.querySelector('[data-result-kicker]').textContent = 'Thread interrupted';
    document.querySelector('[data-result-title]').textContent = 'The stars are still here.';
    document.querySelector('[data-result-copy]').textContent = 'A fresh constellation will keep the same round and score. Look ahead before choosing the next matching star.';
    document.querySelector('[data-result-score]').textContent = formatScore(state.score);
    document.querySelector('[data-next-round]').textContent = 'Retry round';
    publishRoundResult(false);
    window.setTimeout(() => resultDialog.showModal(), 780);
  }

  function undoSelection() {
    if (!state.selected.length || state.locked) return;
    state.metrics.undos += 1;
    const index = state.selected.pop();
    const button = boardElement.querySelector(`[data-index="${index}"]`);
    button?.classList.remove('is-selected');
    button?.removeAttribute('aria-pressed');
    state.score = Math.max(0, state.score - 50);
    state.streak = 0;
    drawThread();
    renderSequence();
    updateInterface();
    const expected = ELEMENTS[state.sequence[state.selected.length]].label;
    setMessage(`One star released. Continue with ${expected}.`);
    button?.focus();
  }

  function drawThread() {
    const lineGroup = boardElement.querySelector('[data-lines]');
    const svg = boardElement.querySelector('.thread-layer');
    if (!lineGroup || !svg) return;
    lineGroup.innerHTML = '';
    const boardRect = boardElement.getBoundingClientRect();
    svg.setAttribute('viewBox', `0 0 ${boardRect.width} ${boardRect.height}`);

    for (let index = 1; index < state.selected.length; index += 1) {
      const from = boardElement.querySelector(`[data-index="${state.selected[index - 1]}"]`)?.getBoundingClientRect();
      const to = boardElement.querySelector(`[data-index="${state.selected[index]}"]`)?.getBoundingClientRect();
      if (!from || !to) continue;
      const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      line.setAttribute('class', 'thread-line');
      line.setAttribute('x1', String(from.left - boardRect.left + from.width / 2));
      line.setAttribute('y1', String(from.top - boardRect.top + from.height / 2));
      line.setAttribute('x2', String(to.left - boardRect.left + to.width / 2));
      line.setAttribute('y2', String(to.top - boardRect.top + to.height / 2));
      lineGroup.append(line);
    }
  }

  function updateInterface() {
    scoreElement.textContent = formatScore(state.score);
    bestElement.textContent = formatScore(state.best);
    roundElement.textContent = String(state.round);
    difficultyElement.textContent = capitalize(state.aiProfile);
    sparksElement.textContent = `${'● '.repeat(state.sparks)}${'○ '.repeat(3 - state.sparks)}`.trim();
    sparksElement.setAttribute('aria-label', `${state.sparks} ${state.sparks === 1 ? 'spark' : 'sparks'} remaining`);
    undoButton.disabled = !state.selected.length || state.locked;
    const progress = state.selected.length;
    progressElement.textContent = progress
      ? `${progress} of ${state.sequence.length} stars connected.`
      : `Choose a ${ELEMENTS[state.sequence[0]].label} star to begin.`;
  }

  function setMessage(text, type = '') {
    messageElement.textContent = text;
    messageElement.classList.toggle('is-success', type === 'success');
    messageElement.classList.toggle('is-error', type === 'error');
  }

  function formatScore(value) {
    return new Intl.NumberFormat('en-US').format(value);
  }

  function capitalize(value) {
    return value[0].toUpperCase() + value.slice(1);
  }

  function getSnapshot() {
    const duration = Math.max(1, Math.round((performance.now() - state.roundStartedAt) / 1000));
    const accuracy = state.metrics.attempts ? state.metrics.correct / state.metrics.attempts : 1;
    return {
      round: state.round,
      score: state.score,
      profile: state.aiProfile,
      duration,
      accuracy,
      ...state.metrics,
    };
  }

  function publishRoundResult(success) {
    window.dispatchEvent(new CustomEvent('threadlight:roundcomplete', {
      detail: { ...getSnapshot(), success },
    }));
  }

  function findViableContinuation() {
    const used = new Set(state.selected);
    const startStep = state.selected.length;

    function search(current, step) {
      if (step === state.sequence.length) return [];
      const expected = state.sequence[step];
      const candidates = current === undefined
        ? state.board.map((_, index) => index)
        : neighbours(current);

      for (const candidate of candidates) {
        const type = state.board[candidate];
        if (used.has(candidate) || (type !== expected && type !== 'prism')) continue;
        used.add(candidate);
        const rest = search(candidate, step + 1);
        if (rest) return [candidate, ...rest];
        used.delete(candidate);
      }
      return null;
    }

    return search(state.selected.at(-1), startStep);
  }

  function requestHint() {
    if (state.locked) return { ok: false, message: 'Begin a fresh weave before asking the Oracle.' };
    const continuation = findViableContinuation();
    if (!continuation?.length) {
      setMessage('This route has reached a dead end. Undo one star and ask again.', 'error');
      return { ok: false, message: 'The current route needs one undo before a viable hint is available.' };
    }

    const nextIndex = continuation[0];
    const node = boardElement.querySelector(`[data-index="${nextIndex}"]`);
    state.metrics.hints += 1;
    state.score = Math.max(0, state.score - 75);
    node?.classList.add('is-hint');
    window.setTimeout(() => node?.classList.remove('is-hint'), 2600);
    updateInterface();
    setMessage(`The Oracle found a viable ${ELEMENTS[state.board[nextIndex]].label} star. The signal will fade soon.`);
    node?.focus();
    return { ok: true, index: nextIndex };
  }

  function setAIProfile(profile) {
    if (profile in AI_PROFILES) state.aiProfile = profile;
  }

  function readBest() {
    try {
      return Number.parseInt(localStorage.getItem(STORAGE_KEY) || '0', 10) || 0;
    } catch {
      return 0;
    }
  }

  function updateBest() {
    if (state.score <= state.best) return;
    state.best = state.score;
    try { localStorage.setItem(STORAGE_KEY, String(state.best)); } catch { /* Local storage may be unavailable. */ }
  }

  function handleBoardKeydown(event) {
    const current = Number.parseInt(event.currentTarget.dataset.index, 10);
    const moves = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -BOARD_SIZE, ArrowDown: BOARD_SIZE };
    if (!(event.key in moves)) return;
    event.preventDefault();
    const row = Math.floor(current / BOARD_SIZE);
    const column = current % BOARD_SIZE;
    let next = current + moves[event.key];
    if (event.key === 'ArrowLeft' && column === 0) next = current;
    if (event.key === 'ArrowRight' && column === BOARD_SIZE - 1) next = current;
    if (event.key === 'ArrowUp' && row === 0) next = current;
    if (event.key === 'ArrowDown' && row === BOARD_SIZE - 1) next = current;
    boardElement.querySelector(`[data-index="${next}"]`)?.focus();
  }

  function setupAudio() {
    if (!state.audioContext) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (AudioContext) state.audioContext = new AudioContext();
    }
    state.audioContext?.resume();
  }

  function playTone(type, duration = .1) {
    if (!state.sound || !state.audioContext) return;
    const oscillator = state.audioContext.createOscillator();
    const gain = state.audioContext.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.value = ELEMENTS[type].frequency;
    gain.gain.setValueAtTime(.0001, state.audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(.11, state.audioContext.currentTime + .015);
    gain.gain.exponentialRampToValueAtTime(.0001, state.audioContext.currentTime + duration);
    oscillator.connect(gain).connect(state.audioContext.destination);
    oscillator.start();
    oscillator.stop(state.audioContext.currentTime + duration + .02);
  }

  function playErrorTone() {
    if (!state.sound || !state.audioContext) return;
    playTone('ember', .14);
  }

  function playSuccessTone() {
    if (!state.sound) return;
    ['dawn', 'tide', 'moss', 'prism'].forEach((type, index) => window.setTimeout(() => playTone(type, .2), index * 90));
  }

  async function shareResult() {
    const text = `I scored ${formatScore(state.score)} in Threadlight, the constellation-weaving puzzle. Can you find the hidden thread?`;
    try {
      await navigator.clipboard.writeText(text);
      const button = document.querySelector('[data-share]');
      button.textContent = 'Copied';
      window.setTimeout(() => { button.textContent = 'Copy result'; }, 1400);
    } catch {
      setMessage('Copy was unavailable. Your score is ready to share manually.', 'error');
    }
  }

  function resetGame() {
    state.round = 1;
    state.score = 0;
    state.sparks = 3;
    generateRound();
  }

  document.querySelector('[data-new-game]').addEventListener('click', resetGame);
  undoButton.addEventListener('click', undoSelection);
  soundButton.addEventListener('click', () => {
    state.sound = !state.sound;
    if (state.sound) setupAudio();
    soundButton.setAttribute('aria-pressed', String(state.sound));
    soundButton.textContent = `Sound: ${state.sound ? 'on' : 'off'}`;
    if (state.sound) playTone('dawn');
  });

  document.querySelector('[data-next-round]').addEventListener('click', () => {
    resultDialog.close();
    if (state.resultMode === 'success') state.round += 1;
    generateRound();
    boardElement.querySelector('.star-node')?.focus();
  });
  document.querySelector('[data-share]').addEventListener('click', shareResult);

  document.querySelectorAll('[data-open-instructions]').forEach((button) => {
    button.addEventListener('click', () => instructionsDialog.showModal());
  });
  document.querySelectorAll('[data-close-instructions]').forEach((button) => {
    button.addEventListener('click', () => {
      instructionsDialog.close();
      if (button.hasAttribute('data-focus-board')) {
        document.querySelector('#game')?.scrollIntoView({ behavior: 'smooth' });
        window.setTimeout(() => boardElement.querySelector('.star-node')?.focus(), 350);
      }
    });
  });
  instructionsDialog.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      instructionsDialog.close();
    }
  });
  resultDialog.addEventListener('cancel', (event) => event.preventDefault());

  document.querySelector('[data-start-link]').addEventListener('click', () => {
    window.setTimeout(() => boardElement.querySelector('.star-node')?.focus(), 450);
  });

  const navToggle = document.querySelector('[data-nav-toggle]');
  const nav = document.querySelector('[data-nav]');
  navToggle.addEventListener('click', () => {
    const open = navToggle.getAttribute('aria-expanded') === 'true';
    navToggle.setAttribute('aria-expanded', String(!open));
    nav.classList.toggle('is-open', !open);
    navToggle.querySelector('.sr-only').textContent = open ? 'Open navigation' : 'Close navigation';
  });
  nav.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => {
    nav.classList.remove('is-open');
    navToggle.setAttribute('aria-expanded', 'false');
  }));

  window.addEventListener('resize', drawThread, { passive: true });
  document.querySelector('[data-year]').textContent = String(new Date().getFullYear());

  window.ThreadlightGame = Object.freeze({
    getSnapshot,
    requestHint,
    setAIProfile,
  });
  window.dispatchEvent(new CustomEvent('threadlight:ready'));

  generateRound();
})();
