const express = require('express');
const db = require('../models/db');

const router = express.Router();

// Middleware to verify simple token (Header: "Authorization: Bearer <username>")
// Note: In a real app we'd decode the JWT, but for simplicity here we just pass username
const requireAuth = async (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader) return res.status(401).json({ error: 'No token provided' });

    const username = authHeader.split(' ')[1]; // "Bearer username" (simplified)
    const user = await db.users.findOne({ username });
    
    if (!user) return res.status(401).json({ error: 'Invalid user' });

    req.user = user;
    next();
};

// Save Game
router.post('/save', requireAuth, async (req, res) => {
    try {
        const { game_mode, player_o, winner, moves } = req.body;
        
        await db.games.insert({
            game_id: Date.now().toString(),
            player_x: req.user.username,
            player_o: player_o || 'AI',
            game_mode,
            winner,
            moves,
            timestamp: new Date()
        });

        // Update stats for Player X
        const scoreDoc = await db.scores.findOne({ user_id: req.user._id });
        if (scoreDoc) {
            let updateObj = {};
            if (winner === req.user.username) updateObj = { wins: scoreDoc.wins + 1 };
            else if (winner === 'draw') updateObj = { draws: scoreDoc.draws + 1 };
            else updateObj = { losses: scoreDoc.losses + 1 };

            await db.scores.update({ user_id: req.user._id }, { $set: updateObj });
        }

        res.json({ message: 'Game saved successfully' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to save game' });
    }
});

// Get User Stats
router.get('/stats/:username', async (req, res) => {
    try {
        const user = await db.users.findOne({ username: req.params.username });
        if (!user) return res.status(404).json({ error: 'User not found' });

        const stats = await db.scores.findOne({ user_id: user._id });
        res.json(stats);
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch stats' });
    }
});

module.exports = router;
