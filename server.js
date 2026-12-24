const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

// קוד סודי להפעלת הזרקור (רק למי שיודע את הקוד)
const ADMIN_CODE = "עידו1";

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

const players = {};
let spotlightActive = false;

io.on('connection', (socket) => {
  players[socket.id] = {
    x: 400,
    y: 300,
    name: 'אורח_' + socket.id.substring(0, 4),
    color: '#' + Math.floor(Math.random()*16777215).toString(16),
    message: '',
    messageTimeout: null
  };

  socket.emit('currentPlayers', players);
  socket.broadcast.emit('newPlayer', { id: socket.id, player: players[socket.id] });

  socket.on('move', (coords) => {
    if (players[socket.id]) {
      players[socket.id].x = coords.x;
      players[socket.id].y = coords.y;
      io.emit('playerMoved', { id: socket.id, x: coords.x, y: coords.y });
    }
  });

  socket.on('chatMessage', (msg) => {
    if (players[socket.id]) {
      players[socket.id].message = msg.substring(0, 40);
      io.emit('playerChat', { id: socket.id, message: players[socket.id].message });

      clearTimeout(players[socket.id].messageTimeout);
      players[socket.id].messageTimeout = setTimeout(() => {
        if (players[socket.id]) {
          players[socket.id].message = '';
          io.emit('playerChat', { id: socket.id, message: '' });
        }
      }, 5000);
    }
  });

  // הפעלת זרקור אקראי (רק עם קוד אדמין תקין)
  socket.on('triggerSpotlight', (code) => {
    if (code !== ADMIN_CODE || spotlightActive) return;

    const playerIds = Object.keys(players);
    if (playerIds.length === 0) return;

    spotlightActive = true;
    const winnerId = playerIds[Math.floor(Math.random() * playerIds.length)];

    io.emit('startSpotlight', { winnerId });

    setTimeout(() => {
      spotlightActive = false;
      io.emit('stopSpotlight');
    }, 9000);
  });

  socket.on('disconnect', () => {
    delete players[socket.id];
    io.emit('playerDisconnected', socket.id);
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`השרת רץ על פורט ${PORT}`);
});
