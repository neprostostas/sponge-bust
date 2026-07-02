/* =============================================
   Sponge Bust - Block Blast у стилі Bikini Bottom
   ============================================= */

// --- Константи ---
const BOARD_SIZE = 8;
const PIECES_COUNT = 3;
const STORAGE_KEY = 'spongeBustBestScore';
const MUSIC_PREF_KEY = 'spongeBustMusicPref';

const SCORE_PER_BLOCK = 10;
const SCORE_PER_LINE = 100;
const SCORE_MULTI_LINE_BONUS = 50;
const SCORE_COMBO_MULTIPLIER = 25;

const toTimeLimit = (minutes, seconds) => minutes * 60 + seconds;

const TIME_LIMIT_SECONDS = toTimeLimit(9, 59);
// const TIME_LIMIT_SECONDS = toTimeLimit(0, 2); // FOR TEST

const PIECE_COLORS_COUNT = 7;

// Шаблони фігур (матриці 1 = блок)
const PIECE_TEMPLATES = [
  // 1 блок
  [[1]],
  // 2 блоки
  [[1, 1]],
  [[1], [1]],
  // 3 блоки
  [[1, 1, 1]],
  [[1], [1], [1]],
  [[1, 1], [1, 0]],
  [[1, 0], [1, 1]],
  [[0, 1], [1, 1]],
  [[1, 1], [0, 1]],
  // 4 блоки
  [[1, 1, 1, 1]],
  [[1], [1], [1], [1]],
  [[1, 1], [1, 1]],
  [[1, 1, 1], [1, 0, 0]],
  [[1, 1, 1], [0, 0, 1]],
  [[1, 0, 0], [1, 1, 1]],
  [[0, 0, 1], [1, 1, 1]],
  [[1, 1], [1, 0], [1, 0]],
  [[1, 1], [0, 1], [0, 1]],
  [[0, 1], [0, 1], [1, 1]],
  [[1, 0], [1, 0], [1, 1]],
  [[1, 0], [1, 1], [0, 1]],
  [[0, 1], [1, 1], [1, 0]],
  // 5 блоків
  [[1, 1, 1, 1, 1]],
  [[1], [1], [1], [1], [1]],
  [[1, 1, 1], [1, 1]],
  [[1, 1], [1, 1, 1]],
  [[1, 1, 1], [0, 1, 0]],
  [[0, 1, 0], [1, 1, 1]],
  [[1, 0], [1, 1], [1, 0]],
  // 9 блоків (великий квадрат)
  [[1, 1, 1], [1, 1, 1], [1, 1, 1]],
];

// --- Стан гри ---
let board = [];
let currentPieces = [];
let score = 0;
let bestScore = 0;
let comboCount = 0;
let isGameOver = false;
let soundEnabled = true;
let musicEnabled = false;
let gameStarted = false;

// Таймер
let timerSeconds = 0;
let timerInterval = null;

// Drag state
let dragState = null;

// --- DOM елементи ---
const gameBoard = document.getElementById('gameBoard');
const piecesList = document.getElementById('piecesList');
const scoreDisplay = document.getElementById('scoreDisplay');
const bestScoreDisplay = document.getElementById('bestScoreDisplay');
const timerDisplay = document.getElementById('timerDisplay');
const comboDisplay = document.getElementById('comboDisplay');
const dragGhost = document.getElementById('dragGhost');
const gameOverOverlay = document.getElementById('gameOverOverlay');
const timeUpOverlay = document.getElementById('timeUpOverlay');
const finalScoreEl = document.getElementById('finalScore');
const finalBestScoreEl = document.getElementById('finalBestScore');
const finalTimeEl = document.getElementById('finalTime');
const timeUpScoreEl = document.getElementById('timeUpScore');
const bgMusic = document.getElementById('bgMusic');
const musicPromptOverlay = document.getElementById('musicPromptOverlay');

const MUSIC_VOLUME = 0.35;
const LOGO_MIN_FONT_SIZE = 14;
const LOGO_SCORE_GAP = 10;
const LOGO_SHRINK_MARGIN = 8;
const HEADER_FIT_BREAKPOINT = 640;
const MOBILE_SCORE_PADDING_MIN = 5;
const SCORE_VALUE_IN_BOX_MIN = 8;
let cellElements = [];

function getLogoContentRight(logo) {
  const range = document.createRange();
  range.selectNodeContents(logo);
  return range.getBoundingClientRect().right;
}

function logoOverlapsScorePanel(logo, scorePanel) {
  const panelRect = scorePanel.getBoundingClientRect();
  return getLogoContentRight(logo) > panelRect.left - LOGO_SCORE_GAP;
}

function getScoreValueTextWidth(valueEl) {
  const range = document.createRange();
  range.selectNodeContents(valueEl);
  return range.getBoundingClientRect().width;
}

function getScoreValueMaxWidth(box) {
  const style = getComputedStyle(box);
  const padding = parseFloat(style.paddingLeft) + parseFloat(style.paddingRight);
  return box.getBoundingClientRect().width - padding;
}

function scoreValueOverflows(valueEl, box) {
  const maxWidth = getScoreValueMaxWidth(box);
  if (maxWidth <= 0) return false;
  return getScoreValueTextWidth(valueEl) > maxWidth - 0.5;
}

function fitScoreValue(valueEl) {
  const box = valueEl.closest('.score-box');
  if (!box) return;

  valueEl.style.fontSize = '';

  let size = parseFloat(getComputedStyle(valueEl).fontSize);
  const minSize = SCORE_VALUE_IN_BOX_MIN;

  while (scoreValueOverflows(valueEl, box) && size > minSize) {
    size -= 0.5;
    valueEl.style.fontSize = `${size}px`;
  }
}

function fitMobileScoreValues() {
  if (window.innerWidth > HEADER_FIT_BREAKPOINT) return;

  document.querySelectorAll('#scoreDisplay, #bestScoreDisplay, #timerDisplay').forEach((valueEl) => {
    fitScoreValue(valueEl);
  });
}

function resetMobileScorePanelStyles() {
  const scorePanel = document.querySelector('.score-panel');
  if (!scorePanel) return;

  scorePanel.style.gap = '';

  scorePanel.querySelectorAll('.score-box').forEach((box) => {
    box.style.padding = '';

    const value = box.querySelector('.score-value');
    if (value) value.style.fontSize = '';
  });
}

function scorePanelOverflows(scorePanel) {
  return scorePanel.scrollWidth > scorePanel.clientWidth + 1;
}

function fitMobileScorePanel() {
  const scorePanel = document.querySelector('.score-panel');
  if (!scorePanel) return;

  scorePanel.style.gap = '';
  scorePanel.querySelectorAll('.score-box').forEach((box) => {
    box.style.padding = '';
  });

  if (!scorePanelOverflows(scorePanel)) return;

  let paddingH = 12;
  let gap = 12;

  while (scorePanelOverflows(scorePanel) && (paddingH > MOBILE_SCORE_PADDING_MIN || gap > 6)) {
    if (paddingH > MOBILE_SCORE_PADDING_MIN) paddingH -= 0.5;
    if (
      scorePanelOverflows(scorePanel) &&
      paddingH <= MOBILE_SCORE_PADDING_MIN &&
      gap > 6
    ) {
      gap -= 1;
    }

    scorePanel.style.gap = `${gap}px`;
    scorePanel.querySelectorAll('.score-box').forEach((box) => {
      box.style.padding = `8px ${paddingH}px`;
    });
  }
}

function fitGameHeader() {
  const header = document.querySelector('.game-header');
  const logo = document.querySelector('.logo');
  const scorePanel = document.querySelector('.score-panel');
  if (!header || !logo || !scorePanel) return;

  logo.style.fontSize = '';
  logo.style.marginRight = '';

  if (window.innerWidth <= HEADER_FIT_BREAKPOINT) {
    resetMobileScorePanelStyles();
    fitMobileScorePanel();
    fitMobileScoreValues();
    return;
  }

  resetMobileScorePanelStyles();

  let size = parseFloat(getComputedStyle(logo).fontSize);
  const maxSize = size;

  while (logoOverlapsScorePanel(logo, scorePanel) && size > LOGO_MIN_FONT_SIZE) {
    size -= 0.5;
    logo.style.fontSize = `${size}px`;
  }

  if (size < maxSize) {
    logo.style.marginRight = `${LOGO_SHRINK_MARGIN}px`;

    while (logoOverlapsScorePanel(logo, scorePanel) && size > LOGO_MIN_FONT_SIZE) {
      size -= 0.5;
      logo.style.fontSize = `${size}px`;
    }
  }
}

function initHeaderFitObserver() {
  const scorePanel = document.querySelector('.score-panel');
  if (!scorePanel) return;

  const observer = new ResizeObserver(() => fitGameHeader());
  observer.observe(scorePanel);

  scorePanel.querySelectorAll('.score-box').forEach((box) => {
    observer.observe(box);
  });

  ['scoreDisplay', 'bestScoreDisplay', 'timerDisplay'].forEach((id) => {
    const el = document.getElementById(id);
    if (!el) return;

    new MutationObserver(() => fitMobileScoreValues()).observe(el, {
      childList: true,
      characterData: true,
      subtree: true,
    });
  });
}

function init() {
  loadBestScore();
  createBoard();
  initBackgroundMusic();
  bindEvents();
  initHeaderFitObserver();

  const savedMusic = loadMusicPreference();

  if (savedMusic === null) {
    updateSoundButton();
    updateMusicButton();
    requestAnimationFrame(() => {
      showMusicPrompt();
      fitGameHeader();
    });
  } else {
    startWithSavedMusicPreference(savedMusic);
    requestAnimationFrame(() => fitGameHeader());
  }

  window.addEventListener('resize', () => {
    fitGameHeader();

    const trayBlockSize = getTrayBlockSize();
    if (trayBlockSize !== lastTrayBlockSize) {
      lastTrayBlockSize = trayBlockSize;
      renderPiecesTray();
    }
  });
}

function bindEvents() {
  document.getElementById('newGameBtn').addEventListener('click', () => {
    playClick();
    resetGame();
  });

  document.getElementById('shuffleBtn').addEventListener('click', shufflePieces);

  document.getElementById('playAgainBtn').addEventListener('click', () => {
    playClick();
    hideGameOver();
    resetGame();
  });

  document.getElementById('timeUpRestartBtn').addEventListener('click', () => {
    playClick();
    hideTimeUp();
    resetGame();
  });

  document.getElementById('musicYesBtn').addEventListener('click', () => {
    handleMusicChoice(true);
  });

  document.getElementById('musicNoBtn').addEventListener('click', () => {
    handleMusicChoice(false);
  });

  document.getElementById('soundBtn').addEventListener('click', toggleSound);
  document.getElementById('musicBtn').addEventListener('click', toggleMusic);

  // Глобальні події для drag
  document.addEventListener('pointermove', onPointerMove);
  document.addEventListener('pointerup', onPointerUp);
  document.addEventListener('pointercancel', onPointerUp);
}

// =============================================
// Створення ігрового поля
// =============================================
function createBoard() {
  gameBoard.innerHTML = '';
  cellElements = [];

  for (let row = 0; row < BOARD_SIZE; row++) {
  for (let col = 0; col < BOARD_SIZE; col++) {
    const cell = document.createElement('div');
    cell.className = 'cell';
    cell.dataset.row = row;
    cell.dataset.col = col;
    cell.setAttribute('role', 'gridcell');
    gameBoard.appendChild(cell);
    cellElements.push(cell);
  }
  }
}

function getCellElement(row, col) {
  return cellElements[row * BOARD_SIZE + col];
}

// =============================================
// Генерація нових фігур
// =============================================
function createPieces() {
  currentPieces = [];

  for (let index = 0; index < PIECES_COUNT; index++) {
    currentPieces.push(spawnNewPiece());
  }

  renderPiecesTray();
}

// Перемішати поточний набір фігур у панелі
function shufflePieces() {
  if (!gameStarted || isGameOver || dragState) return;

  playClick();
  createPieces();

  piecesList.classList.add('shuffle-animation');
  setTimeout(() => piecesList.classList.remove('shuffle-animation'), 400);

  checkGameOver();
}

function spawnNewPiece() {
  const templateIndex = Math.floor(Math.random() * PIECE_TEMPLATES.length);
  const shape = PIECE_TEMPLATES[templateIndex];
  const colorIndex = Math.floor(Math.random() * PIECE_COLORS_COUNT);

  return {
    shape: shape.map(row => [...row]),
    colorIndex: colorIndex,
    used: false,
  };
}

// =============================================
// Відображення фігур у панелі
// =============================================
function getTrayBlockSize() {
  const size = getComputedStyle(document.documentElement).getPropertyValue('--tray-block-size').trim();
  return parseFloat(size) || 28;
}

let lastTrayBlockSize = getTrayBlockSize();

function renderPiecesTray() {
  piecesList.innerHTML = '';

  currentPieces.forEach((piece, index) => {
    const slot = document.createElement('div');
    slot.className = 'piece-slot' + (piece.used ? ' empty' : '');
    slot.dataset.index = index;

    if (!piece.used) {
      const grid = drawPiece(piece, getTrayBlockSize());
      slot.appendChild(grid);
      slot.addEventListener('pointerdown', onPiecePointerDown);
    }

    piecesList.appendChild(slot);
  });
}

// Малювання фігури як grid елемент
function drawPiece(piece, blockSize) {
  const rows = piece.shape.length;
  const cols = piece.shape[0].length;
  const blockLength = typeof blockSize === 'number' ? `${blockSize}px` : blockSize;

  const grid = document.createElement('div');
  grid.className = 'piece-grid';
  grid.style.gridTemplateColumns = `repeat(${cols}, ${blockLength})`;
  grid.style.gridTemplateRows = `repeat(${rows}, ${blockLength})`;

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      if (piece.shape[row][col]) {
        const block = document.createElement('div');
        block.className = `piece-block piece-color-${piece.colorIndex}`;
        grid.appendChild(block);
      } else {
        const empty = document.createElement('div');
        grid.appendChild(empty);
      }
    }
  }

  return grid;
}

// =============================================
// Відображення поля
// =============================================
function renderBoard() {
  for (let row = 0; row < BOARD_SIZE; row++) {
    for (let col = 0; col < BOARD_SIZE; col++) {
      const cell = getCellElement(row, col);
      const value = board[row][col];

      cell.className = 'cell';
      cell.style.background = '';
      cell.innerHTML = '';

      if (value !== null) {
        cell.classList.add('filled');
        cell.style.background = getColorGradient(value);
      }
    }
  }
}

function getColorGradient(colorIndex) {
  const colors = [
    'linear-gradient(135deg, #FFE135, #F5C800)',
    'linear-gradient(135deg, #FF6B6B, #E85555)',
    'linear-gradient(135deg, #40E0D0, #2BC4B8)',
    'linear-gradient(135deg, #87CEEB, #5BAFDB)',
    'linear-gradient(135deg, #FF8C69, #FF6B45)',
    'linear-gradient(135deg, #B19CD9, #9575CD)',
    'linear-gradient(135deg, #98D8C8, #6BC4A6)',
  ];
  return colors[colorIndex] || colors[0];
}

// =============================================
// Drag & Drop
// =============================================
function onPiecePointerDown(event) {
  if (!gameStarted || isGameOver) return;

  const slot = event.currentTarget;
  const pieceIndex = parseInt(slot.dataset.index, 10);
  const piece = currentPieces[pieceIndex];

  if (!piece || piece.used) return;

  event.preventDefault();

  const grid = slot.querySelector('.piece-grid');
  if (!grid) return;

  slot.classList.add('dragging-source');
  slot.setPointerCapture(event.pointerId);

  // Створюємо привид (сітка лише всередині piece-grid, не на dragGhost)
  dragGhost.innerHTML = '';
  dragGhost.hidden = false;
  const cellSize = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--cell-size'), 10) || 42;
  const cellGap = getComputedStyle(document.documentElement).getPropertyValue('--cell-gap').trim() || '4px';
  const ghostGrid = drawPiece(piece, cellSize);
  ghostGrid.style.gap = cellGap;
  dragGhost.appendChild(ghostGrid);

  const gridRect = grid.getBoundingClientRect();
  const cols = piece.shape[0].length;
  const rows = piece.shape.length;
  const gapValue = parseInt(cellGap, 10) || 4;
  const ghostWidth = cols * cellSize + (cols - 1) * gapValue;
  const ghostHeight = rows * cellSize + (rows - 1) * gapValue;

  // Клік по всьому слоту; поза фігурою - прив'язка до найближчої точки фігури
  const clampedX = Math.max(gridRect.left, Math.min(event.clientX, gridRect.right));
  const clampedY = Math.max(gridRect.top, Math.min(event.clientY, gridRect.bottom));
  const grabRatioX = (clampedX - gridRect.left) / gridRect.width;
  const grabRatioY = (clampedY - gridRect.top) / gridRect.height;

  dragState = {
    pieceIndex: pieceIndex,
    piece: piece,
    pointerId: event.pointerId,
    offsetX: grabRatioX * ghostWidth,
    offsetY: grabRatioY * ghostHeight,
    sourceSlot: slot,
  };

  moveDragGhost(event.clientX, event.clientY);
}

function onPointerMove(event) {
  if (!dragState || event.pointerId !== dragState.pointerId) return;

  moveDragGhost(event.clientX, event.clientY);

  const boardPos = getBoardPosition(event.clientX, event.clientY);

  if (boardPos) {
    const canPlace = canPlacePiece(dragState.piece.shape, boardPos.row, boardPos.col);
    highlightCells(dragState.piece.shape, boardPos.row, boardPos.col, canPlace);
  } else {
    clearHighlights();
  }
}

function onPointerUp(event) {
  if (!dragState || event.pointerId !== dragState.pointerId) return;

  const boardPos = getBoardPosition(event.clientX, event.clientY);

  if (boardPos && canPlacePiece(dragState.piece.shape, boardPos.row, boardPos.col)) {
    placePiece(dragState.pieceIndex, boardPos.row, boardPos.col);
  }

  endDrag();
}

function endDrag() {
  if (!dragState) return;

  dragState.sourceSlot.classList.remove('dragging-source');
  dragGhost.hidden = true;
  dragGhost.innerHTML = '';
  clearHighlights();
  dragState = null;
}

function moveDragGhost(clientX, clientY) {
  if (!dragState) return;

  dragGhost.style.left = (clientX - dragState.offsetX) + 'px';
  dragGhost.style.top = (clientY - dragState.offsetY) + 'px';
}

function getBoardPosition(clientX, clientY) {
  if (!dragState || dragGhost.hidden) return null;

  const boardRect = gameBoard.getBoundingClientRect();
  const cellSize = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--cell-size'), 10);
  const gap = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--cell-gap'), 10);
  const padding = parseFloat(getComputedStyle(gameBoard).padding) || 12;
  const step = cellSize + gap;

  // Прив'язка до позиції привиду, а не курсора - щоб збігалось з тим, що бачить гравець
  const ghostRect = dragGhost.getBoundingClientRect();
  const relativeX = ghostRect.left - boardRect.left - padding;
  const relativeY = ghostRect.top - boardRect.top - padding;

  const col = Math.round(relativeX / step);
  const row = Math.round(relativeY / step);

  if (row < 0 || row >= BOARD_SIZE || col < 0 || col >= BOARD_SIZE) return null;

  return { row, col };
}

// =============================================
// Перевірка та підсвітка
// =============================================
function canPlacePiece(shape, startRow, startCol) {
  const rows = shape.length;
  const cols = shape[0].length;

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      if (!shape[row][col]) continue;

      const boardRow = startRow + row;
      const boardCol = startCol + col;

      if (boardRow < 0 || boardRow >= BOARD_SIZE || boardCol < 0 || boardCol >= BOARD_SIZE) {
        return false;
      }

      if (board[boardRow][boardCol] !== null) {
        return false;
      }
    }
  }

  return true;
}

function highlightCells(shape, startRow, startCol, isValid) {
  clearHighlights();

  const rows = shape.length;
  const cols = shape[0].length;
  const highlightClass = isValid ? 'highlight-valid' : 'highlight-invalid';

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      if (!shape[row][col]) continue;

      const boardRow = startRow + row;
      const boardCol = startCol + col;

      if (boardRow >= 0 && boardRow < BOARD_SIZE && boardCol >= 0 && boardCol < BOARD_SIZE) {
        getCellElement(boardRow, boardCol).classList.add(highlightClass);
      }
    }
  }
}

function clearHighlights() {
  cellElements.forEach(cell => {
    cell.classList.remove('highlight-valid', 'highlight-invalid');
  });
}

// =============================================
// Встановлення фігури
// =============================================
function placePiece(pieceIndex, startRow, startCol) {
  const piece = currentPieces[pieceIndex];
  const shape = piece.shape;
  const rows = shape.length;
  const cols = shape[0].length;
  let blockCount = 0;

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      if (!shape[row][col]) continue;

      const boardRow = startRow + row;
      const boardCol = startCol + col;
      board[boardRow][boardCol] = piece.colorIndex;
      blockCount++;
    }
  }

  piece.used = true;
  playPlace();

  renderBoard();

  // Анімація появи та сплеск
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      if (!shape[row][col]) continue;

      const cell = getCellElement(startRow + row, startCol + col);
      cell.classList.add('place-bounce');
      spawnPlaceSplash(cell);
      setTimeout(() => cell.classList.remove('place-bounce'), 400);
    }
  }

  let points = blockCount * SCORE_PER_BLOCK;
  updateScore(points);

  // Перевірка очищення ліній
  const linesCleared = removeLines();

  if (linesCleared > 0) {
    comboCount++;
    const linePoints = calculateScore(linesCleared, blockCount);
    updateScore(linePoints);
    updateCombo(comboCount);
    if (comboCount > 1) playCombo();
    else playClear();
  } else {
    comboCount = 0;
  }

  renderPiecesTray();

  // Якщо всі фігури використані - генеруємо нові
  if (currentPieces.every(p => p.used)) {
    createPieces();
  }

  checkGameOver();
}

function spawnPlaceSplash(cell) {
  const splash = document.createElement('div');
  splash.className = 'place-splash';
  splash.style.width = '20px';
  splash.style.height = '20px';
  splash.style.left = '50%';
  splash.style.top = '50%';
  splash.style.marginLeft = '-10px';
  splash.style.marginTop = '-10px';
  cell.appendChild(splash);
  setTimeout(() => splash.remove(), 500);
}

// =============================================
// Очищення ліній
// =============================================
function removeLines() {
  const rowsToClear = [];
  const colsToClear = [];

  // Перевірка рядків
  for (let row = 0; row < BOARD_SIZE; row++) {
    if (board[row].every(cell => cell !== null)) {
      rowsToClear.push(row);
    }
  }

  // Перевірка стовпців
  for (let col = 0; col < BOARD_SIZE; col++) {
    let full = true;
    for (let row = 0; row < BOARD_SIZE; row++) {
      if (board[row][col] === null) {
        full = false;
        break;
      }
    }
    if (full) colsToClear.push(col);
  }

  const totalLines = rowsToClear.length + colsToClear.length;
  if (totalLines === 0) return 0;

  // Анімація очищення
  const cellsToAnimate = new Set();

  rowsToClear.forEach(row => {
    for (let col = 0; col < BOARD_SIZE; col++) {
      cellsToAnimate.add(`${row},${col}`);
    }
  });

  colsToClear.forEach(col => {
    for (let row = 0; row < BOARD_SIZE; row++) {
      cellsToAnimate.add(`${row},${col}`);
    }
  });

  cellsToAnimate.forEach(key => {
    const [row, col] = key.split(',').map(Number);
    const cell = getCellElement(row, col);
    cell.classList.add('clearing');
    spawnClearBubbles(cell);
  });

  // Після анімації - очищаємо дані
  setTimeout(() => {
    rowsToClear.forEach(row => {
      for (let col = 0; col < BOARD_SIZE; col++) {
        board[row][col] = null;
      }
    });

    colsToClear.forEach(col => {
      for (let row = 0; row < BOARD_SIZE; row++) {
        board[row][col] = null;
      }
    });

    renderBoard();
  }, 400);

  return totalLines;
}

function spawnClearBubbles(cell) {
  for (let index = 0; index < 3; index++) {
    const bubble = document.createElement('div');
    bubble.className = 'clear-bubble';
    const size = 6 + Math.random() * 8;
    bubble.style.width = size + 'px';
    bubble.style.height = size + 'px';
    bubble.style.left = (Math.random() * 60) + '%';
    bubble.style.top = (Math.random() * 60) + '%';
    bubble.style.animationDelay = (index * 0.1) + 's';
    cell.appendChild(bubble);
    setTimeout(() => bubble.remove(), 700);
  }
}

// =============================================
// Очки та комбо
// =============================================
function calculateScore(linesCleared, blockCount) {
  let points = linesCleared * SCORE_PER_LINE;

  // Бонус за кілька ліній одночасно
  if (linesCleared > 1) {
    points += (linesCleared - 1) * SCORE_MULTI_LINE_BONUS * linesCleared;
  }

  // Бонус за комбо
  if (comboCount > 1) {
    points += comboCount * SCORE_COMBO_MULTIPLIER * linesCleared;
  }

  return points;
}

function updateScore(points) {
  const startScore = score;
  score += points;
  animateScore(startScore, score);
}

function animateScore(from, to) {
  const duration = 400;
  const startTime = performance.now();
  let lastFitLength = String(from).length + String(bestScore).length;

  function step(currentTime) {
    const elapsed = currentTime - startTime;
    const progress = Math.min(elapsed / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    const current = Math.round(from + (to - from) * eased);

    scoreDisplay.textContent = current;

    const fitLength = String(current).length + String(bestScore).length;
    if (fitLength !== lastFitLength) {
      lastFitLength = fitLength;
      fitGameHeader();
    }

    if (progress < 1) {
      requestAnimationFrame(step);
    } else {
      scoreDisplay.textContent = to;
      scoreDisplay.classList.add('score-pop');
      setTimeout(() => scoreDisplay.classList.remove('score-pop'), 350);

      if (to > bestScore) {
        bestScore = to;
        bestScoreDisplay.textContent = bestScore;
        saveBestScore();
      }

      fitGameHeader();
    }
  }

  requestAnimationFrame(step);
}

function updateCombo(count) {
  if (count < 2) return;

  comboDisplay.textContent = `Combo x${count}`;
  comboDisplay.classList.remove('show');
  // Перезапуск анімації
  void comboDisplay.offsetWidth;
  comboDisplay.classList.add('show');
}

function settleModal(overlay, modal) {
  modal.classList.add('is-settled');
  modal.style.opacity = '1';
  modal.style.transform = 'none';

  requestAnimationFrame(() => {
    overlay.classList.remove('is-opening');
    overlay.classList.add('is-open');
    modal.style.willChange = 'auto';
  });
}

function showOverlay(overlay) {
  if (!overlay.hidden) return;

  const modal = overlay.querySelector('.modal');

  overlay.classList.remove('is-opening', 'is-open');
  if (modal) {
    modal.classList.remove('is-settled');
    modal.style.opacity = '';
    modal.style.transform = '';
    modal.style.willChange = '';
  }

  overlay.hidden = false;

  if (modal) {
    const onModalEnd = (event) => {
      if (event.target !== modal || event.animationName !== 'bubble-pop-in') return;
      modal.removeEventListener('animationend', onModalEnd);
      settleModal(overlay, modal);
    };

    modal.addEventListener('animationend', onModalEnd);
  }

  requestAnimationFrame(() => {
    overlay.classList.add('is-opening');
  });
}

function hideOverlay(overlay) {
  const modal = overlay.querySelector('.modal');

  overlay.classList.remove('is-opening', 'is-open');
  if (modal) {
    modal.classList.remove('is-settled');
    modal.style.opacity = '';
    modal.style.transform = '';
    modal.style.willChange = '';
  }

  overlay.hidden = true;
}

// =============================================
// Game Over
// =============================================
function checkGameOver() {
  if (isGameOver) return;

  const availablePieces = currentPieces.filter(p => !p.used);

  for (const piece of availablePieces) {
    for (let row = 0; row < BOARD_SIZE; row++) {
      for (let col = 0; col < BOARD_SIZE; col++) {
        if (canPlacePiece(piece.shape, row, col)) {
          return;
        }
      }
    }
  }

  isGameOver = true;
  playGameOver();
  showGameOver();
}

function showGameOver() {
  if (!gameOverOverlay.hidden) return;

  stopTimer();
  finalScoreEl.textContent = score;
  finalBestScoreEl.textContent = bestScore;
  finalTimeEl.textContent = formatTime(timerSeconds);
  showOverlay(gameOverOverlay);
}

function hideGameOver() {
  hideOverlay(gameOverOverlay);
}

function showTimeUp() {
  if (!timeUpOverlay.hidden) return;

  stopTimer();
  timeUpScoreEl.textContent = score;
  showOverlay(timeUpOverlay);
}

function hideTimeUp() {
  hideOverlay(timeUpOverlay);
}

function triggerTimeUp() {
  if (isGameOver) return;

  isGameOver = true;
  endDrag();
  playGameOver();
  showTimeUp();
}

// =============================================
// Збереження рекорду
// =============================================
function saveBestScore() {
  localStorage.setItem(STORAGE_KEY, String(bestScore));
}

function loadBestScore() {
  const saved = localStorage.getItem(STORAGE_KEY);
  bestScore = saved ? parseInt(saved, 10) : 0;
  bestScoreDisplay.textContent = bestScore;
}

// =============================================
// Керування грою
// =============================================
function resetGame() {
  isGameOver = false;
  score = 0;
  comboCount = 0;
  scoreDisplay.textContent = '0';
  hideGameOver();
  hideTimeUp();
  endDrag();
  stopTimer();

  board = Array.from({ length: BOARD_SIZE }, () =>
    Array(BOARD_SIZE).fill(null)
  );

  renderBoard();
  createPieces();

  if (gameStarted) {
    startTimer();
  }

  requestAnimationFrame(() => fitGameHeader());
}

// =============================================
// Таймер
// =============================================
function formatTime(totalSeconds) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}

function updateTimerDisplay() {
  timerDisplay.textContent = formatTime(timerSeconds);
  fitMobileScoreValues();
}

function startTimer() {
  stopTimer();
  timerSeconds = 0;
  updateTimerDisplay();

  timerInterval = setInterval(() => {
    timerSeconds++;
    updateTimerDisplay();

    if (timerSeconds >= TIME_LIMIT_SECONDS) {
      stopTimer();
      triggerTimeUp();
    }
  }, 1000);
}

function stopTimer() {
  if (timerInterval !== null) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
}

function toggleSound() {
  playClick();
  soundEnabled = !soundEnabled;
  updateSoundButton();
}

function updateSoundButton() {
  const btn = document.getElementById('soundBtn');
  btn.querySelector('.sound-icon-on').hidden = !soundEnabled;
  btn.querySelector('.sound-icon-off').hidden = soundEnabled;
  btn.classList.toggle('muted', !soundEnabled);
}

function toggleMusic() {
  playClick();
  musicEnabled = !musicEnabled;

  if (musicEnabled) {
    bgMusic.play().catch(() => {});
  } else {
    bgMusic.pause();
  }

  updateMusicButton();
}

function updateMusicButton() {
  const btn = document.getElementById('musicBtn');
  btn.querySelector('.music-icon-on').hidden = !musicEnabled;
  btn.querySelector('.music-icon-off').hidden = musicEnabled;
  btn.classList.toggle('muted', !musicEnabled);
}

// =============================================
// Music prompt
// =============================================
function showMusicPrompt() {
  showOverlay(musicPromptOverlay);
}

function hideMusicPrompt() {
  hideOverlay(musicPromptOverlay);
}

function handleMusicChoice(withMusic) {
  musicEnabled = withMusic;
  saveMusicPreference(withMusic);
  updateSoundButton();
  updateMusicButton();

  if (withMusic) {
    bgMusic.play().catch(() => {});
  } else {
    bgMusic.pause();
  }

  hideMusicPrompt();
  gameStarted = true;
  resetGame();
}

function loadMusicPreference() {
  const saved = localStorage.getItem(MUSIC_PREF_KEY);
  if (saved === null) return null;
  return saved === 'true';
}

function saveMusicPreference(enabled) {
  localStorage.setItem(MUSIC_PREF_KEY, String(enabled));
}

function startWithSavedMusicPreference(withMusic) {
  musicEnabled = withMusic;
  updateSoundButton();
  updateMusicButton();
  gameStarted = true;
  resetGame();

  if (withMusic) {
    document.addEventListener('pointerdown', tryStartMusicOnInteraction, { once: true });
  }
}

function tryStartMusicOnInteraction() {
  if (!musicEnabled || !bgMusic.paused) return;
  bgMusic.play().catch(() => {});
}

// =============================================
// Background music
// =============================================
function initBackgroundMusic() {
  bgMusic.volume = MUSIC_VOLUME;
  bgMusic.loop = true;
}

// =============================================
// Звукові ефекти
// =============================================
function playClick() {
  if (!soundEnabled) return;
  playTone(600, 0.05, 0.1);
}

function playPlace() {
  if (!soundEnabled) return;
  playTone(440, 0.08, 0.15);
}

function playClear() {
  if (!soundEnabled) return;
  playTone(660, 0.1, 0.2);
}

function playCombo() {
  if (!soundEnabled) return;
  playTone(880, 0.12, 0.25);
}

function playGameOver() {
  if (!soundEnabled) return;
  playTone(220, 0.3, 0.3);
}

// Простий звук через Web Audio API
let audioContext = null;

function playTone(frequency, duration, volume) {
  try {
    if (!audioContext) {
      audioContext = new (window.AudioContext || window.webkitAudioContext)();
    }

    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);

    oscillator.frequency.value = frequency;
    oscillator.type = 'sine';
    gainNode.gain.setValueAtTime(volume, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + duration);

    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + duration);
  } catch (error) {
    // Аудіо недоступне - ігноруємо
  }
}

// =============================================
// Старт
// =============================================
init();
