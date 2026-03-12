export class MultiplayerClient {
    constructor() {
        this.socket = null;
        this.roomId = null;
        this.mySymbol = null; // 'X' or 'O'
        this.onUpdateCallback = null;
        this.onGameStartCallback = null;
        this.onPlayerLeftCallback = null;
        this.onErrorCallback = null;
        this.onSymbolAssignedCallback = null; // New
    }

    connect(serverUrl = '/') {
        // Assume socket.io script is loaded in index.html
        if (!window.io) {
            console.error("Socket.io not found!");
            return;
        }
        this.socket = window.io(serverUrl);
        this.setupListeners();
    }

    setupListeners() {
        this.socket.on('room_created', (roomId) => {
            this.roomId = roomId;
            console.log("Room Created: ", roomId);
        });

        this.socket.on('assign_player', (symbol) => {
            this.mySymbol = symbol;
            if (this.onSymbolAssignedCallback) this.onSymbolAssignedCallback(symbol);
        });

        this.socket.on('game_start', (data) => {
            if (this.onGameStartCallback) this.onGameStartCallback(data);
        });

        this.socket.on('update_board', (data) => {
            if (this.onUpdateCallback) this.onUpdateCallback(data);
        });

        this.socket.on('game_reset', () => {
            if (this.onUpdateCallback) this.onUpdateCallback('reset');
        });

        this.socket.on('player_left', () => {
            if (this.onPlayerLeftCallback) this.onPlayerLeftCallback();
            this.roomId = null;
            this.mySymbol = null;
        });

        this.socket.on('room_error', (msg) => {
            if (this.onErrorCallback) this.onErrorCallback(msg);
        });
    }

    createRoom(roomId, username) {
        if (!this.socket) this.connect();
        this.roomId = roomId;
        this.socket.emit('create_room', { roomId, username: username || 'Guest' });
    }

    joinRoom(roomId, username) {
        if (!this.socket) this.connect();
        this.roomId = roomId;
        this.socket.emit('join_room', { roomId, username: username || 'Guest' });
    }

    makeMove(index, playerSymbol) {
        if (!this.roomId) return;
        this.socket.emit('make_move', {
            roomId: this.roomId,
            index,
            player: playerSymbol
        });
    }

    resetGame() {
        if (!this.roomId) return;
        this.socket.emit('reset_game', this.roomId);
    }

    disconnect() {
        if (this.socket) {
            this.socket.disconnect();
            this.socket = null;
        }
        this.roomId = null;
        this.mySymbol = null;
    }
}
