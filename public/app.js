// Get room ID from URL parameter 'c'
const urlParams = new URLSearchParams(window.location.search);
const roomId = urlParams.get('c') || 'default';

// DOM elements
const chatMessages = document.getElementById('chatMessages');
const messageInput = document.getElementById('messageInput');
const sendBtn = document.getElementById('sendBtn');
const imageBtn = document.getElementById('imageBtn');
const imageInput = document.getElementById('imageInput');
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

// Initialize connection
connect();
