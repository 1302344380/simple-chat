# Simple Chat Room

[English](README.md) | [中文](README.zh-CN.md)

A real-time online chat room built with WebSocket, supporting text messages, images, and file sharing with room isolation.

## Features

- Real-time messaging via WebSocket
- Text and image messages
- Peer-to-peer file sharing (files transferred directly between clients)
- Room isolation (specify room via URL parameter `c`)
- Configurable allowed room list
- Modern and clean UI design
- Responsive design for mobile devices
- Automatic reconnection mechanism
- Image preview and full-screen viewing
- Chunked file transfer with progress tracking

## Installation

1. Clone or download the project

2. Install dependencies:
```bash
npm install
```

3. Configure environment variables (optional):
```bash
cp .env.example .env
```

Edit the `.env` file:
```env
PORT=3000
ALLOWED_ROOMS=room1,room2,room3
```

- `PORT`: Server port (default: 3000)
- `ALLOWED_ROOMS`: Comma-separated list of allowed rooms. Leave empty to allow all rooms

## Usage

Start the server:
```bash
npm start
```

The server will start at `http://localhost:3000`

### Accessing Chat Rooms

Open in your browser:
```
http://localhost:3000/?c=room_name
```

Examples:
- `http://localhost:3000/?c=room1` - Join room1
- `http://localhost:3000/?c=room2` - Join room2

### Room Isolation Rules

1. **Complete message isolation**: Users in room1 cannot see messages from room2
2. **Unauthorized rooms**: If `ALLOWED_ROOMS` is configured, accessing unauthorized rooms won't show errors but users won't receive any messages
3. **Unrestricted mode**: If `ALLOWED_ROOMS` is empty, all rooms are accessible

### Sending Messages

- **Text messages**: Type in the input box and press Enter or click the send button
- **Image messages**: Click the image icon to select an image, preview it, then click send
- **File sharing**: Click the file icon to select any file, which will be offered to other users in the room
- **View full-size images**: Click on any image in the chat to view it full-screen

### File Sharing

The file sharing feature uses a peer-to-peer approach:

1. **Sender**: Select a file using the file button - only metadata is sent to the server
2. **Receiver**: See the file offer and click "Download" to request the file
3. **Transfer**: The file is sent in 64KB chunks directly from sender to receiver through the WebSocket server
4. **Progress**: Real-time progress tracking during download
5. **Completion**: File automatically downloads to your device when complete

**Note**: Files are not stored on the server - they are transferred directly between clients. The sender must remain online for others to download the file.

## Technical Stack

- **Backend**: Node.js + WebSocket (ws library)
- **Frontend**: Vanilla HTML/CSS/JavaScript
- **Communication**: WebSocket protocol
- **File Transfer**: Chunked binary transfer with Base64 encoding

## Project Structure

```
simple-chat/
├── server.js           # WebSocket server with room management
├── package.json        # Project configuration
├── .env.example        # Environment variables template
├── README.md           # Project documentation
└── public/
    ├── index.html      # Frontend HTML
    ├── style.css       # Styles (not included in repo)
    └── app.js          # Client-side logic and WebSocket handling
```

## Architecture

### Server (server.js)

- HTTP server for serving static files
- WebSocket server for real-time communication
- Room-based client management
- Message broadcasting within rooms
- File transfer coordination (metadata and chunks)

### Client (public/app.js)

- WebSocket connection with auto-reconnect
- Message sending and receiving
- Image upload and preview
- File chunking and transfer logic
- Progress tracking for file downloads
- Binary data handling with Base64 encoding

## Message Protocol

The application uses JSON messages over WebSocket:

- `join`: Join a chat room
- `message`: Text message
- `image`: Image message (Base64)
- `file_offer`: Offer a file to the room (metadata only)
- `file_request`: Request to download a file
- `file_chunk`: File data chunk during transfer
- `file_complete`: File transfer completion signal
- `file_error`: File transfer error notification
- `system`: System notifications

## Important Notes

1. The server does not store any messages - all messages are forwarded in real-time only
2. Images are transmitted as Base64 - avoid sending very large images
3. Files are transferred peer-to-peer through the server - sender must stay online
4. Automatic reconnection on disconnect
5. Supports multiple concurrent users in each room
6. File chunks are 64KB each to optimize transfer speed and memory usage

## Security Considerations

- Room access can be restricted via `ALLOWED_ROOMS` configuration
- No authentication system - suitable for private/internal use
- All data transmitted over WebSocket (use WSS for production)
- No message persistence or logging

## License

ISC