const Datastore = require('nedb-promises');
const path = require('path');

// Initialize local JSON files for persistent storage (acts like MongoDB locally)
const db = {
    users: Datastore.create({ filename: path.join(__dirname, '../../database/users.db'), autoload: true }),
    games: Datastore.create({ filename: path.join(__dirname, '../../database/games.db'), autoload: true }),
    scores: Datastore.create({ filename: path.join(__dirname, '../../database/scores.db'), autoload: true }),
    room_sessions: Datastore.create({ filename: path.join(__dirname, '../../database/room_sessions.db'), autoload: true })
};

// Add indexes for uniqueness and fast lookup
db.users.ensureIndex({ fieldName: 'username', unique: true });
db.scores.ensureIndex({ fieldName: 'user_id', unique: true });

module.exports = db;
