# Tic Tac Toe Multiplayer

A real-time Tic Tac Toe platform featuring online multiplayer, AI-powered offline play, and persistent user scoring built with Node.js and Socket.io.

## Tech Stack

- **Backend**: Node.js, Express, Socket.io
- **Database**: NeDB (Lightweight file-based storage)
- **Security**: Bcrypt.js (Password hashing), JSON Web Tokens (JWT)
- **Frontend**: HTML5, CSS3, Vanilla JavaScript (ES6 Modules)

## Features

- **Online Multiplayer**: Create or join rooms using unique room codes.
- **AI Opponent**: Play offline against an AI with multiple difficulty levels (Easy/Hard).
- **Local PvP**: Play with a friend on the same device.
- **User Authentication**: Register and login to track your scores.
- **Persistent Scoring**: History of wins/draws is saved and reloaded across sessions.
- **Responsive Design**: Modern, premium UI with light/dark mode support.

## Project Structure

```text
├── backend/            # Express server and Socket.io logic
│   ├── models/         # Database models (NeDB)
│   ├── routes/         # Auth and Game API routes
│   └── server.js       # Entry point
├── frontend/           # Client-side code
│   ├── main.js         # Core game controller
│   ├── multiplayer.js  # Socket.io client logic
│   ├── ai.js           # Minimax algorithm for AI
│   └── index.html      # Main UI
└── database/           # Persistent .db files
```

## Installation & Setup

1. **Install Dependencies**:
   ```bash
   npm install
   ```

2. **Run the Server**:
   ```bash
   node backend/server.js
   ```

3. **Open the Game**:
   Navigate to `http://localhost:3000` (or the port specified in your console) in your browser.

## How to Play

1. **Local PvP**: Select "Local PvP" from the menu to play on one machine.
2. **Vs AI**: Select "Play vs AI", choose your difficulty, and try to beat the computer.
3. **Online**: 
   - Log in or Register first.
   - Click "Online Multiplayer".
   - Either "Create Room" to get a code or "Join Room" with an existing code.


