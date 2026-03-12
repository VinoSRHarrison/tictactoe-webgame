// ---------- Minimax with Alpha-Beta Pruning ----------

const WIN_COMBOS = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8], // Rows
    [0, 3, 6], [1, 4, 7], [2, 5, 8], // Columns
    [0, 4, 8], [2, 4, 6]             // Diagonals
];

function checkWinnerForBoard(b) {
    for (let [a, bIdx, c] of WIN_COMBOS) {
        if (b[a] && b[a] === b[bIdx] && b[a] === b[c]) return b[a];
    }
    return b.includes('') ? null : 'draw';
}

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
                if (beta <= alpha) break;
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
                if (beta <= alpha) break;
            }
        }
        return best;
    }
}

export function getBestMove(boardState, aiSymbol, humanSymbol) {
    let bestScore = -Infinity;
    let bestIndex = -1;
    let b = [...boardState];

    for (let i = 0; i < 9; i++) {
        if (b[i] === '') {
            b[i] = aiSymbol;
            const score = minimax(b, false, aiSymbol, humanSymbol, -Infinity, Infinity);
            b[i] = '';
            if (score > bestScore) {
                bestScore = score;
                bestIndex = i;
            }
        }
    }
    return bestIndex;
}

export function getRandomMove(boardState) {
    const available = boardState.map((v, i) => v === '' ? i : null).filter(i => i !== null);
    if (available.length === 0) return -1;
    return available[Math.floor(Math.random() * available.length)];
}
