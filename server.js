const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

// טעינת הקובץ index.html ישירות מאותו מקום (ללא תיקיית public)
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

const players = {};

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

  socket.on('disconnect', () => {
    delete players[socket.id];
    io.emit('playerDisconnected', socket.id);
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`השרת רץ על פורט ${PORT}`);
});
