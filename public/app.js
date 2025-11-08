// Get room ID from URL parameter 'c'
const urlParams = new URLSearchParams(window.location.search);
const roomId = urlParams.get('c') || 'default';

// DOM elements
const chatMessages = document.getElementById('chatMessages');
const messageInput = document.getElementById('messageInput');
const sendBtn = document.getElementById('sendBtn');
const imageBtn = document.getElementById('imageBtn');
const imageInput = document.getElementById('imageInput');
const fileBtn = document.getElementById('fileBtn');
const fileInput = document.getElementById('fileInput');
const imagePreview = document.getElementById('imagePreview');
const previewImg = document.getElementById('previewImg');
const removeImageBtn = document.getElementById('removeImageBtn');
const roomName = document.getElementById('roomName');
const statusIndicator = document.getElementById('statusIndicator');
const imageModal = document.getElementById('imageModal');
const modalImage = document.getElementById('modalImage');
const modalClose = document.getElementById('modalClose');

let ws = null;
let selectedImage = null;
let isAuthorized = false;
let clientId = null;

// File sharing state
const offeredFiles = new Map(); // Files offered by this client
const availableFiles = new Map(); // Files offered by others
const CHUNK_SIZE = 64 * 1024; // 64KB chunks

// Initialize WebSocket connection
function connect() {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}`;

    ws = new WebSocket(wsUrl);

    ws.onopen = () => {
        console.log('Connected to server');
        statusIndicator.classList.remove('disconnected');

        // Join the room
        ws.send(JSON.stringify({
            type: 'join',
            room: roomId
        }));
    };

    ws.onmessage = (event) => {
        try {
            const data = JSON.parse(event.data);

            if (data.type === 'joined') {
                roomName.textContent = `Room: ${data.room}`;
                isAuthorized = data.authorized;
                clientId = data.clientId;

                if (!isAuthorized) {
                    addSystemMessage('Connected to room, but not authorized to receive messages');
                } else {
                    addSystemMessage('Connected to chat room');
                }
            } else if (data.type === 'message') {
                addMessage(data.content, 'other', data.timestamp);
            } else if (data.type === 'image') {
                addImageMessage(data.content, 'other', data.timestamp);
            } else if (data.type === 'system') {
                addSystemMessage(data.message);
            } else if (data.type === 'file_offer') {
                handleFileOffer(data);
            } else if (data.type === 'file_request') {
                handleFileRequest(data);
            } else if (data.type === 'file_chunk') {
                handleFileChunk(data);
            } else if (data.type === 'file_complete') {
                handleFileComplete(data);
            } else if (data.type === 'file_error') {
                handleFileError(data);
            }
        } catch (error) {
            console.error('Error parsing message:', error);
        }
    };

    ws.onclose = () => {
        console.log('Disconnected from server');
        statusIndicator.classList.add('disconnected');
        addSystemMessage('Disconnected from server. Reconnecting...');

        // Attempt to reconnect after 3 seconds
        setTimeout(connect, 3000);
    };

    ws.onerror = (error) => {
        console.error('WebSocket error:', error);
    };
}

// Send text message
function sendMessage() {
    const message = messageInput.value.trim();

    if (message && ws && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({
            type: 'message',
            content: message
        }));

        addMessage(message, 'own');
        messageInput.value = '';
    }
}

// Send image
function sendImage() {
    if (selectedImage && ws && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({
            type: 'image',
            content: selectedImage
        }));

        addImageMessage(selectedImage, 'own');
        clearImagePreview();
    }
}

// Add text message to chat
function addMessage(content, sender, timestamp = Date.now()) {
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${sender}`;

    const bubbleDiv = document.createElement('div');
    bubbleDiv.className = 'message-bubble';
    bubbleDiv.textContent = content;

    const timeDiv = document.createElement('div');
    timeDiv.className = 'message-time';
    timeDiv.textContent = formatTime(timestamp);

    messageDiv.appendChild(bubbleDiv);
    messageDiv.appendChild(timeDiv);
    chatMessages.appendChild(messageDiv);

    scrollToBottom();
}

// Add image message to chat
function addImageMessage(imageData, sender, timestamp = Date.now()) {
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${sender}`;

    const bubbleDiv = document.createElement('div');
    bubbleDiv.className = 'message-bubble';

    const img = document.createElement('img');
    img.src = imageData;
    img.className = 'message-image';
    img.alt = 'Shared image';

    // Click to view full size
    img.onclick = () => {
        modalImage.src = imageData;
        imageModal.style.display = 'flex';
    };

    bubbleDiv.appendChild(img);

    const timeDiv = document.createElement('div');
    timeDiv.className = 'message-time';
    timeDiv.textContent = formatTime(timestamp);

    messageDiv.appendChild(bubbleDiv);
    messageDiv.appendChild(timeDiv);
    chatMessages.appendChild(messageDiv);

    scrollToBottom();
}

// Add system message
function addSystemMessage(message) {
    const messageDiv = document.createElement('div');
    messageDiv.className = 'system-message';
    messageDiv.textContent = message;
    chatMessages.appendChild(messageDiv);
    scrollToBottom();
}

// Format timestamp
function formatTime(timestamp) {
    const date = new Date(timestamp);
    const hours = date.getHours().toString().padStart(2, '0');
    const minutes = date.getMinutes().toString().padStart(2, '0');
    return `${hours}:${minutes}`;
}

// Scroll to bottom of chat
function scrollToBottom() {
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

// Handle image selection
imageBtn.addEventListener('click', () => {
    imageInput.click();
});

imageInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file && file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = (event) => {
            selectedImage = event.target.result;
            previewImg.src = selectedImage;
            imagePreview.style.display = 'block';
        };
        reader.readAsDataURL(file);
    }
});

removeImageBtn.addEventListener('click', clearImagePreview);

function clearImagePreview() {
    selectedImage = null;
    imagePreview.style.display = 'none';
    previewImg.src = '';
    imageInput.value = '';
}

// Send message on button click
sendBtn.addEventListener('click', () => {
    if (selectedImage) {
        sendImage();
    } else {
        sendMessage();
    }
});

// Send message on Enter key
messageInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        if (selectedImage) {
            sendImage();
        } else {
            sendMessage();
        }
    }
});

// Close modal
modalClose.addEventListener('click', () => {
    imageModal.style.display = 'none';
});

imageModal.addEventListener('click', (e) => {
    if (e.target === imageModal) {
        imageModal.style.display = 'none';
    }
});

// ===== File Sharing Functions =====

// Handle file selection
fileBtn.addEventListener('click', () => {
    fileInput.click();
});

fileInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) {
        sendFileOffer(file);
        fileInput.value = '';
    }
});

// Send file offer (metadata only)
function sendFileOffer(file) {
    const fileId = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

    // Store file reference
    offeredFiles.set(fileId, file);

    // Send metadata to others
    ws.send(JSON.stringify({
        type: 'file_offer',
        fileId: fileId,
        fileName: file.name,
        fileSize: file.size,
        fileType: file.type,
        timestamp: Date.now()
    }));

    // Display in own chat
    addFileMessage({
        fileId: fileId,
        fileName: file.name,
        fileSize: file.size,
        fileType: file.type,
        timestamp: Date.now()
    }, 'own');
}

// Handle incoming file offer
function handleFileOffer(data) {
    availableFiles.set(data.fileId, {
        fileName: data.fileName,
        fileSize: data.fileSize,
        fileType: data.fileType,
        senderId: data.senderId
    });

    addFileMessage(data, 'other');
}

// Add file message card to chat
function addFileMessage(fileData, sender) {
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${sender}`;
    messageDiv.dataset.fileId = fileData.fileId;

    const bubbleDiv = document.createElement('div');
    bubbleDiv.className = 'message-bubble';

    const fileCard = document.createElement('div');
    fileCard.className = 'file-card';

    // File icon
    const fileIcon = document.createElement('div');
    fileIcon.className = 'file-icon';
    fileIcon.innerHTML = `
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"></path>
            <polyline points="13 2 13 9 20 9"></polyline>
        </svg>
    `;

    // File info
    const fileInfo = document.createElement('div');
    fileInfo.className = 'file-info';

    const fileName = document.createElement('div');
    fileName.className = 'file-name';
    fileName.textContent = fileData.fileName;
    fileName.title = fileData.fileName;

    const fileSize = document.createElement('div');
    fileSize.className = 'file-size';
    fileSize.textContent = formatFileSize(fileData.fileSize);

    const fileStatus = document.createElement('div');
    fileStatus.className = 'file-status';
    fileStatus.textContent = sender === 'own' ? 'Ready to share' : 'Click to download';

    fileInfo.appendChild(fileName);
    fileInfo.appendChild(fileSize);
    fileInfo.appendChild(fileStatus);

    fileCard.appendChild(fileIcon);
    fileCard.appendChild(fileInfo);

    // Add download button for received files
    if (sender === 'other') {
        const downloadBtn = document.createElement('button');
        downloadBtn.className = 'file-download-btn';
        downloadBtn.textContent = 'Download';
        downloadBtn.onclick = () => requestFileDownload(fileData.fileId, downloadBtn, fileStatus);
        fileCard.appendChild(downloadBtn);
    }

    bubbleDiv.appendChild(fileCard);

    const timeDiv = document.createElement('div');
    timeDiv.className = 'message-time';
    timeDiv.textContent = formatTime(fileData.timestamp);

    messageDiv.appendChild(bubbleDiv);
    messageDiv.appendChild(timeDiv);
    chatMessages.appendChild(messageDiv);

    scrollToBottom();
}

// Request file download
function requestFileDownload(fileId, button, statusDiv) {
    button.disabled = true;
    button.textContent = 'Requesting...';
    statusDiv.textContent = 'Requesting file...';

    ws.send(JSON.stringify({
        type: 'file_request',
        fileId: fileId,
        requesterId: clientId
    }));
}

// Handle file request (sender uploads file)
async function handleFileRequest(data) {
    const file = offeredFiles.get(data.fileId);

    if (!file) {
        ws.send(JSON.stringify({
            type: 'file_error',
            fileId: data.fileId,
            requesterId: data.requesterId,
            error: 'File no longer available'
        }));
        return;
    }

    // Read and send file in chunks
    const totalChunks = Math.ceil(file.size / CHUNK_SIZE);

    for (let i = 0; i < totalChunks; i++) {
        const start = i * CHUNK_SIZE;
        const end = Math.min(start + CHUNK_SIZE, file.size);
        const chunk = file.slice(start, end);

        const reader = new FileReader();

        await new Promise((resolve) => {
            reader.onload = (e) => {
                // Convert ArrayBuffer to Base64 using a more reliable method
                const bytes = new Uint8Array(e.target.result);
                const chunkSize = 0x8000; // Process in 32KB sub-chunks to avoid call stack issues
                let base64 = '';

                for (let offset = 0; offset < bytes.length; offset += chunkSize) {
                    const subChunk = bytes.subarray(offset, Math.min(offset + chunkSize, bytes.length));
                    base64 += String.fromCharCode.apply(null, subChunk);
                }

                const encodedChunk = btoa(base64);

                ws.send(JSON.stringify({
                    type: 'file_chunk',
                    fileId: data.fileId,
                    requesterId: data.requesterId,
                    chunk: encodedChunk,
                    chunkIndex: i,
                    totalChunks: totalChunks
                }));
                resolve();
            };
            reader.readAsArrayBuffer(chunk);
        });
    }

    ws.send(JSON.stringify({
        type: 'file_complete',
        fileId: data.fileId,
        requesterId: data.requesterId
    }));
}

// Handle incoming file chunk
function handleFileChunk(data) {
    const fileInfo = availableFiles.get(data.fileId);
    if (!fileInfo) return;

    // Initialize binary chunks array if needed
    if (!fileInfo.binaryChunks) {
        fileInfo.binaryChunks = new Array(data.totalChunks);
        fileInfo.receivedChunks = 0;
    }

    // Decode chunk immediately and store as binary
    if (!fileInfo.binaryChunks[data.chunkIndex]) {
        try {
            // Decode base64 to binary
            const binaryString = atob(data.chunk);
            const bytes = new Uint8Array(binaryString.length);
            for (let i = 0; i < binaryString.length; i++) {
                bytes[i] = binaryString.charCodeAt(i);
            }
            fileInfo.binaryChunks[data.chunkIndex] = bytes;
            fileInfo.receivedChunks++;
        } catch (error) {
            console.error(`Error decoding chunk ${data.chunkIndex}:`, error);
        }
    }

    // Update progress
    const progress = Math.round((fileInfo.receivedChunks / data.totalChunks) * 100);
    const messageDiv = document.querySelector(`[data-file-id="${data.fileId}"]`);
    if (messageDiv) {
        const statusDiv = messageDiv.querySelector('.file-status');
        const button = messageDiv.querySelector('.file-download-btn');
        if (statusDiv) statusDiv.textContent = `Downloading... ${progress}%`;
        if (button) button.textContent = `${progress}%`;
    }
}

// Handle file transfer complete
function handleFileComplete(data) {
    const fileInfo = availableFiles.get(data.fileId);
    if (!fileInfo) return;

    try {
        // Check if all binary chunks are received
        if (!fileInfo.binaryChunks) {
            throw new Error('No chunks received');
        }

        // Check for missing chunks
        const missingChunks = [];
        for (let i = 0; i < fileInfo.binaryChunks.length; i++) {
            if (!fileInfo.binaryChunks[i]) {
                missingChunks.push(i);
            }
        }

        if (missingChunks.length > 0) {
            throw new Error(`Missing ${missingChunks.length} chunks`);
        }

        // Combine all binary chunks into a single blob
        const blob = new Blob(fileInfo.binaryChunks, { type: fileInfo.fileType || 'application/octet-stream' });

        // Trigger download
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = fileInfo.fileName;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

        console.log(`File download complete: ${fileInfo.fileName} (${blob.size} bytes)`);

        // Update UI
        const messageDiv = document.querySelector(`[data-file-id="${data.fileId}"]`);
        if (messageDiv) {
            const statusDiv = messageDiv.querySelector('.file-status');
            const button = messageDiv.querySelector('.file-download-btn');
            if (statusDiv) statusDiv.textContent = 'Download complete';
            if (button) {
                button.textContent = 'Downloaded';
                button.disabled = true;
            }
        }

        // Clean up
        delete fileInfo.binaryChunks;
    } catch (error) {
        console.error('Error completing file download:', error);
        console.error('File info:', {
            fileName: fileInfo.fileName,
            chunksReceived: fileInfo.receivedChunks,
            totalChunks: fileInfo.binaryChunks ? fileInfo.binaryChunks.length : 0
        });

        // Show error in UI
        const messageDiv = document.querySelector(`[data-file-id="${data.fileId}"]`);
        if (messageDiv) {
            const statusDiv = messageDiv.querySelector('.file-status');
            const button = messageDiv.querySelector('.file-download-btn');
            if (statusDiv) statusDiv.textContent = `Download failed: ${error.message}`;
            if (button) {
                button.textContent = 'Failed';
                button.disabled = true;
            }
        }
    }
}

// Handle file error
function handleFileError(data) {
    const messageDiv = document.querySelector(`[data-file-id="${data.fileId}"]`);
    if (messageDiv) {
        const statusDiv = messageDiv.querySelector('.file-status');
        const button = messageDiv.querySelector('.file-download-btn');
        if (statusDiv) statusDiv.textContent = data.error || 'Download failed';
        if (button) {
            button.textContent = 'Failed';
            button.disabled = true;
        }
    }
}

// Format file size
function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
}

// Initialize connection
connect();
