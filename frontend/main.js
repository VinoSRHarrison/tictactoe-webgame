import { getBestMove, getRandomMove } from './ai.js';
import { MultiplayerClient } from './multiplayer.js';

// ---- DOM Elements ----
const menuContainer = document.getElementById('menu-container');
const gameContainer = document.getElementById('game-container');
const authBar = document.getElementById('auth-bar');
const welcomeMsg = document.getElementById('welcome-msg');
const btnShowLogin = document.getElementById('btn-show-login');
const btnLogout = document.getElementById('btn-logout');

const btnLocalPvp = document.getElementById('btn-local-pvp');
const btnLocalAi = document.getElementById('btn-local-ai');
const btnOnlineMp = document.getElementById('btn-online-mp');
const btnBackMenu = document.getElementById('btn-back-menu');

const mpMenu = document.getElementById('mp-menu');
const mpControls = document.getElementById('mp-controls');
const mpAuthWarning = document.getElementById('mp-auth-warning');
const roomInput = document.getElementById('room-input');
const btnCreateRoom = document.getElementById('btn-create-room');
const btnJoinRoom = document.getElementById('btn-join-room');
const mpStatus = document.getElementById('mp-status');

const boardElement = document.getElementById('board');
const cells = document.querySelectorAll('.cell');
const statusMessage = document.getElementById('status-message');
const restartBtn = document.getElementById('restart-btn');
const mpSyncWarning = document.getElementById('mp-sync-warning');

const currentModeTitle = document.getElementById('current-mode-title');
const turnSelectionGroup = document.getElementById('turn-selection-group');
const turnFirstBtn = document.getElementById('turn-first');
const turnSecondBtn = document.getElementById('turn-second');
const difficultyGroup = document.getElementById('difficulty-group');
const diffEasyBtn = document.getElementById('diff-easy');
const diffHardBtn = document.getElementById('diff-hard');

const scoreXElement = document.getElementById('score-x');
const scoreOElement = document.getElementById('score-o');
const scoreDrawElement = document.getElementById('score-draw');
const resetScoresBtn = document.getElementById('reset-scores-btn');
const labelX = document.getElementById('label-x');
const labelO = document.getElementById('label-o');

// Auth DOM
const authModal = document.getElementById('auth-modal');
const authUsernameInput = document.getElementById('auth-username');
const authPasswordInput = document.getElementById('auth-password');
const btnSubmitLogin = document.getElementById('submit-login');
const btnSubmitRegister = document.getElementById('submit-register');
const btnCloseModal = document.getElementById('close-modal');
const authError = document.getElementById('auth-error');
const themeToggleBtn = document.getElementById('theme-toggle-btn');

// ---- State variables ----
let board = ['', '', '', '', '', '', '', '', ''];
let currentPlayer = 'X';
let gameActive = false;
let gameMode = 'local_pvp'; // 'local_pvp', 'local_ai', 'online_mp'

// Settings
let aiPlaysHard = true;
let humanPlaysFirstInAi = true;

// Online Multiplayer
const mpClient = new MultiplayerClient();

// Auth
let currentUser = null; // { token, username }

// Local Scores (cleared per session/gameMode switch, or persisted if desired)
let localScores = { X: 0, O: 0, Draw: 0 };


const WIN_COMBINATIONS = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8],
    [0, 3, 6], [1, 4, 7], [2, 5, 8],
    [0, 4, 8], [2, 4, 6]
];

// ---- Lifecycle & Init ----
function init() {
    setupTheme();
    setupEventListeners();
    checkAuthStatus();
    updateMenuState();
}

function setupTheme() {
    let isDarkTheme = localStorage.getItem('ticTacTheme') !== 'light';
    const applyTheme = () => {
        document.documentElement.setAttribute('data-theme', isDarkTheme ? 'dark' : 'light');
        themeToggleBtn.textContent = isDarkTheme ? '\u2600 Light' : '\uD83C\uDF19 Dark';
    };
    applyTheme();
    themeToggleBtn.addEventListener('click', () => {
        isDarkTheme = !isDarkTheme;
        localStorage.setItem('ticTacTheme', isDarkTheme ? 'dark' : 'light');
        applyTheme();
    });
}

// ---- Auth Logic ----
function checkAuthStatus() {
    const token = localStorage.getItem('ttt_token');
    const username = localStorage.getItem('ttt_username');
    if (token && username) {
        setAuth({ token, username });
    } else {
        setAuth(null);
    }
}

function setAuth(userData) {
    currentUser = userData;
    if (currentUser) {
        welcomeMsg.textContent = `Hi, ${currentUser.username}`;
        welcomeMsg.style.display = 'inline';
        btnShowLogin.style.display = 'none';
        btnLogout.style.display = 'inline-block';
        mpAuthWarning.style.display = 'none';
        mpControls.style.display = 'flex';
        fetchUserStats();
    } else {
        welcomeMsg.style.display = 'none';
        btnShowLogin.style.display = 'inline-block';
        btnLogout.style.display = 'none';
        mpAuthWarning.style.display = 'block';
        mpControls.style.display = 'none';
    }
}

async function handleAuth(isRegister) {
    const username = authUsernameInput.value.trim();
    const password = authPasswordInput.value.trim();

    if (!username || !password) {
        authError.textContent = "Enter both username and password.";
        return;
    }

    const endpoint = isRegister ? '/api/auth/register' : '/api/auth/login';

    try {
        const res = await fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
        });
        const data = await res.json();

        if (res.ok) {
            localStorage.setItem('ttt_token', data.token);
            localStorage.setItem('ttt_username', data.username);
            setAuth({ token: data.token, username: data.username });
            closeAuthModal();
        } else {
            authError.textContent = data.error || "Authentication failed.";
        }
    } catch (err) {
        authError.textContent = "Server connection error.";
    }
}

function closeAuthModal() {
    authModal.style.display = 'none';
    authUsernameInput.value = '';
    authPasswordInput.value = '';
    authError.textContent = '';
}

// ---- APIs ----
async function fetchUserStats() {
    if (!currentUser) return;
    try {
        const res = await fetch(`/api/game/stats/${currentUser.username}`);
        const stats = await res.json();
        // optionally update a main menu scoreboard if it existed
    } catch (e) { console.error('Error fetching stats'); }
}

async function saveGameResult(winner) {
    // Only save for valid modes that backend cares about (Optional: you can save local games too)
    if (!currentUser) return;

    try {
        await fetch(`/api/game/save`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${currentUser.username}`
            },
            body: JSON.stringify({
                game_mode: gameMode,
                player_o: gameMode === 'online_mp' ? 'Opponent' : 'AI/Local',
                winner: winner,
                moves: [] // Simplified for now
            })
        });
    } catch (err) { console.error("Could not save game result") }
}

// ---- Menu & Setup Engine ----
function updateMenuState() {
    mpMenu.style.display = gameMode === 'online_mp' ? 'block' : 'none';

    // Highlight active menu button
    btnLocalPvp.classList.toggle('active', gameMode === 'local_pvp');
    btnLocalAi.classList.toggle('active', gameMode === 'local_ai');
    btnOnlineMp.classList.toggle('active', gameMode === 'online_mp');
}

function startGameUI(modeTitle, skipReset = false) {
    menuContainer.style.display = 'none';
    gameContainer.style.display = 'block';
    currentModeTitle.textContent = modeTitle;

    turnSelectionGroup.style.display = gameMode === 'local_ai' ? 'flex' : 'none';
    difficultyGroup.style.display = gameMode === 'local_ai' ? 'flex' : 'none';

    if (gameMode === 'online_mp') {
        // These will be updated by onSymbolAssignedCallback as well
        labelX.textContent = mpClient.mySymbol === 'X' ? 'You' : 'Enemy';
        labelO.textContent = mpClient.mySymbol === 'O' ? 'You' : 'Enemy';
    } else if (gameMode === 'local_ai') {
        labelX.textContent = humanPlaysFirstInAi ? 'You (X)' : 'AI (X)';
        labelO.textContent = humanPlaysFirstInAi ? 'AI (O)' : 'You (O)';
    } else {
        labelX.textContent = 'Player X';
        labelO.textContent = 'Player O';
    }

    localScores = { X: 0, O: 0, Draw: 0 };
    updateScoreUI();
    if (!skipReset) resetGame();
}

function setupEventListeners() {
    // Auth
    btnShowLogin.addEventListener('click', () => authModal.style.display = 'flex');
    btnCloseModal.addEventListener('click', closeAuthModal);
    btnSubmitLogin.addEventListener('click', () => handleAuth(false));
    btnSubmitRegister.addEventListener('click', () => handleAuth(true));
    btnLogout.addEventListener('click', () => {
        localStorage.removeItem('ttt_token');
        localStorage.removeItem('ttt_username');
        setAuth(null);
        if (gameMode === 'online_mp') gameMode = 'local_pvp';
        updateMenuState();
    });

    // Main Menu
    btnLocalPvp.addEventListener('click', () => startGameUI("Local PvP"));
    btnLocalAi.addEventListener('click', () => {
        gameMode = 'local_ai';
        startGameUI("Play vs AI");
    });
    btnOnlineMp.addEventListener('click', () => {
        gameMode = 'online_mp';
        updateMenuState();
        // Connect to socket when entering MP menu
        if (!mpClient.socket) {
            setupMultiplayerCallbacks();
            mpClient.connect();
        }
    });

    // Multiplayer Menu
    btnCreateRoom.addEventListener('click', () => {
        const room = roomInput.value.trim();
        if (!room) { mpStatus.textContent = "Enter a room code"; return; }
        mpStatus.textContent = "Creating room...";
        mpClient.createRoom(room, currentUser ? currentUser.username : 'Guest');
    });

    btnJoinRoom.addEventListener('click', () => {
        const room = roomInput.value.trim();
        if (!room) { mpStatus.textContent = "Enter a room code"; return; }
        mpStatus.textContent = "Joining room...";
        mpClient.joinRoom(room, currentUser ? currentUser.username : 'Guest');
    });

    btnBackMenu.addEventListener('click', () => {
        gameContainer.style.display = 'none';
        menuContainer.style.display = 'block';
        if (gameMode === 'online_mp') mpClient.disconnect();
        gameMode = 'local_pvp'; // reset
        updateMenuState();
    });

    // Sub-Settings
    turnFirstBtn.addEventListener('click', () => {
        humanPlaysFirstInAi = true;
        turnFirstBtn.classList.add('active'); turnSecondBtn.classList.remove('active');
        labelX.textContent = 'You (X)';
        labelO.textContent = 'AI (O)';
        localScores = { X: 0, O: 0, Draw: 0 };
        updateScoreUI();
        resetGame();
    });
    turnSecondBtn.addEventListener('click', () => {
        humanPlaysFirstInAi = false;
        turnSecondBtn.classList.add('active'); turnFirstBtn.classList.remove('active');
        labelX.textContent = 'AI (X)';
        labelO.textContent = 'You (O)';
        localScores = { X: 0, O: 0, Draw: 0 };
        updateScoreUI();
        resetGame();
    });
    diffEasyBtn.addEventListener('click', () => {
        aiPlaysHard = false;
        diffEasyBtn.classList.add('active'); diffHardBtn.classList.remove('active');
        resetGame();
    });
    diffHardBtn.addEventListener('click', () => {
        aiPlaysHard = true;
        diffHardBtn.classList.add('active'); diffEasyBtn.classList.remove('active');
        resetGame();
    });

    // Game Actions
    cells.forEach(c => c.addEventListener('click', handleCellClick));
    restartBtn.addEventListener('click', () => {
        if (gameMode === 'online_mp') {
            mpSyncWarning.style.display = 'block';
            mpClient.resetGame();
        } else {
            resetGame();
        }
    });

    resetScoresBtn.addEventListener('click', () => {
        localScores = { X: 0, O: 0, Draw: 0 };
        updateScoreUI();
    });
}

// ---- Multiplayer Callbacks ----
function setupMultiplayerCallbacks() {
    mpClient.onGameStartCallback = (data) => {
        const initialBoard = data.state;
        const initialTurn = data.turn;

        // Pass skipReset=true to prevent UI from zeroing out the server state
        startGameUI(`Online Match (Room: ${mpClient.roomId})`, true);

        board = initialBoard;
        currentPlayer = initialTurn;
        gameActive = true;

        // Restore persistent session scores if server provided them
        if (data.initialScores) {
            localScores.X = data.initialScores.X || 0;
            localScores.O = data.initialScores.O || 0;
            localScores.Draw = data.initialScores.Draw || 0;
            updateScoreUI();
        }

        renderBoard();
        updateStatusMessage();
    };

    mpClient.onUpdateCallback = (data) => {
        if (data === 'reset') {
            mpSyncWarning.style.display = 'none';
            resetGame();
            return;
        }

        if (!gameActive) return;

        // This callback now ONLY fires for the opponent's moves
        // (server uses socket.broadcast.to, so our own moves are never echoed back)
        board[data.index] = data.player;
        currentPlayer = data.nextTurn;
        renderBoard();
        checkResult();
        if (gameActive) updateStatusMessage();
    };

    mpClient.onPlayerLeftCallback = () => {
        gameActive = false;
        statusMessage.textContent = "Opponent Disconnected!";
        statusMessage.style.color = "#f87171";
    };

    mpClient.onSymbolAssignedCallback = (symbol) => {
        console.log("My Online Symbol Assigned: ", symbol);
        if (gameMode === 'online_mp') {
            labelX.textContent = symbol === 'X' ? 'You' : 'Enemy';
            labelO.textContent = symbol === 'O' ? 'You' : 'Enemy';
            updateStatusMessage();
        }
    };

    mpClient.onErrorCallback = (msg) => {
        mpStatus.textContent = `Error: ${msg}`;
    };
}


// ---- Core Game Engine ----
function handleCellClick(e) {
    const idx = parseInt(e.target.getAttribute('data-index'));
    if (board[idx] !== '' || !gameActive) return;

    if (gameMode === 'online_mp') {
        if (currentPlayer !== mpClient.mySymbol) return; // not my turn
        const mySymbol = currentPlayer; // Capture BEFORE makeMove toggles it
        makeMove(idx, mySymbol);
        mpClient.makeMove(idx, mySymbol);
    }
    else if (gameMode === 'local_ai') {
        if (currentPlayer !== (humanPlaysFirstInAi ? 'X' : 'O')) return;
        makeMove(idx, currentPlayer);
        if (gameActive) setTimeout(aiMakeMove, 500);
    }
    else {
        makeMove(idx, currentPlayer); // Local PvP
    }
}

function makeMove(idx, player) {
    board[idx] = player;
    currentPlayer = player === 'X' ? 'O' : 'X';
    renderBoard();
    checkResult();
    if (gameActive) updateStatusMessage();
}

function aiMakeMove() {
    if (!gameActive) return;
    const aiSymbol = humanPlaysFirstInAi ? 'O' : 'X';
    const humanSymbol = aiSymbol === 'X' ? 'O' : 'X';

    let idx = aiPlaysHard ? getBestMove(board, aiSymbol, humanSymbol) : getRandomMove(board);
    if (idx !== -1) makeMove(idx, aiSymbol);
}

function checkResult() {
    let winner = null;
    let winningLine = [];

    for (let combo of WIN_COMBINATIONS) {
        const [a, b, c] = combo;
        if (board[a] && board[a] === board[b] && board[a] === board[c]) {
            winner = board[a];
            winningLine = [a, b, c];
            break;
        }
    }

    if (!winner && !board.includes('')) winner = 'draw';

    if (winner) {
        gameActive = false;

        if (winner === 'draw') {
            statusMessage.textContent = "It's a Draw!";
            statusMessage.style.color = "var(--text-main)";
            localScores.Draw++;
            saveGameResult('draw');
        } else {
            // Display Logic
            const isLocalWinner = (gameMode === 'online_mp' && winner === mpClient.mySymbol) ||
                (gameMode === 'local_ai' && winner === (humanPlaysFirstInAi ? 'X' : 'O')) ||
                (gameMode === 'local_pvp' && winner === 'X'); // Just a heuristic for PvP

            if (gameMode === 'online_mp') {
                statusMessage.textContent = winner === mpClient.mySymbol ? "You Win!" : "Opponent Wins!";
                if (winner === 'X') localScores.X++; else localScores.O++; // Always increment the winning symbol's score
            }
            else if (gameMode === 'local_ai') {
                const aiSymbol = humanPlaysFirstInAi ? 'O' : 'X';
                statusMessage.textContent = winner === aiSymbol ? "AI Wins!" : "You Win!";
                if (winner === 'X') localScores.X++; else localScores.O++;
            }
            else {
                statusMessage.textContent = `Player ${winner} Wins!`;
                if (winner === 'X') localScores.X++; else localScores.O++;
            }

            statusMessage.style.color = winner === 'X' ? 'var(--x-color)' : 'var(--o-color)';
            winningLine.forEach(i => cells[i].classList.add('win'));

            // If online, save DB result tracking actual username
            let resultIdentifier = winner;
            if (gameMode === 'online_mp') {
                // If I'm the winner, send my name. If I'm the loser, send 'Opponent'
                resultIdentifier = winner === mpClient.mySymbol ? currentUser.username : 'Opponent';
            } else if (gameMode === 'local_ai') {
                const aiSym = humanPlaysFirstInAi ? 'O' : 'X';
                resultIdentifier = winner === aiSym ? 'AI' : (currentUser ? currentUser.username : 'You');
            }
            saveGameResult(resultIdentifier);
        }
        updateScoreUI();
    }
}

function updateStatusMessage() {
    mpSyncWarning.style.display = 'none';

    if (gameMode === 'online_mp') {
        const myTurn = currentPlayer === mpClient.mySymbol;
        statusMessage.textContent = myTurn ? "Your Turn" : "Opponent's Turn";
    } else if (gameMode === 'local_ai') {
        const myTurn = currentPlayer === (humanPlaysFirstInAi ? 'X' : 'O');
        statusMessage.textContent = myTurn ? "Your Turn" : "AI is thinking...";
    } else {
        statusMessage.textContent = `Player ${currentPlayer}'s Turn`;
    }
    statusMessage.style.color = currentPlayer === 'X' ? 'var(--x-color)' : 'var(--o-color)';
}

function renderBoard() {
    cells.forEach((cell, i) => {
        cell.textContent = board[i];
        cell.className = 'cell';
        if (board[i]) cell.classList.add('occupied', board[i].toLowerCase());
    });
}

function resetGame() {
    board = ['', '', '', '', '', '', '', '', ''];
    currentPlayer = 'X';
    gameActive = true;
    renderBoard();

    if (gameMode === 'online_mp') {
        mpSyncWarning.style.display = 'none';
        // Server dictates state if needed, but we start blank
        updateStatusMessage();
    } else {
        updateStatusMessage();
        if (gameMode === 'local_ai' && !humanPlaysFirstInAi) {
            setTimeout(aiMakeMove, 500);
        }
    }
}

function updateScoreUI() {
    scoreXElement.textContent = localScores.X;
    scoreOElement.textContent = localScores.O;
    scoreDrawElement.textContent = localScores.Draw;
}

// Start
init();
