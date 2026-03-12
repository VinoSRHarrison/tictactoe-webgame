// script.js
const boardElement = document.getElementById('board');
const cells = document.querySelectorAll('.cell');
const statusMessage = document.getElementById('status-message');
const restartBtn = document.getElementById('restart-btn');
const modePvpBtn = document.getElementById('mode-pvp');
const modePvaiBtn = document.getElementById('mode-pvai');
const turnSelectionGroup = document.getElementById('turn-selection-group');
const turnFirstBtn = document.getElementById('turn-first');
const turnSecondBtn = document.getElementById('turn-second');
const scoreXElement = document.getElementById('score-x');
const scoreOElement = document.getElementById('score-o');
const scoreDrawElement = document.getElementById('score-draw');
const labelOElement = document.getElementById('label-o');
const resetScoresBtn = document.getElementById('reset-scores-btn');
const difficultyGroup = document.getElementById('difficulty-group');
const diffEasyBtn = document.getElementById('diff-easy');
const diffHardBtn = document.getElementById('diff-hard');
const themeToggleBtn = document.getElementById('theme-toggle-btn');

let board = ['', '', '', '', '', '', '', '', ''];
let currentPlayer = 'X';
let gameActive = true;
let isPvAI = false;
let playerIsX = true; // true if Player plays as X in PvAI
let difficultyHard = true; // true = Minimax, false = Random
let isDarkTheme = true;

let scores = {
    X: 0,
    O: 0,
    Draw: 0
};

const WINNING_COMBINATIONS = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8], // Rows
    [0, 3, 6], [1, 4, 7], [2, 5, 8], // Columns
    [0, 4, 8], [2, 4, 6]             // Diagonals
];

function init() {
    loadScores();
    updateScoreUI();
    setupTheme();
    setupEventListeners();
    resetGame();
}

function setupTheme() {
    const saved = localStorage.getItem('ticTacTheme');
    isDarkTheme = saved !== 'light'; // default dark
    applyTheme();
}

function applyTheme() {
    document.documentElement.setAttribute('data-theme', isDarkTheme ? 'dark' : 'light');
    themeToggleBtn.textContent = isDarkTheme ? '\u2600 Light' : '\uD83C\uDF19 Dark';
}

function toggleTheme() {
    isDarkTheme = !isDarkTheme;
    localStorage.setItem('ticTacTheme', isDarkTheme ? 'dark' : 'light');
    applyTheme();
}

function loadScores() {
    const saved = localStorage.getItem('ticTacScores');
    if (saved) scores = JSON.parse(saved);
}

function saveScores() {
    localStorage.setItem('ticTacScores', JSON.stringify(scores));
}

function updateScoreUI() {
    scoreXElement.textContent = scores.X;
    scoreOElement.textContent = scores.O;
    scoreDrawElement.textContent = scores.Draw;
    labelOElement.textContent = isPvAI ? 'Player O / AI' : 'Player O';
}

function resetScores() {
    scores = { X: 0, O: 0, Draw: 0 };
    saveScores();
    updateScoreUI();
}

function setupEventListeners() {
    cells.forEach(cell => cell.addEventListener('click', handleCellClick));
    restartBtn.addEventListener('click', resetGame);
    resetScoresBtn.addEventListener('click', resetScores);

    modePvpBtn.addEventListener('click', () => setMode(false));
    modePvaiBtn.addEventListener('click', () => setMode(true));

    turnFirstBtn.addEventListener('click', () => setTurn(true));
    turnSecondBtn.addEventListener('click', () => setTurn(false));

    diffEasyBtn.addEventListener('click', () => setDifficulty(false));
    diffHardBtn.addEventListener('click', () => setDifficulty(true));

    themeToggleBtn.addEventListener('click', toggleTheme);
}

function setMode(pvai) {
    // Only reset mode if it changes
    if (isPvAI === pvai) return;

    isPvAI = pvai;
    modePvaiBtn.classList.toggle('active', pvai);
    modePvpBtn.classList.toggle('active', !pvai);
    turnSelectionGroup.style.display = pvai ? 'flex' : 'none';
    difficultyGroup.style.display = pvai ? 'flex' : 'none';
    
    if (!pvai) {
        playerIsX = true; // Default back
        turnFirstBtn.classList.add('active');
        turnSecondBtn.classList.remove('active');
    }
    
    updateScoreUI();
    resetGame();
}

function setDifficulty(hard) {
    if (difficultyHard === hard) return;
    difficultyHard = hard;
    diffHardBtn.classList.toggle('active', hard);
    diffEasyBtn.classList.toggle('active', !hard);
    resetGame();
}

function setTurn(first) {
    if (playerIsX === first) return;

    playerIsX = first;
    turnFirstBtn.classList.toggle('active', first);
    turnSecondBtn.classList.toggle('active', !first);
    resetGame();
}

function handleCellClick(e) {
    const cell = e.target;
    const index = parseInt(cell.getAttribute('data-index'));

    if (board[index] !== '' || !gameActive) return;

    // Prevent player from clicking if it is AI's turn
    if (isPvAI && currentPlayer !== (playerIsX ? 'X' : 'O')) return;

    makeMove(index, currentPlayer);

    if (gameActive && isPvAI) {
        // AI makes a move
        setTimeout(aiMove, 500); 
    }
}

function makeMove(index, player) {
    board[index] = player;
    cells[index].textContent = player;
    cells[index].classList.add('occupied', player.toLowerCase()); // .x or .o classes

    checkResult();

    if (gameActive) {
        currentPlayer = currentPlayer === 'X' ? 'O' : 'X';
        updateStatusMessage();
    }
}

function checkResult() {
    let roundWon = false;
    let winningLine = [];

    for (let combo of WINNING_COMBINATIONS) {
        const [a, b, c] = combo;
        if (board[a] && board[a] === board[b] && board[a] === board[c]) {
            roundWon = true;
            winningLine = [a, b, c];
            break;
        }
    }

    if (roundWon) {
        gameActive = false;
        
        // Determine the winner text based on who is playing what
        let winnerText = `Player ${currentPlayer} Wins!`;
        if (isPvAI) {
            if (currentPlayer === (playerIsX ? 'X' : 'O')) {
                winnerText = "You Win!";
            } else {
                winnerText = "AI Wins!";
            }
        }
        
        statusMessage.textContent = winnerText;
        statusMessage.style.color = currentPlayer === 'X' ? 'var(--x-color)' : 'var(--o-color)';
        
        // Highlight winning cells
        winningLine.forEach(i => cells[i].classList.add('win'));

        if (isPvAI) {
            if (currentPlayer === (playerIsX ? 'X' : 'O')) {
                scores.X++; // Player always uses left score UI
            } else {
                scores.O++; // AI always uses right score UI
            }
        } else {
            // PvP
            scores[currentPlayer]++;
        }
        
        saveScores();
        updateScoreUI();
        return;
    }

    if (!board.includes('')) {
        gameActive = false;
        statusMessage.textContent = "It's a Draw!";
        statusMessage.style.color = 'var(--text-main)';
        scores.Draw++;
        saveScores();
        updateScoreUI();
        return;
    }
}

function updateStatusMessage() {
    if (isPvAI) {
        if (currentPlayer === (playerIsX ? 'X' : 'O')) {
            statusMessage.textContent = "Your Turn";
        } else {
            statusMessage.textContent = "AI's Turn...";
        }
    } else {
        statusMessage.textContent = `Player ${currentPlayer}'s Turn`;
    }
    statusMessage.style.color = currentPlayer === 'X' ? 'var(--x-color)' : 'var(--o-color)';
}

function resetGame() {
    board = ['', '', '', '', '', '', '', '', ''];
    gameActive = true;
    
    cells.forEach(cell => {
        cell.textContent = '';
        cell.className = 'cell'; // remove .x, .o, .occupied, .win
    });

    // In Tic Tac Toe, X always goes first originally
    // If player chooses "Play Second", AI acts as X and goes first
    if (isPvAI && !playerIsX) {
        currentPlayer = 'X'; // AI acts as X because it must go first
        updateStatusMessage();
        setTimeout(aiMove, 500);
    } else {
        currentPlayer = 'X';
        updateStatusMessage();
    }
}

// ---------- Minimax with Alpha-Beta Pruning ----------

function checkWinnerForBoard(b) {
    for (let [a, bIdx, c] of WINNING_COMBINATIONS) {
        if (b[a] && b[a] === b[bIdx] && b[a] === b[c]) return b[a];
    }
    return b.includes('') ? null : 'draw';
}

/**
 * Minimax with Alpha-Beta Pruning.
 * @param {string[]} b - Current board state
 * @param {boolean} isMaximizing - True if it's the AI's turn
 * @param {string} aiSymbol - The symbol AI is playing ('X' or 'O')
 * @param {string} humanSymbol - The symbol human is playing
 * @param {number} alpha - Best score maximizer can guarantee
 * @param {number} beta  - Best score minimizer can guarantee
 * @returns {number} Heuristic score of the board
 */
function minimax(b, isMaximizing, aiSymbol, humanSymbol, alpha, beta) {
    const result = checkWinnerForBoard(b);
    if (result === aiSymbol) return 10;
    if (result === humanSymbol) return -10;
    if (result === 'draw') return 0;

    if (isMaximizing) {
        let best = -Infinity;
        for (let i = 0; i < 9; i++) {
            if (b[i] === '') {
                b[i] = aiSymbol;
                best = Math.max(best, minimax(b, false, aiSymbol, humanSymbol, alpha, beta));
                b[i] = '';
                alpha = Math.max(alpha, best);
                if (beta <= alpha) break; // Beta cut-off
            }
        }
        return best;
    } else {
        let best = Infinity;
        for (let i = 0; i < 9; i++) {
            if (b[i] === '') {
                b[i] = humanSymbol;
                best = Math.min(best, minimax(b, true, aiSymbol, humanSymbol, alpha, beta));
                b[i] = '';
                beta = Math.min(beta, best);
                if (beta <= alpha) break; // Alpha cut-off
            }
        }
        return best;
    }
}

function getBestMove(aiSymbol, humanSymbol) {
    let bestScore = -Infinity;
    let bestIndex = -1;

    for (let i = 0; i < 9; i++) {
        if (board[i] === '') {
            board[i] = aiSymbol;
            const score = minimax(board, false, aiSymbol, humanSymbol, -Infinity, Infinity);
            board[i] = '';
            if (score > bestScore) {
                bestScore = score;
                bestIndex = i;
            }
        }
    }
    return bestIndex;
}

function aiMove() {
    if (!gameActive) return;

    const aiSymbol = currentPlayer;
    const humanSymbol = aiSymbol === 'X' ? 'O' : 'X';

    let chosenIndex;

    if (difficultyHard) {
        // Hard: Minimax with Alpha-Beta Pruning
        chosenIndex = getBestMove(aiSymbol, humanSymbol);
    } else {
        // Easy: Pick a random empty cell
        const available = board.map((v, i) => v === '' ? i : null).filter(i => i !== null);
        chosenIndex = available[Math.floor(Math.random() * available.length)];
    }

    if (chosenIndex !== undefined && chosenIndex !== -1) {
        makeMove(chosenIndex, aiSymbol);
    }
}

// Start immediately
init();
