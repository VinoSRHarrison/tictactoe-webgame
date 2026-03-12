const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const cors = require('cors');

// Import routes & db controllers (we'll implement these next)
const authRoutes = require('./routes/auth');
const gameRoutes = require('./routes/game');
const setupSockets = require('./sockets');

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../frontend')));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/game', gameRoutes);

// Fallback to serve index.html (Express 5.x regex syntax)
app.get(/^(.*)$/, (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend/index.html'));
});

// Setup WebSockets
setupSockets(io);

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
