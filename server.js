require('dotenv').config();
const http = require('http');
const fs = require('fs');
const path = require('path');
const { WebSocketServer } = require('ws');

const PORT = process.env.PORT || 3000;
const ALLOWED_ROOMS = process.env.ALLOWED_ROOMS ? process.env.ALLOWED_ROOMS.split(',').map(r => r.trim()) : [];

// Store connected clients by room
const rooms = new Map();

// Create HTTP server
const server = http.createServer((req, res) => {
  if (req.url === '/' || req.url.startsWith('/?')) {
    fs.readFile(path.join(__dirname, 'public', 'index.html'), (err, data) => {
      if (err) {
        res.writeHead(500);
        res.end('Error loading page');
        return;
      }
      res.writeHead(200, { 'Content-Type': 'text/html' });
      res.end(data);
    });
  } else if (req.url.startsWith('/public/')) {
    const filePath = path.join(__dirname, req.url);
    const ext = path.extname(filePath);
    const contentTypes = {
      '.css': 'text/css',
      '.js': 'text/javascript',
      '.png': 'image/png',
      '.jpg': 'image/jpeg',
      '.gif': 'image/gif'
    };

    fs.readFile(filePath, (err, data) => {
      if (err) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      res.writeHead(200, { 'Content-Type': contentTypes[ext] || 'text/plain' });
      res.end(data);
    });
  } else {
    res.writeHead(404);
    res.end('Not found');
  }
});

// Create WebSocket server
const wss = new WebSocketServer({ server });

wss.on('connection', (ws, req) => {
  let currentRoom = null;
  let isAuthenticated = false;

  ws.on('message', (message) => {
    try {
      const data = JSON.parse(message);

      // Handle room join
      if (data.type === 'join' && data.room) {
        const roomId = data.room;

        // Check if room is allowed (if ALLOWED_ROOMS is configured)
        if (ALLOWED_ROOMS.length > 0 && !ALLOWED_ROOMS.includes(roomId)) {
          // Silent fail - client won't receive any messages
          console.log(`Client attempted to join unauthorized room: ${roomId}`);
          currentRoom = roomId;
          isAuthenticated = false;
          ws.send(JSON.stringify({ type: 'joined', room: roomId, authorized: false }));
          return;
        }

        currentRoom = roomId;
        isAuthenticated = true;

        // Add client to room
        if (!rooms.has(roomId)) {
          rooms.set(roomId, new Set());
        }
        rooms.get(roomId).add(ws);

        console.log(`Client joined room: ${roomId}`);
        ws.send(JSON.stringify({ type: 'joined', room: roomId, authorized: true }));

        // Notify others in the room
        broadcast(roomId, {
          type: 'system',
          message: 'A user joined the chat',
          timestamp: Date.now()
        }, ws);
      }
      // Handle messages (text or image)
      else if ((data.type === 'message' || data.type === 'image') && currentRoom && isAuthenticated) {
        const messageData = {
          type: data.type,
          content: data.content,
          timestamp: Date.now()
        };

        // Broadcast to all clients in the same room (excluding sender)
        broadcast(currentRoom, messageData, ws);
      }
    } catch (error) {
      console.error('Error processing message:', error);
    }
  });

  ws.on('close', () => {
    if (currentRoom && rooms.has(currentRoom)) {
      rooms.get(currentRoom).delete(ws);

      // Clean up empty rooms
      if (rooms.get(currentRoom).size === 0) {
        rooms.delete(currentRoom);
      } else if (isAuthenticated) {
        // Notify others in the room
        broadcast(currentRoom, {
          type: 'system',
          message: 'A user left the chat',
          timestamp: Date.now()
        });
      }

      console.log(`Client left room: ${currentRoom}`);
    }
  });

  ws.on('error', (error) => {
    console.error('WebSocket error:', error);
  });
});

// Broadcast message to all clients in a room
function broadcast(roomId, data, excludeWs = null) {
  if (!rooms.has(roomId)) return;

  const message = JSON.stringify(data);
  rooms.get(roomId).forEach((client) => {
    if (client !== excludeWs && client.readyState === 1) { // 1 = OPEN
      client.send(message);
    }
  });
}

server.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  if (ALLOWED_ROOMS.length > 0) {
    console.log(`Allowed rooms: ${ALLOWED_ROOMS.join(', ')}`);
  } else {
    console.log('All rooms are allowed (no restrictions)');
  }
});
