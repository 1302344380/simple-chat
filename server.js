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
  const clientId = generateClientId();
  ws.clientId = clientId;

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
          ws.send(JSON.stringify({ type: 'joined', room: roomId, authorized: false, clientId: clientId }));
          return;
        }

        currentRoom = roomId;
        isAuthenticated = true;

        // Add client to room
        if (!rooms.has(roomId)) {
          rooms.set(roomId, new Set());
        }
        rooms.get(roomId).add(ws);

        console.log(`Client ${clientId} joined room: ${roomId}`);
        ws.send(JSON.stringify({ type: 'joined', room: roomId, authorized: true, clientId: clientId }));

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
      // Handle file offer
      else if (data.type === 'file_offer' && currentRoom && isAuthenticated) {
        const fileOfferData = {
          type: 'file_offer',
          fileId: data.fileId,
          fileName: data.fileName,
          fileSize: data.fileSize,
          fileType: data.fileType,
          senderId: clientId,
          timestamp: data.timestamp
        };

        // Broadcast file offer to all clients in the room (excluding sender)
        broadcast(currentRoom, fileOfferData, ws);
        console.log(`File offer: ${data.fileName} (${data.fileSize} bytes) from client ${clientId}`);
      }
      // Handle file request
      else if (data.type === 'file_request' && currentRoom && isAuthenticated) {
        // Forward request to the specific sender
        const requestData = {
          type: 'file_request',
          fileId: data.fileId,
          requesterId: data.requesterId
        };

        // Find the sender and forward the request
        forwardToClient(currentRoom, requestData, data.requesterId);
        console.log(`File request: ${data.fileId} from client ${clientId}`);
      }
      // Handle file chunk
      else if (data.type === 'file_chunk' && currentRoom && isAuthenticated) {
        // Forward chunk to the requester only
        const chunkData = {
          type: 'file_chunk',
          fileId: data.fileId,
          chunk: data.chunk,
          chunkIndex: data.chunkIndex,
          totalChunks: data.totalChunks
        };

        // Forward to specific requester
        sendToClient(currentRoom, data.requesterId, chunkData);
      }
      // Handle file complete
      else if (data.type === 'file_complete' && currentRoom && isAuthenticated) {
        const completeData = {
          type: 'file_complete',
          fileId: data.fileId
        };

        // Forward to specific requester
        sendToClient(currentRoom, data.requesterId, completeData);
        console.log(`File transfer complete: ${data.fileId}`);
      }
      // Handle file error
      else if (data.type === 'file_error' && currentRoom && isAuthenticated) {
        const errorData = {
          type: 'file_error',
          fileId: data.fileId,
          error: data.error
        };

        // Forward to specific requester
        sendToClient(currentRoom, data.requesterId, errorData);
        console.log(`File transfer error: ${data.fileId} - ${data.error}`);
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

// Generate unique client ID
function generateClientId() {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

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

// Send message to a specific client by ID
function sendToClient(roomId, clientId, data) {
  if (!rooms.has(roomId)) return;

  const message = JSON.stringify(data);
  rooms.get(roomId).forEach((client) => {
    if (client.clientId === clientId && client.readyState === 1) {
      client.send(message);
    }
  });
}

// Forward message to all clients except the requester
function forwardToClient(roomId, data, excludeClientId) {
  if (!rooms.has(roomId)) return;

  const message = JSON.stringify(data);
  rooms.get(roomId).forEach((client) => {
    if (client.clientId !== excludeClientId && client.readyState === 1) {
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
