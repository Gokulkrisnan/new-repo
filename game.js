/**
 * Snake Game - Elegant Edition
 * Complete game logic with localStorage persistence
 */

// ============================================
// DOM Elements
// ============================================
const pages = {
    login: document.getElementById('login-page'),
    game: document.getElementById('game-page'),
    history: document.getElementById('history-page')
};

const elements = {
    // Login
    loginForm: document.getElementById('login-form'),
    usernameInput: document.getElementById('username'),
    
    // Game
    canvas: document.getElementById('game-canvas'),
    playerName: document.getElementById('player-name'),
    currentScore: document.getElementById('current-score'),
    highScore: document.getElementById('high-score'),
    gameOverlay: document.getElementById('game-overlay'),
    overlayTitle: document.getElementById('overlay-title'),
    overlayMessage: document.getElementById('overlay-message'),
    startBtn: document.getElementById('start-btn'),
    historyBtn: document.getElementById('history-btn'),
    logoutBtn: document.getElementById('logout-btn'),
    
    // History
    backBtn: document.getElementById('back-btn'),
    totalGames: document.getElementById('total-games'),
    bestScore: document.getElementById('best-score'),
    avgScore: document.getElementById('avg-score'),
    historyEntries: document.getElementById('history-entries'),
    noHistory: document.getElementById('no-history'),
    clearHistoryBtn: document.getElementById('clear-history')
};

// ============================================
// Game State
// ============================================
const GRID_SIZE = 20;
const CANVAS_SIZE = 400;
const CELL_SIZE = CANVAS_SIZE / GRID_SIZE;

let gameState = {
    snake: [],
    food: { x: 0, y: 0 },
    direction: { x: 1, y: 0 },
    nextDirection: { x: 1, y: 0 },
    score: 0,
    isRunning: false,
    gameLoop: null,
    speed: 150,
    startTime: null
};

let userData = {
    username: '',
    history: [],
    highScore: 0
};

const ctx = elements.canvas.getContext('2d');

// ============================================
// Initialization
// ============================================
function init() {
    // Set canvas size
    elements.canvas.width = CANVAS_SIZE;
    elements.canvas.height = CANVAS_SIZE;
    
    // Load user data
    loadUserData();
    
    // Setup event listeners
    setupEventListeners();
    
    // Check if user is logged in
    if (userData.username) {
        showPage('game');
        updateUI();
    }
    
    // Initial draw
    drawGrid();
}

// ============================================
// Storage Functions
// ============================================
function loadUserData() {
    const saved = localStorage.getItem('snakeGameUser');
    if (saved) {
        userData = JSON.parse(saved);
    }
}

function saveUserData() {
    localStorage.setItem('snakeGameUser', JSON.stringify(userData));
}

// ============================================
// Page Navigation
// ============================================
function showPage(pageName) {
    Object.values(pages).forEach(page => page.classList.remove('active'));
    pages[pageName].classList.add('active');
    
    if (pageName === 'history') {
        renderHistory();
    }
}

// ============================================
// UI Updates
// ============================================
function updateUI() {
    elements.playerName.textContent = userData.username;
    elements.highScore.textContent = userData.highScore;
    elements.currentScore.textContent = gameState.score;
}

function showOverlay(title, message, buttonText = 'Start Game') {
    elements.overlayTitle.textContent = title;
    elements.overlayMessage.textContent = message;
    elements.startBtn.querySelector('span').textContent = buttonText;
    elements.gameOverlay.classList.remove('hidden');
}

function hideOverlay() {
    elements.gameOverlay.classList.add('hidden');
}

// ============================================
// Event Listeners
// ============================================
function setupEventListeners() {
    // Login form
    elements.loginForm.addEventListener('submit', handleLogin);
    
    // Game controls
    elements.startBtn.addEventListener('click', startGame);
    elements.historyBtn.addEventListener('click', () => showPage('history'));
    elements.logoutBtn.addEventListener('click', handleLogout);
    
    // History
    elements.backBtn.addEventListener('click', () => showPage('game'));
    elements.clearHistoryBtn.addEventListener('click', clearHistory);
    
    // Keyboard controls
    document.addEventListener('keydown', handleKeydown);
    
    // Mobile controls
    document.querySelectorAll('.control-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            handleDirection(btn.dataset.dir);
        });
    });
    
    // Touch swipe controls
    setupTouchControls();
}

function handleLogin(e) {
    e.preventDefault();
    const username = elements.usernameInput.value.trim();
    
    if (username.length >= 2) {
        userData.username = username;
        saveUserData();
        showPage('game');
        updateUI();
    }
}

function handleLogout() {
    // Stop game if running
    if (gameState.isRunning) {
        stopGame();
    }
    
    // Clear user data
    userData = { username: '', history: [], highScore: 0 };
    localStorage.removeItem('snakeGameUser');
    
    // Reset form and show login
    elements.usernameInput.value = '';
    showPage('login');
}

function handleKeydown(e) {
    if (!gameState.isRunning) return;
    
    const keyMap = {
        'ArrowUp': 'up',
        'ArrowDown': 'down',
        'ArrowLeft': 'left',
        'ArrowRight': 'right',
        'w': 'up',
        's': 'down',
        'a': 'left',
        'd': 'right'
    };
    
    const dir = keyMap[e.key];
    if (dir) {
        e.preventDefault();
        handleDirection(dir);
    }
}

function handleDirection(dir) {
    const directions = {
        'up': { x: 0, y: -1 },
        'down': { x: 0, y: 1 },
        'left': { x: -1, y: 0 },
        'right': { x: 1, y: 0 }
    };
    
    const newDir = directions[dir];
    
    // Prevent 180-degree turns
    if (gameState.direction.x + newDir.x !== 0 || 
        gameState.direction.y + newDir.y !== 0) {
        gameState.nextDirection = newDir;
    }
}

function setupTouchControls() {
    let touchStartX = 0;
    let touchStartY = 0;
    
    elements.canvas.addEventListener('touchstart', (e) => {
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
    }, { passive: true });
    
    elements.canvas.addEventListener('touchend', (e) => {
        if (!gameState.isRunning) return;
        
        const touchEndX = e.changedTouches[0].clientX;
        const touchEndY = e.changedTouches[0].clientY;
        
        const diffX = touchEndX - touchStartX;
        const diffY = touchEndY - touchStartY;
        
        if (Math.abs(diffX) > Math.abs(diffY)) {
            handleDirection(diffX > 0 ? 'right' : 'left');
        } else {
            handleDirection(diffY > 0 ? 'down' : 'up');
        }
    }, { passive: true });
}

// ============================================
// Game Logic
// ============================================
function startGame() {
    // Reset game state
    gameState.snake = [
        { x: 10, y: 10 },
        { x: 9, y: 10 },
        { x: 8, y: 10 }
    ];
    gameState.direction = { x: 1, y: 0 };
    gameState.nextDirection = { x: 1, y: 0 };
    gameState.score = 0;
    gameState.speed = 150;
    gameState.isRunning = true;
    gameState.startTime = Date.now();
    
    // Place food
    placeFood();
    
    // Update UI
    updateUI();
    hideOverlay();
    
    // Start game loop
    gameLoop();
}

function stopGame() {
    gameState.isRunning = false;
    if (gameState.gameLoop) {
        clearTimeout(gameState.gameLoop);
    }
}

function gameLoop() {
    if (!gameState.isRunning) return;
    
    // Update direction
    gameState.direction = { ...gameState.nextDirection };
    
    // Move snake
    const head = {
        x: gameState.snake[0].x + gameState.direction.x,
        y: gameState.snake[0].y + gameState.direction.y
    };
    
    // Check collisions
    if (checkCollision(head)) {
        gameOver();
        return;
    }
    
    // Add new head
    gameState.snake.unshift(head);
    
    // Check food
    if (head.x === gameState.food.x && head.y === gameState.food.y) {
        eatFood();
    } else {
        gameState.snake.pop();
    }
    
    // Draw
    draw();
    
    // Schedule next frame
    gameState.gameLoop = setTimeout(gameLoop, gameState.speed);
}

function checkCollision(head) {
    // Wall collision
    if (head.x < 0 || head.x >= GRID_SIZE || head.y < 0 || head.y >= GRID_SIZE) {
        return true;
    }
    
    // Self collision (skip head)
    for (let i = 0; i < gameState.snake.length; i++) {
        if (gameState.snake[i].x === head.x && gameState.snake[i].y === head.y) {
            return true;
        }
    }
    
    return false;
}

function placeFood() {
    let newFood;
    do {
        newFood = {
            x: Math.floor(Math.random() * GRID_SIZE),
            y: Math.floor(Math.random() * GRID_SIZE)
        };
    } while (gameState.snake.some(seg => seg.x === newFood.x && seg.y === newFood.y));
    
    gameState.food = newFood;
}

function eatFood() {
    gameState.score += 10;
    elements.currentScore.textContent = gameState.score;
    
    // Increase speed
    if (gameState.speed > 50) {
        gameState.speed -= 2;
    }
    
    // Place new food
    placeFood();
    
    // Update high score
    if (gameState.score > userData.highScore) {
        userData.highScore = gameState.score;
        elements.highScore.textContent = userData.highScore;
    }
}

function gameOver() {
    stopGame();
    
    // Calculate duration
    const duration = Math.floor((Date.now() - gameState.startTime) / 1000);
    
    // Save to history
    const entry = {
        score: gameState.score,
        date: new Date().toISOString(),
        duration: duration
    };
    
    userData.history.unshift(entry);
    userData.history = userData.history.slice(0, 50); // Keep last 50 games
    
    // Update high score
    if (gameState.score > userData.highScore) {
        userData.highScore = gameState.score;
    }
    
    saveUserData();
    
    // Show overlay
    showOverlay(
        'Game Over!',
        `Score: ${gameState.score} | Duration: ${formatDuration(duration)}`,
        'Play Again'
    );
}

// ============================================
// Drawing
// ============================================
function draw() {
    // Clear canvas
    ctx.fillStyle = '#0f0f1a';
    ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
    
    // Draw grid
    drawGrid();
    
    // Draw food
    drawFood();
    
    // Draw snake
    drawSnake();
}

function drawGrid() {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.03)';
    ctx.lineWidth = 1;
    
    for (let i = 0; i <= GRID_SIZE; i++) {
        ctx.beginPath();
        ctx.moveTo(i * CELL_SIZE, 0);
        ctx.lineTo(i * CELL_SIZE, CANVAS_SIZE);
        ctx.stroke();
        
        ctx.beginPath();
        ctx.moveTo(0, i * CELL_SIZE);
        ctx.lineTo(CANVAS_SIZE, i * CELL_SIZE);
        ctx.stroke();
    }
}

function drawSnake() {
    gameState.snake.forEach((segment, index) => {
        const x = segment.x * CELL_SIZE;
        const y = segment.y * CELL_SIZE;
        const padding = 1;
        
        // Gradient from head to tail
        const hue = 160 + (index * 2);
        const saturation = 70 - (index * 2);
        const lightness = 50 - (index * 1);
        
        ctx.fillStyle = `hsl(${hue}, ${saturation}%, ${lightness}%)`;
        
        // Rounded rectangle
        const radius = index === 0 ? 6 : 4;
        drawRoundedRect(
            x + padding,
            y + padding,
            CELL_SIZE - padding * 2,
            CELL_SIZE - padding * 2,
            radius
        );
        
        // Eyes on head
        if (index === 0) {
            ctx.fillStyle = '#fff';
            const eyeSize = 3;
            const eyeOffset = CELL_SIZE / 3;
            
            if (gameState.direction.x === 1) {
                ctx.beginPath();
                ctx.arc(x + CELL_SIZE - 6, y + eyeOffset, eyeSize, 0, Math.PI * 2);
                ctx.arc(x + CELL_SIZE - 6, y + CELL_SIZE - eyeOffset, eyeSize, 0, Math.PI * 2);
                ctx.fill();
            } else if (gameState.direction.x === -1) {
                ctx.beginPath();
                ctx.arc(x + 6, y + eyeOffset, eyeSize, 0, Math.PI * 2);
                ctx.arc(x + 6, y + CELL_SIZE - eyeOffset, eyeSize, 0, Math.PI * 2);
                ctx.fill();
            } else if (gameState.direction.y === -1) {
                ctx.beginPath();
                ctx.arc(x + eyeOffset, y + 6, eyeSize, 0, Math.PI * 2);
                ctx.arc(x + CELL_SIZE - eyeOffset, y + 6, eyeSize, 0, Math.PI * 2);
                ctx.fill();
            } else {
                ctx.beginPath();
                ctx.arc(x + eyeOffset, y + CELL_SIZE - 6, eyeSize, 0, Math.PI * 2);
                ctx.arc(x + CELL_SIZE - eyeOffset, y + CELL_SIZE - 6, eyeSize, 0, Math.PI * 2);
                ctx.fill();
            }
        }
    });
}

function drawFood() {
    const x = gameState.food.x * CELL_SIZE;
    const y = gameState.food.y * CELL_SIZE;
    const centerX = x + CELL_SIZE / 2;
    const centerY = y + CELL_SIZE / 2;
    const radius = CELL_SIZE / 2 - 2;
    
    // Glow effect
    const gradient = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, radius * 2);
    gradient.addColorStop(0, 'rgba(236, 72, 153, 0.3)');
    gradient.addColorStop(1, 'transparent');
    ctx.fillStyle = gradient;
    ctx.fillRect(x - radius, y - radius, CELL_SIZE + radius * 2, CELL_SIZE + radius * 2);
    
    // Food circle
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
    ctx.fillStyle = '#ec4899';
    ctx.fill();
    
    // Shine
    ctx.beginPath();
    ctx.arc(centerX - 2, centerY - 2, radius / 3, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
    ctx.fill();
}

function drawRoundedRect(x, y, width, height, radius) {
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + width - radius, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
    ctx.lineTo(x + width, y + height - radius);
    ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
    ctx.lineTo(x + radius, y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
    ctx.fill();
}

// ============================================
// History
// ============================================
function renderHistory() {
    const history = userData.history;
    
    // Update stats
    elements.totalGames.textContent = history.length;
    elements.bestScore.textContent = userData.highScore;
    
    if (history.length > 0) {
        const avgScore = Math.round(history.reduce((sum, h) => sum + h.score, 0) / history.length);
        elements.avgScore.textContent = avgScore;
    } else {
        elements.avgScore.textContent = '0';
    }
    
    // Render entries
    if (history.length === 0) {
        elements.noHistory.classList.remove('hidden');
        elements.historyEntries.innerHTML = '';
        return;
    }
    
    elements.noHistory.classList.add('hidden');
    
    // Sort by score for ranking
    const sorted = [...history].sort((a, b) => b.score - a.score);
    
    elements.historyEntries.innerHTML = history.map((entry, index) => {
        const rank = sorted.findIndex(e => e === entry) + 1;
        const rankClass = rank === 1 ? 'gold' : rank === 2 ? 'silver' : rank === 3 ? 'bronze' : '';
        const date = new Date(entry.date);
        const dateStr = date.toLocaleDateString('en-US', { 
            month: 'short', 
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
        
        return `
            <div class="entry">
                <div class="entry-rank ${rankClass}">${rank}</div>
                <div class="entry-info">
                    <div class="entry-score">${entry.score} pts</div>
                    <div class="entry-date">${dateStr}</div>
                </div>
                <div class="entry-duration">${formatDuration(entry.duration)}</div>
            </div>
        `;
    }).join('');
}

function clearHistory() {
    if (confirm('Are you sure you want to clear all history?')) {
        userData.history = [];
        userData.highScore = 0;
        saveUserData();
        updateUI();
        renderHistory();
    }
}

// ============================================
// Utilities
// ============================================
function formatDuration(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return mins > 0 ? `${mins}m ${secs}s` : `${secs}s`;
}

// ============================================
// Start
// ============================================
init();
