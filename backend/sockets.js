const db = require('./models/db');

// Server-side win checker (same logic as frontend)
const WIN_LINES = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8],
    [0, 3, 6], [1, 4, 7], [2, 5, 8],
    [0, 4, 8], [2, 4, 6]
];

function checkWinner(board) {
    for (const [a, b, c] of WIN_LINES) {
        if (board[a] && board[a] === board[b] && board[a] === board[c]) return board[a];
    }
    if (!board.includes('')) return 'draw';
    return null;
}

// Helper to create a canonical key for a pair of players (order-independent)
function playerPairKey(u1, u2) {
    return [u1, u2].sort().join('|');
}

const setupSockets = (io) => {
    // Basic in-memory store for active rooms
    const rooms = {};

    io.on('connection', (socket) => {
        console.log(`User connected: ${socket.id}`);

        // ---- CREATE ROOM ----
        socket.on('create_room', (data) => {
            // Support both old format (string) and new format ({roomId, username})
            const roomId = typeof data === 'string' ? data : data.roomId;
            const username = typeof data === 'string' ? 'Guest' : (data.username || 'Guest');

            if (rooms[roomId]) {
                socket.emit('room_error', 'Room already exists');
                return;
            }

            rooms[roomId] = {
                players: [{ id: socket.id, username }],
                gameState: ['', '', '', '', '', '', '', '', ''],
                currentPlayer: 'X'
            };

            socket.join(roomId);
            socket.emit('room_created', roomId);
            console.log(`Room ${roomId} created by ${username} (${socket.id})`);
        });

        // ---- JOIN ROOM ----
        socket.on('join_room', async (data) => {
            const roomId = typeof data === 'string' ? data : data.roomId;
            const username = typeof data === 'string' ? 'Guest' : (data.username || 'Guest');
            const room = rooms[roomId];

            if (!room) {
                console.log(`Join failed: Room ${roomId} not found.`);
                socket.emit('room_error', 'Room does not exist');
                return;
            }

            if (room.players.length >= 2) {
                console.log(`Join failed: Room ${roomId} is full.`);
                socket.emit('room_error', 'Room is full');
                return;
            }

            room.players.push({ id: socket.id, username });
            socket.join(roomId);

            console.log(`User ${username} (${socket.id}) joined room ${roomId}. Players: ${room.players.length}`);

            // --- Look up persistent session scores ---
            const p1Name = room.players[0].username;
            const p2Name = room.players[1].username;
            const pairKey = playerPairKey(p1Name, p2Name);
            let initialScores = { X: 0, O: 0, Draw: 0 };

            try {
                const session = await db.room_sessions.findOne({ room_id: roomId, pairKey });
                if (session) {
                    // p1Name is always X (creator), p2Name is always O (joiner)
                    initialScores = {
                        X: session.scores[p1Name] || 0,
                        O: session.scores[p2Name] || 0,
                        Draw: session.scores.Draw || 0
                    };
                    console.log(`Restored session for [${p1Name} vs ${p2Name}] in room ${roomId}:`, initialScores);
                } else {
                    console.log(`No previous session for [${p1Name} vs ${p2Name}] in room ${roomId}. Starting fresh.`);
                }
            } catch (err) {
                console.error('Session lookup error:', err);
            }

            // 1. Assign symbols (creator = X, joiner = O)
            socket.emit('assign_player', 'O');
            io.to(room.players[0].id).emit('assign_player', 'X');

            // 2. Start the game (include initialScores for the frontend)
            io.to(roomId).emit('game_start', {
                message: 'Both players connected! Game starting...',
                state: room.gameState,
                turn: room.currentPlayer,
                initialScores
            });
        });

        // ---- MAKE MOVE ----
        socket.on('make_move', async (data) => {
            const { roomId, index, player } = data;
            const room = rooms[roomId];

            if (room) {
                console.log(`Move request in ${roomId}: Player ${player} at index ${index}`);

                if (room.currentPlayer !== player) {
                    console.log(`Move Rejected: Wrong turn. Expected ${room.currentPlayer}, got ${player}`);
                    return;
                }

                if (room.gameState[index] !== '') {
                    console.log(`Move Rejected: Cell ${index} occupied.`);
                    return;
                }

                room.gameState[index] = player;
                room.currentPlayer = player === 'X' ? 'O' : 'X';

                console.log(`Move Broadcast: ${player} at ${index}. Next turn: ${room.currentPlayer}`);

                // broadcast.to sends to everyone in the room EXCEPT the sender
                socket.broadcast.to(roomId).emit('update_board', {
                    index,
                    player,
                    nextTurn: room.currentPlayer
                });

                // --- Server-side win detection & persistent score save ---
                const result = checkWinner(room.gameState);
                if (result && room.players.length === 2) {
                    const p1Name = room.players[0].username;
                    const p2Name = room.players[1].username;
                    const pairKey = playerPairKey(p1Name, p2Name);

                    console.log(`Game over in ${roomId}: ${result === 'draw' ? 'Draw' : result + ' wins'}`);

                    try {
                        let session = await db.room_sessions.findOne({ room_id: roomId, pairKey });

                        if (!session) {
                            // First time these players played in this room
                            session = {
                                room_id: roomId,
                                pairKey,
                                scores: { [p1Name]: 0, [p2Name]: 0, Draw: 0 }
                            };
                            await db.room_sessions.insert(session);
                        }

                        // Increment the winner's score
                        if (result === 'draw') {
                            await db.room_sessions.update(
                                { room_id: roomId, pairKey },
                                { $inc: { 'scores.Draw': 1 } }
                            );
                        } else {
                            // result is 'X' or 'O'; map to username
                            const winnerName = result === 'X' ? p1Name : p2Name;
                            await db.room_sessions.update(
                                { room_id: roomId, pairKey },
                                { $inc: { [`scores.${winnerName}`]: 1 } }
                            );
                        }
                        console.log(`Persistent score updated for [${p1Name} vs ${p2Name}] in room ${roomId}`);
                    } catch (err) {
                        console.error('Failed to save persistent session score:', err);
                    }
                }
            } else {
                console.log(`Move Error: Room ${roomId} not found during move attempt.`);
            }
        });

        // ---- RESET GAME ----
        socket.on('reset_game', (roomId) => {
            if (rooms[roomId]) {
                console.log(`Game Reset in Room: ${roomId}`);
                rooms[roomId].gameState = ['', '', '', '', '', '', '', '', ''];
                rooms[roomId].currentPlayer = 'X';
                io.to(roomId).emit('game_reset');
            }
        });

        // ---- DISCONNECT ----
        socket.on('disconnect', () => {
            console.log(`User disconnected: ${socket.id}`);

            for (const [roomId, room] of Object.entries(rooms)) {
                const playerObj = room.players.find(p => p.id === socket.id);
                if (playerObj) {
                    room.players = room.players.filter(p => p.id !== socket.id);

                    if (room.players.length === 0) {
                        console.log(`Room ${roomId} empty. Deleting.`);
                        delete rooms[roomId];
                    } else {
                        console.log(`Player left room ${roomId}. Waiting for reconnect or end.`);
                        io.to(roomId).emit('player_left');
                    }
                }
            }
        });
    });
};

module.exports = setupSockets;
