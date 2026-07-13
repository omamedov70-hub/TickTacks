// script.js - Полная логика игры Tic Tac Toe 2026 со звуками

// ==================== КОНСТАНТЫ И СОСТОЯНИЕ ====================

// Игроки
const PLAYER_BLUE = 'blue';
const PLAYER_RED = 'red';

// Символы игроков для отображения
const PLAYER_SYMBOLS = {
    [PLAYER_BLUE]: '🔵',
    [PLAYER_RED]: '❌'
};

// Иконки игроков для индикатора
const PLAYER_ICONS = {
    [PLAYER_BLUE]: '🔵',
    [PLAYER_RED]: '❌'
};

// Имена игроков
const PLAYER_NAMES = {
    [PLAYER_BLUE]: 'Синий',
    [PLAYER_RED]: 'Красный'
};

// Режимы игры
const MODE_ONE_PLAYER = 'onePlayer';
const MODE_TWO_PLAYERS = 'twoPlayers';

// Уровни сложности
const DIFFICULTY_EASY = 'easy';
const DIFFICULTY_MEDIUM = 'medium';
const DIFFICULTY_IMPOSSIBLE = 'impossible';

// Победные комбинации (индексы клеток)
const WINNING_COMBINATIONS = [
    [0, 1, 2],
    [3, 4, 5],
    [6, 7, 8],
    [0, 3, 6],
    [1, 4, 7],
    [2, 5, 8],
    [0, 4, 8],
    [2, 4, 6]
];

// Состояние игры
const gameState = {
    board: Array(9).fill(null),
    currentPlayer: PLAYER_BLUE,
    gameActive: false,
    gameMode: null,
    difficulty: DIFFICULTY_MEDIUM,
    scores: {
        [PLAYER_BLUE]: 0,
        [PLAYER_RED]: 0
    },
    isAIThinking: false,
    winningCombination: null,
    moveHistory: []
};

// Настройки
const settings = {
    animationsEnabled: true,
    vibrationEnabled: true,
    fullscreenEnabled: false,
    soundEnabled: true
};

// ==================== ЗВУКОВАЯ СИСТЕМА ====================

const soundSystem = {
    audioContext: null,
    enabled: true,
    
    // Инициализация аудиоконтекста
    init() {
        try {
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
        } catch (error) {
            console.warn('Web Audio API не поддерживается');
            this.audioContext = null;
        }
    },
    
    // Воспроизведение тона
    playTone(frequency, duration, type = 'sine', volume = 0.15) {
        if (!this.enabled || !settings.soundEnabled || !this.audioContext) return;
        
        // Возобновляем контекст если он был приостановлен
        if (this.audioContext.state === 'suspended') {
            this.audioContext.resume();
        }
        
        try {
            const oscillator = this.audioContext.createOscillator();
            const gainNode = this.audioContext.createGain();
            
            oscillator.type = type;
            oscillator.frequency.setValueAtTime(frequency, this.audioContext.currentTime);
            
            gainNode.gain.setValueAtTime(volume, this.audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.001, this.audioContext.currentTime + duration);
            
            oscillator.connect(gainNode);
            gainNode.connect(this.audioContext.destination);
            
            oscillator.start(this.audioContext.currentTime);
            oscillator.stop(this.audioContext.currentTime + duration);
        } catch (error) {
            // Игнорируем ошибки звука
        }
    },
    
    // Звук нажатия на кнопку меню
    playMenuClick() {
        this.playTone(800, 0.1, 'sine', 0.12);
        setTimeout(() => this.playTone(1000, 0.08, 'sine', 0.1), 50);
    },
    
    // Звук установки фигуры (глубокий приятный клик)
    playPlacePiece() {
        this.playTone(300, 0.15, 'triangle', 0.2);
        setTimeout(() => this.playTone(500, 0.1, 'sine', 0.15), 60);
    },
    
    // Звук победы (восходящая мелодия)
    playWin() {
        const notes = [523, 659, 784, 1047]; // C5, E5, G5, C6
        notes.forEach((note, index) => {
            setTimeout(() => {
                this.playTone(note, 0.3, 'triangle', 0.2);
            }, index * 120);
        });
        
        // Добавляем басовую ноту для торжественности
        setTimeout(() => {
            this.playTone(262, 0.5, 'sine', 0.15);
        }, 400);
    },
    
    // Звук поражения (нисходящая мелодия)
    playLose() {
        const notes = [400, 350, 300, 200];
        notes.forEach((note, index) => {
            setTimeout(() => {
                this.playTone(note, 0.25, 'triangle', 0.18);
            }, index * 150);
        });
    },
    
    // Звук ничьей
    playDraw() {
        this.playTone(440, 0.2, 'sine', 0.15);
        setTimeout(() => this.playTone(550, 0.2, 'sine', 0.12), 150);
        setTimeout(() => this.playTone(440, 0.3, 'sine', 0.15), 300);
    },
    
    // Звук смены хода
    playTurnChange() {
        this.playTone(600, 0.08, 'sine', 0.08);
    },
    
    // Звук невозможного действия
    playError() {
        this.playTone(200, 0.15, 'square', 0.1);
        setTimeout(() => this.playTone(150, 0.2, 'square', 0.1), 100);
    },
    
    // Звук переключения (для настроек)
    playToggle() {
        this.playTone(700, 0.05, 'sine', 0.1);
        setTimeout(() => this.playTone(900, 0.05, 'sine', 0.08), 40);
    }
};

// ==================== DOM ЭЛЕМЕНТЫ ====================

const screens = {
    mainMenu: document.getElementById('mainMenu'),
    modeSelect: document.getElementById('modeSelectScreen'),
    difficulty: document.getElementById('difficultyScreen'),
    game: document.getElementById('gameScreen'),
    settings: document.getElementById('settingsScreen'),
    about: document.getElementById('aboutScreen')
};

const modals = {
    win: document.getElementById('winModal'),
    draw: document.getElementById('drawModal')
};

const gameBoard = document.getElementById('gameBoard');
const gameBackground = document.getElementById('gameBackground');
const playerIndicator = document.getElementById('playerIndicator');
const currentPlayerIcon = document.getElementById('currentPlayerIcon');
const currentPlayerText = document.getElementById('currentPlayerText');
const blueScoreElement = document.getElementById('blueScore');
const redScoreElement = document.getElementById('redScore');
const winLineElement = document.getElementById('winLineElement');
const winLine = document.getElementById('winLine');
const confettiContainer = document.getElementById('confettiContainer');

// ==================== ИНИЦИАЛИЗАЦИЯ ====================

function initApp() {
    soundSystem.init();
    loadScores();
    loadSettings();
    createGameBoard();
    setupEventListeners();
    showScreen('mainMenu');
    applySettings();
}

function loadScores() {
    try {
        const savedScores = localStorage.getItem('tictactoe_scores');
        if (savedScores) {
            const parsed = JSON.parse(savedScores);
            gameState.scores[PLAYER_BLUE] = parsed[PLAYER_BLUE] || 0;
            gameState.scores[PLAYER_RED] = parsed[PLAYER_RED] || 0;
        }
    } catch (error) {
        console.warn('Не удалось загрузить счёт:', error);
    }
    updateScoreDisplay();
}

function saveScores() {
    try {
        localStorage.setItem('tictactoe_scores', JSON.stringify(gameState.scores));
    } catch (error) {
        console.warn('Не удалось сохранить счёт:', error);
    }
}

function loadSettings() {
    try {
        const savedSettings = localStorage.getItem('tictactoe_settings');
        if (savedSettings) {
            const parsed = JSON.parse(savedSettings);
            settings.animationsEnabled = parsed.animationsEnabled !== false;
            settings.vibrationEnabled = parsed.vibrationEnabled !== false;
            settings.fullscreenEnabled = parsed.fullscreenEnabled || false;
            settings.soundEnabled = parsed.soundEnabled !== false;
        }
    } catch (error) {
        console.warn('Не удалось загрузить настройки:', error);
    }
}

function saveSettings() {
    try {
        localStorage.setItem('tictactoe_settings', JSON.stringify(settings));
    } catch (error) {
        console.warn('Не удалось сохранить настройки:', error);
    }
}

function applySettings() {
    if (!settings.animationsEnabled) {
        document.body.classList.add('animations-disabled');
    } else {
        document.body.classList.remove('animations-disabled');
    }
    
    const animationsToggle = document.getElementById('animationsToggle');
    const vibrationToggle = document.getElementById('vibrationToggle');
    const fullscreenToggle = document.getElementById('fullscreenToggle');
    const soundToggle = document.getElementById('soundToggle');
    
    if (animationsToggle) animationsToggle.checked = settings.animationsEnabled;
    if (vibrationToggle) vibrationToggle.checked = settings.vibrationEnabled;
    if (fullscreenToggle) fullscreenToggle.checked = settings.fullscreenEnabled;
    if (soundToggle) soundToggle.checked = settings.soundEnabled;
    
    soundSystem.enabled = settings.soundEnabled;
}

function createGameBoard() {
    gameBoard.innerHTML = '';
    for (let i = 0; i < 9; i++) {
        const cell = document.createElement('div');
        cell.className = 'cell';
        cell.dataset.index = i;
        cell.addEventListener('click', () => handleCellClick(i));
        gameBoard.appendChild(cell);
    }
}

function setupEventListeners() {
    // Главное меню
    document.getElementById('playButton').addEventListener('click', () => {
        soundSystem.playMenuClick();
        showScreen('modeSelect');
    });
    document.getElementById('settingsButton').addEventListener('click', () => {
        soundSystem.playMenuClick();
        showScreen('settings');
    });
    document.getElementById('aboutButton').addEventListener('click', () => {
        soundSystem.playMenuClick();
        showScreen('about');
    });
    document.getElementById('exitButton').addEventListener('click', () => {
        soundSystem.playMenuClick();
        handleExit();
    });
    
    // Выбор режима
    document.getElementById('onePlayerButton').addEventListener('click', () => {
        soundSystem.playMenuClick();
        gameState.gameMode = MODE_ONE_PLAYER;
        showScreen('difficulty');
    });
    document.getElementById('twoPlayersButton').addEventListener('click', () => {
        soundSystem.playMenuClick();
        gameState.gameMode = MODE_TWO_PLAYERS;
        startNewGame();
    });
    document.getElementById('backFromModeButton').addEventListener('click', () => {
        soundSystem.playMenuClick();
        showScreen('mainMenu');
    });
    
    // Выбор сложности
    document.querySelectorAll('.difficulty-button').forEach(button => {
        button.addEventListener('click', () => {
            soundSystem.playMenuClick();
            document.querySelectorAll('.difficulty-button').forEach(b => b.classList.remove('selected'));
            button.classList.add('selected');
            gameState.difficulty = button.dataset.difficulty;
            startNewGame();
        });
    });
    document.getElementById('backFromDifficultyButton').addEventListener('click', () => {
        soundSystem.playMenuClick();
        showScreen('modeSelect');
    });
    
    // Игровой экран
    document.getElementById('restartButton').addEventListener('click', () => {
        soundSystem.playMenuClick();
        restartGame();
    });
    document.getElementById('menuFromGameButton').addEventListener('click', () => {
        soundSystem.playMenuClick();
        resetGame();
        showScreen('mainMenu');
    });
    
    // Настройки
    document.getElementById('animationsToggle').addEventListener('change', (e) => {
        settings.animationsEnabled = e.target.checked;
        soundSystem.playToggle();
        applySettings();
        saveSettings();
    });
    document.getElementById('vibrationToggle').addEventListener('change', (e) => {
        settings.vibrationEnabled = e.target.checked;
        soundSystem.playToggle();
        saveSettings();
    });
    document.getElementById('fullscreenToggle').addEventListener('change', (e) => {
        settings.fullscreenEnabled = e.target.checked;
        soundSystem.playToggle();
        toggleFullscreen(e.target.checked);
        saveSettings();
    });
    document.getElementById('soundToggle').addEventListener('change', (e) => {
        settings.soundEnabled = e.target.checked;
        soundSystem.enabled = e.target.checked;
        soundSystem.playToggle();
        saveSettings();
    });
    document.getElementById('resetScoreButton').addEventListener('click', () => {
        soundSystem.playMenuClick();
        resetScores();
    });
    document.getElementById('backFromSettingsButton').addEventListener('click', () => {
        soundSystem.playMenuClick();
        showScreen('mainMenu');
    });
    
    // Об игре
    document.getElementById('backFromAboutButton').addEventListener('click', () => {
        soundSystem.playMenuClick();
        showScreen('mainMenu');
    });
    
    // Модальные окна
    document.getElementById('playAgainButton').addEventListener('click', () => {
        soundSystem.playMenuClick();
        hideModal('win');
        restartGame();
    });
    document.getElementById('mainMenuFromWinButton').addEventListener('click', () => {
        soundSystem.playMenuClick();
        hideModal('win');
        resetGame();
        showScreen('mainMenu');
    });
    document.getElementById('playAgainFromDrawButton').addEventListener('click', () => {
        soundSystem.playMenuClick();
        hideModal('draw');
        restartGame();
    });
    document.getElementById('mainMenuFromDrawButton').addEventListener('click', () => {
        soundSystem.playMenuClick();
        hideModal('draw');
        resetGame();
        showScreen('mainMenu');
    });
    
    window.addEventListener('resize', handleResize);
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
}

// ==================== НАВИГАЦИЯ ====================

function showScreen(screenName) {
    Object.values(screens).forEach(screen => {
        screen.classList.remove('active');
    });
    
    Object.values(modals).forEach(modal => {
        modal.classList.remove('active');
    });
    
    if (screens[screenName]) {
        screens[screenName].classList.add('active');
    }
    
    if (screenName === 'difficulty') {
        document.querySelectorAll('.difficulty-button').forEach(button => {
            button.classList.remove('selected');
            if (button.dataset.difficulty === gameState.difficulty) {
                button.classList.add('selected');
            }
        });
    }
    
    vibrate(10);
}

function showModal(modalName) {
    if (modals[modalName]) {
        modals[modalName].classList.add('active');
    }
}

function hideModal(modalName) {
    if (modals[modalName]) {
        modals[modalName].classList.remove('active');
    }
}

// ==================== ИГРОВАЯ ЛОГИКА ====================

function startNewGame() {
    resetGameBoard();
    gameState.gameActive = true;
    gameState.currentPlayer = PLAYER_BLUE;
    gameState.winningCombination = null;
    gameState.isAIThinking = false;
    gameState.moveHistory = [];
    
    hideWinLine();
    updatePlayerIndicator();
    updateGameBackground();
    showScreen('game');
    
    confettiContainer.innerHTML = '';
    
    vibrate(15);
    soundSystem.playMenuClick();
}

function resetGameBoard() {
    gameState.board = Array(9).fill(null);
    const cells = gameBoard.querySelectorAll('.cell');
    cells.forEach(cell => {
        cell.textContent = '';
        cell.className = 'cell';
        cell.classList.remove('taken', 'blue-cell', 'red-cell', 'winning-cell');
    });
    hideWinLine();
}

function resetGame() {
    gameState.gameActive = false;
    gameState.currentPlayer = PLAYER_BLUE;
    gameState.winningCombination = null;
    gameState.isAIThinking = false;
    gameState.moveHistory = [];
    resetGameBoard();
    hideWinLine();
    confettiContainer.innerHTML = '';
    updateGameBackground();
}

function restartGame() {
    resetGame();
    startNewGame();
}

function handleCellClick(index) {
    if (!gameState.gameActive) {
        soundSystem.playError();
        return;
    }
    if (gameState.isAIThinking) {
        soundSystem.playError();
        return;
    }
    if (gameState.board[index] !== null) {
        soundSystem.playError();
        return;
    }
    if (gameState.gameMode === MODE_ONE_PLAYER && gameState.currentPlayer === PLAYER_RED) {
        soundSystem.playError();
        return;
    }
    
    makeMove(index);
    
    if (gameState.gameMode === MODE_ONE_PLAYER && 
        gameState.gameActive && 
        gameState.currentPlayer === PLAYER_RED) {
        scheduleAIMove();
    }
}

function makeMove(index) {
    const player = gameState.currentPlayer;
    
    gameState.board[index] = player;
    gameState.moveHistory.push({ index, player });
    
    updateCellDisplay(index, player);
    
    // Звук установки фигуры
    soundSystem.playPlacePiece();
    
    vibrate(20);
    
    const winResult = checkWin(player);
    if (winResult) {
        handleWin(player, winResult);
        return;
    }
    
    if (checkDraw()) {
        handleDraw();
        return;
    }
    
    switchPlayer();
}

function updateCellDisplay(index, player) {
    const cell = gameBoard.querySelector(`.cell[data-index="${index}"]`);
    if (!cell) return;
    
    const symbol = PLAYER_SYMBOLS[player];
    
    const contentSpan = document.createElement('span');
    contentSpan.className = 'cell-content';
    contentSpan.textContent = symbol;
    
    cell.textContent = '';
    cell.appendChild(contentSpan);
    
    cell.classList.add('taken');
    if (player === PLAYER_BLUE) {
        cell.classList.add('blue-cell');
    } else {
        cell.classList.add('red-cell');
    }
}

function switchPlayer() {
    gameState.currentPlayer = gameState.currentPlayer === PLAYER_BLUE ? PLAYER_RED : PLAYER_BLUE;
    updatePlayerIndicator();
    updateGameBackground();
    soundSystem.playTurnChange();
}

function checkWin(player) {
    for (const combination of WINNING_COMBINATIONS) {
        if (combination.every(index => gameState.board[index] === player)) {
            return combination;
        }
    }
    return null;
}

function checkDraw() {
    return gameState.board.every(cell => cell !== null);
}

function handleWin(player, combination) {
    gameState.gameActive = false;
    gameState.winningCombination = combination;
    
    gameState.scores[player]++;
    updateScoreDisplay();
    saveScores();
    
    highlightWinningCells(combination);
    showWinLine(combination);
    spawnConfetti();
    
    vibrate(50);
    
    // Звук победы или поражения
    if (gameState.gameMode === MODE_ONE_PLAYER) {
        if (player === PLAYER_BLUE) {
            soundSystem.playWin();
        } else {
            soundSystem.playLose();
        }
    } else {
        soundSystem.playWin();
    }
    
    setTimeout(() => {
        showWinModal(player);
    }, 600);
}

function handleDraw() {
    gameState.gameActive = false;
    
    vibrate(30);
    soundSystem.playDraw();
    
    setTimeout(() => {
        showModal('draw');
    }, 400);
}

function highlightWinningCells(combination) {
    combination.forEach(index => {
        const cell = gameBoard.querySelector(`.cell[data-index="${index}"]`);
        if (cell) {
            cell.classList.add('winning-cell');
            const player = gameState.board[index];
            if (player === PLAYER_BLUE) {
                cell.style.color = 'var(--neon-blue)';
            } else {
                cell.style.color = 'var(--neon-pink)';
            }
        }
    });
}

function showWinLine(combination) {
    const cellSize = gameBoard.querySelector('.cell')?.offsetWidth || 100;
    const gap = 6;
    const totalSize = cellSize * 3 + gap * 2;
    
    const firstIndex = combination[0];
    const lastIndex = combination[2];
    
    const firstRow = Math.floor(firstIndex / 3);
    const firstCol = firstIndex % 3;
    const lastRow = Math.floor(lastIndex / 3);
    const lastCol = lastIndex % 3;
    
    const halfCell = cellSize / 2;
    const step = cellSize + gap;
    
    const x1 = firstCol * step + halfCell;
    const y1 = firstRow * step + halfCell;
    const x2 = lastCol * step + halfCell;
    const y2 = lastRow * step + halfCell;
    
    const percentX1 = (x1 / totalSize) * 100;
    const percentY1 = (y1 / totalSize) * 100;
    const percentX2 = (x2 / totalSize) * 100;
    const percentY2 = (y2 / totalSize) * 100;
    
    winLineElement.setAttribute('x1', `${percentX1}%`);
    winLineElement.setAttribute('y1', `${percentY1}%`);
    winLineElement.setAttribute('x2', `${percentX2}%`);
    winLineElement.setAttribute('y2', `${percentY2}%`);
    winLineElement.setAttribute('opacity', '1');
    
    winLineElement.style.strokeDasharray = '1000';
    winLineElement.style.strokeDashoffset = '1000';
    winLineElement.style.transition = 'stroke-dashoffset 0.8s ease-out';
    
    requestAnimationFrame(() => {
        winLineElement.style.strokeDashoffset = '0';
    });
}

function hideWinLine() {
    winLineElement.setAttribute('opacity', '0');
    winLineElement.style.strokeDashoffset = '1000';
    winLineElement.style.transition = 'none';
}

function showWinModal(player) {
    const winEmoji = document.getElementById('winEmoji');
    const winTitle = document.getElementById('winTitle');
    const winMessage = document.getElementById('winMessage');
    const winPlayerIcon = document.getElementById('winPlayerIcon');
    
    winEmoji.textContent = '🎉';
    winTitle.textContent = 'Победа!';
    winPlayerIcon.textContent = PLAYER_SYMBOLS[player];
    
    if (gameState.gameMode === MODE_ONE_PLAYER) {
        if (player === PLAYER_BLUE) {
            winMessage.textContent = 'Вы победили! Отлично!';
        } else {
            winMessage.textContent = 'Компьютер победил!';
            winEmoji.textContent = '😔';
            winTitle.textContent = 'Поражение';
        }
    } else {
        winMessage.textContent = `Игрок ${PLAYER_NAMES[player]} победил!`;
    }
    
    showModal('win');
}

function updateScoreDisplay() {
    blueScoreElement.textContent = gameState.scores[PLAYER_BLUE];
    redScoreElement.textContent = gameState.scores[PLAYER_RED];
}

function updatePlayerIndicator() {
    currentPlayerIcon.textContent = PLAYER_ICONS[gameState.currentPlayer];
    currentPlayerText.textContent = `Ход ${PLAYER_NAMES[gameState.currentPlayer].toLowerCase()}`;
    
    playerIndicator.classList.remove('blue-active', 'red-active');
    
    if (gameState.currentPlayer === PLAYER_BLUE) {
        playerIndicator.classList.add('blue-active');
    } else {
        playerIndicator.classList.add('red-active');
    }
}

function updateGameBackground() {
    gameBackground.classList.remove('blue-turn', 'red-turn');
    
    if (!gameState.gameActive) return;
    
    if (gameState.currentPlayer === PLAYER_BLUE) {
        gameBackground.classList.add('blue-turn');
    } else {
        gameBackground.classList.add('red-turn');
    }
}

// ==================== ИСКУССТВЕННЫЙ ИНТЕЛЛЕКТ ====================

function scheduleAIMove() {
    gameState.isAIThinking = true;
    
    const delay = settings.animationsEnabled ? 400 : 100;
    
    setTimeout(() => {
        if (!gameState.gameActive) {
            gameState.isAIThinking = false;
            return;
        }
        
        const aiMove = getAIMove();
        if (aiMove !== null) {
            makeMove(aiMove);
        }
        gameState.isAIThinking = false;
    }, delay);
}

function getAIMove() {
    switch (gameState.difficulty) {
        case DIFFICULTY_EASY:
            return getEasyMove();
        case DIFFICULTY_MEDIUM:
            return getMediumMove();
        case DIFFICULTY_IMPOSSIBLE:
            return getMinimaxMove();
        default:
            return getMediumMove();
    }
}

function getEasyMove() {
    const availableMoves = getAvailableMoves();
    if (availableMoves.length === 0) return null;
    
    if (Math.random() < 0.3) {
        const blockingMove = findBlockingMove();
        if (blockingMove !== null) return blockingMove;
    }
    
    return availableMoves[Math.floor(Math.random() * availableMoves.length)];
}

function getMediumMove() {
    const availableMoves = getAvailableMoves();
    if (availableMoves.length === 0) return null;
    
    const winningMove = findWinningMove(PLAYER_RED);
    if (winningMove !== null) return winningMove;
    
    const blockingMove = findBlockingMove();
    if (blockingMove !== null) return blockingMove;
    
    if (gameState.board[4] === null) return 4;
    
    const corners = [0, 2, 6, 8].filter(i => gameState.board[i] === null);
    if (corners.length > 0) {
        return corners[Math.floor(Math.random() * corners.length)];
    }
    
    return availableMoves[Math.floor(Math.random() * availableMoves.length)];
}

function getMinimaxMove() {
    const availableMoves = getAvailableMoves();
    if (availableMoves.length === 0) return null;
    
    if (availableMoves.length === 9) return 4;
    
    let bestScore = -Infinity;
    let bestMove = availableMoves[0];
    
    for (const move of availableMoves) {
        gameState.board[move] = PLAYER_RED;
        const score = minimax(gameState.board, 0, false, -Infinity, Infinity);
        gameState.board[move] = null;
        
        if (score > bestScore) {
            bestScore = score;
            bestMove = move;
        }
    }
    
    return bestMove;
}

function minimax(board, depth, isMaximizing, alpha, beta) {
    if (checkWinForBoard(board, PLAYER_RED)) return 10 - depth;
    if (checkWinForBoard(board, PLAYER_BLUE)) return depth - 10;
    if (isBoardFull(board)) return 0;
    
    if (isMaximizing) {
        let maxEval = -Infinity;
        for (let i = 0; i < 9; i++) {
            if (board[i] === null) {
                board[i] = PLAYER_RED;
                const evaluation = minimax(board, depth + 1, false, alpha, beta);
                board[i] = null;
                maxEval = Math.max(maxEval, evaluation);
                alpha = Math.max(alpha, evaluation);
                if (beta <= alpha) break;
            }
        }
        return maxEval;
    } else {
        let minEval = Infinity;
        for (let i = 0; i < 9; i++) {
            if (board[i] === null) {
                board[i] = PLAYER_BLUE;
                const evaluation = minimax(board, depth + 1, true, alpha, beta);
                board[i] = null;
                minEval = Math.min(minEval, evaluation);
                beta = Math.min(beta, evaluation);
                if (beta <= alpha) break;
            }
        }
        return minEval;
    }
}

function checkWinForBoard(board, player) {
    return WINNING_COMBINATIONS.some(combination =>
        combination.every(index => board[index] === player)
    );
}

function isBoardFull(board) {
    return board.every(cell => cell !== null);
}

function getAvailableMoves() {
    return gameState.board
        .map((cell, index) => cell === null ? index : null)
        .filter(index => index !== null);
}

function findWinningMove(player) {
    for (const move of getAvailableMoves()) {
        gameState.board[move] = player;
        if (checkWinForBoard(gameState.board, player)) {
            gameState.board[move] = null;
            return move;
        }
        gameState.board[move] = null;
    }
    return null;
}

function findBlockingMove() {
    return findWinningMove(PLAYER_BLUE);
}

// ==================== КОНФЕТТИ ====================

function spawnConfetti() {
    if (!settings.animationsEnabled) return;
    
    const colors = [
        '#ff006e', '#00d4ff', '#b44dff', '#ffd700', 
        '#00ff88', '#ff6b35', '#ff2d55', '#0095ff',
        '#ffffff', '#ffcc00'
    ];
    
    const pieceCount = 80;
    
    for (let i = 0; i < pieceCount; i++) {
        const piece = document.createElement('div');
        piece.className = 'confetti-piece';
        piece.style.left = `${Math.random() * 100}%`;
        piece.style.top = `${-10 - Math.random() * 20}%`;
        piece.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
        piece.style.width = `${6 + Math.random() * 10}px`;
        piece.style.height = `${6 + Math.random() * 10}px`;
        piece.style.borderRadius = Math.random() > 0.5 ? '50%' : '2px';
        piece.style.animationDuration = `${2 + Math.random() * 3}s`;
        piece.style.animationDelay = `${Math.random() * 1.5}s`;
        
        confettiContainer.appendChild(piece);
        
        const duration = parseFloat(piece.style.animationDuration) + parseFloat(piece.style.animationDelay);
        setTimeout(() => {
            if (piece.parentNode) {
                piece.remove();
            }
        }, duration * 1000 + 100);
    }
}

// ==================== ВИБРАЦИЯ ====================

function vibrate(duration) {
    if (!settings.vibrationEnabled) return;
    if (!navigator.vibrate) return;
    
    try {
        navigator.vibrate(duration);
    } catch (error) {
        // Вибрация не поддерживается
    }
}

// ==================== ПОЛНОЭКРАННЫЙ РЕЖИМ ====================

function toggleFullscreen(enable) {
    if (enable) {
        const element = document.documentElement;
        if (element.requestFullscreen) {
            element.requestFullscreen().catch(() => {});
        } else if (element.webkitRequestFullscreen) {
            element.webkitRequestFullscreen();
        } else if (element.msRequestFullscreen) {
            element.msRequestFullscreen();
        }
    } else {
        if (document.fullscreenElement || document.webkitFullscreenElement) {
            if (document.exitFullscreen) {
                document.exitFullscreen();
            } else if (document.webkitExitFullscreen) {
                document.webkitExitFullscreen();
            }
        }
    }
}

function handleFullscreenChange() {
    const isFullscreen = !!(document.fullscreenElement || document.webkitFullscreenElement);
    settings.fullscreenEnabled = isFullscreen;
    document.getElementById('fullscreenToggle').checked = isFullscreen;
    saveSettings();
}

function handleResize() {
    if (gameState.winningCombination) {
        showWinLine(gameState.winningCombination);
    }
}

// ==================== СБРОС СЧЁТА ====================

function resetScores() {
    gameState.scores[PLAYER_BLUE] = 0;
    gameState.scores[PLAYER_RED] = 0;
    updateScoreDisplay();
    saveScores();
    vibrate(30);
    
    const resetButton = document.getElementById('resetScoreButton');
    resetButton.style.transform = 'scale(0.9)';
    setTimeout(() => {
        resetButton.style.transform = 'scale(1)';
    }, 200);
}

// ==================== ВЫХОД ====================

function handleExit() {
    vibrate(20);
    
    if (window.close) {
        window.close();
    }
    
    if (!window.closed) {
        showScreen('mainMenu');
    }
}

// ==================== ЗАПУСК ====================

document.addEventListener('DOMContentLoaded', initApp);

document.addEventListener('touchmove', function(e) {
    if (e.target.closest('.game-board') || e.target.closest('.modal-content')) {
        e.preventDefault();
    }
}, { passive: false });

let touchStartX = 0;
let touchStartY = 0;

document.addEventListener('touchstart', function(e) {
    touchStartX = e.touches[0].clientX;
    touchStartY = e.touches[0].clientY;
}, { passive: true });

document.addEventListener('touchend', function(e) {
    const touchEndX = e.changedTouches[0].clientX;
    const touchEndY = e.changedTouches[0].clientY;
    const diffX = touchEndX - touchStartX;
    const diffY = touchEndY - touchStartY;
    
    if (Math.abs(diffX) > 60 && Math.abs(diffX) > Math.abs(diffY) && diffX > 0) {
        const currentScreen = Object.entries(screens).find(([_, screen]) => 
            screen.classList.contains('active')
        );
        
        if (currentScreen) {
            const screenName = currentScreen[0];
            if (screenName === 'modeSelect' || screenName === 'difficulty') {
                showScreen('mainMenu');
            } else if (screenName === 'settings' || screenName === 'about') {
                showScreen('mainMenu');
            } else if (screenName === 'game') {
                showScreen('mainMenu');
                resetGame();
            }
        }
    }
}, { passive: true });

// Разблокировка аудиоконтекста при первом взаимодействии
document.addEventListener('click', () => {
    if (soundSystem.audioContext && soundSystem.audioContext.state === 'suspended') {
        soundSystem.audioContext.resume();
    }
}, { once: true });

document.addEventListener('touchstart', () => {
    if (soundSystem.audioContext && soundSystem.audioContext.state === 'suspended') {
        soundSystem.audioContext.resume();
    }
}, { once: true });

console.log('🎮 Tic Tac Toe 2026 - Игра готова к использованию!');
console.log('🔊 Звуковая система активирована');
console.log('👤 Режимы: 1 игрок (с ИИ) и 2 игрока');
console.log('🤖 Уровни сложности: Лёгкий, Средний, Невозможно (Minimax)');
console.log('💾 Счёт сохраняется автоматически');
console.log('✨ Приятной игры!');
// Регистрация Service Worker для PWA
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js').then(() => {
            console.log('📱 Service Worker зарегистрирован — приложение работает оффлайн!');
        }).catch((error) => {
            console.log('Service Worker не зарегистрирован:', error);
        });
    });
}