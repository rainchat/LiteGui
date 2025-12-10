/**
 * Snake Game - Classic Snake Game with Modern Features
 * Features: Score tracking, High score persistence, Difficulty levels, 
 * Responsive controls, Mobile-friendly, Sound effects, Smooth animations
 */

// Game Configuration
const GAME_CONFIG = {
    gridSize: 20,
    canvasSize: 400,
    initialSpeed: 100,
    scores: {
        easy: 5,
        medium: 8,
        hard: 12
    }
};

// Game State
const gameState = {
    snake: [{ x: 10, y: 10 }],
    direction: { x: 1, y: 0 },
    nextDirection: { x: 1, y: 0 },
    food: null,
    score: 0,
    highScore: localStorage.getItem('snakeHighScore') || 0,
    level: 1,
    gameActive: false,
    gamePaused: false,
    difficulty: 'medium',
    startTime: null,
    gameOverTime: null,
    soundEnabled: true
};

// DOM Elements
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const startBtn = document.getElementById('startBtn');
const pauseBtn = document.getElementById('pauseBtn');
const resetBtn = document.getElementById('resetBtn');
const difficultySelect = document.getElementById('difficultySelect');
const currentScoreDisplay = document.getElementById('currentScore');
const highScoreDisplay = document.getElementById('highScore');
const levelDisplay = document.getElementById('level');
const gameStatusDisplay = document.getElementById('gameStatus');

let gameLoopId = null;
let lastFrameTime = 0;

// Initialize High Score Display
function initializeHighScore() {
    highScoreDisplay.textContent = gameState.highScore;
}

// Generate Food at Random Position
function generateFood() {
    let newFood;
    let validPosition = false;

    while (!validPosition) {
        newFood = {
            x: Math.floor(Math.random() * (canvas.width / GAME_CONFIG.gridSize)),
            y: Math.floor(Math.random() * (canvas.height / GAME_CONFIG.gridSize))
        };

        // Check if food overlaps with snake
        validPosition = !gameState.snake.some(segment => 
            segment.x === newFood.x && segment.y === newFood.y
        );
    }

    gameState.food = newFood;
}

// Get Current Game Speed Based on Difficulty and Score
function getGameSpeed() {
    const baseSpeed = GAME_CONFIG.scores[gameState.difficulty];
    const speedIncrease = Math.floor(gameState.score / 100) * 0.5;
    return Math.max(50, GAME_CONFIG.initialSpeed - (baseSpeed * 10) - speedIncrease);
}

// Update Game Level Based on Score
function updateLevel() {
    const newLevel = Math.floor(gameState.score / 100) + 1;
    if (newLevel !== gameState.level) {
        gameState.level = newLevel;
        levelDisplay.textContent = gameState.level;
        displayGameStatus(`Level ${gameState.level}!`, 'success');
    }
}

// Draw Grid (optional, for visual appeal)
function drawGrid() {
    ctx.strokeStyle = 'rgba(0, 212, 255, 0.1)';
    ctx.lineWidth = 1;

    for (let i = 0; i <= canvas.width; i += GAME_CONFIG.gridSize) {
        // Vertical lines
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, canvas.height);
        ctx.stroke();

        // Horizontal lines
        ctx.beginPath();
        ctx.moveTo(0, i);
        ctx.lineTo(canvas.width, i);
        ctx.stroke();
    }
}

// Draw Snake
function drawSnake() {
    gameState.snake.forEach((segment, index) => {
        const x = segment.x * GAME_CONFIG.gridSize;
        const y = segment.y * GAME_CONFIG.gridSize;
        const gridSize = GAME_CONFIG.gridSize;

        // Head
        if (index === 0) {
            // Main head color
            ctx.fillStyle = '#00ff00';
            ctx.shadowColor = 'rgba(0, 255, 0, 0.8)';
            ctx.shadowBlur = 10;
            ctx.fillRect(x + 1, y + 1, gridSize - 2, gridSize - 2);

            // Eyes
            ctx.fillStyle = '#000000';
            const eyeSize = 3;
            const eyeOffset = 5;

            if (gameState.direction.x === 1) { // Moving right
                ctx.fillRect(x + eyeOffset, y + 4, eyeSize, eyeSize);
                ctx.fillRect(x + eyeOffset, y + 12, eyeSize, eyeSize);
            } else if (gameState.direction.x === -1) { // Moving left
                ctx.fillRect(x + gridSize - eyeOffset - eyeSize, y + 4, eyeSize, eyeSize);
                ctx.fillRect(x + gridSize - eyeOffset - eyeSize, y + 12, eyeSize, eyeSize);
            } else if (gameState.direction.y === -1) { // Moving up
                ctx.fillRect(x + 4, y + eyeOffset, eyeSize, eyeSize);
                ctx.fillRect(x + 12, y + eyeOffset, eyeSize, eyeSize);
            } else if (gameState.direction.y === 1) { // Moving down
                ctx.fillRect(x + 4, y + gridSize - eyeOffset - eyeSize, eyeSize, eyeSize);
                ctx.fillRect(x + 12, y + gridSize - eyeOffset - eyeSize, eyeSize, eyeSize);
            }
        } else {
            // Body segments with gradient effect
            const bodyColor = index % 3 === 0 ? '#00e600' : '#00cc00';
            ctx.fillStyle = bodyColor;
            ctx.shadowColor = 'rgba(0, 200, 0, 0.4)';
            ctx.shadowBlur = 5;
            ctx.fillRect(x + 1, y + 1, gridSize - 2, gridSize - 2);
        }
    });

    ctx.shadowColor = 'transparent';
}

// Draw Food
function drawFood() {
    if (!gameState.food) return;

    const x = gameState.food.x * GAME_CONFIG.gridSize;
    const y = gameState.food.y * GAME_CONFIG.gridSize;
    const gridSize = GAME_CONFIG.gridSize;

    // Food with pulsing effect
    ctx.fillStyle = '#ff0055';
    ctx.shadowColor = 'rgba(255, 0, 85, 0.8)';
    ctx.shadowBlur = 15;

    // Draw circle with animation
    const pulse = Math.sin(Date.now() / 200) * 2 + 1;
    ctx.beginPath();
    ctx.arc(x + gridSize / 2, y + gridSize / 2, gridSize / 2 - pulse, 0, Math.PI * 2);
    ctx.fill();

    ctx.shadowColor = 'transparent';
}

// Update Game State
function updateGame() {
    // Update direction
    gameState.direction = gameState.nextDirection;

    // Calculate new head position
    const head = gameState.snake[0];
    const newHead = {
        x: head.x + gameState.direction.x,
        y: head.y + gameState.direction.y
    };

    // Check wall collision
    if (newHead.x < 0 || newHead.x >= canvas.width / GAME_CONFIG.gridSize ||
        newHead.y < 0 || newHead.y >= canvas.height / GAME_CONFIG.gridSize) {
        endGame('Wall collision!');
        return;
    }

    // Check self collision
    if (gameState.snake.some(segment => segment.x === newHead.x && segment.y === newHead.y)) {
        endGame('Self collision!');
        return;
    }

    // Add new head
    gameState.snake.unshift(newHead);

    // Check food collision
    if (gameState.food && newHead.x === gameState.food.x && newHead.y === gameState.food.y) {
        gameState.score += 10;
        currentScoreDisplay.textContent = gameState.score;
        updateLevel();
        generateFood();
        playSound('eat');
    } else {
        // Remove tail if no food eaten
        gameState.snake.pop();
    }
}

// Draw Game
function drawGame() {
    // Clear canvas with gradient
    const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    gradient.addColorStop(0, '#1a1a2e');
    gradient.addColorStop(1, '#0f0f1e');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw grid
    drawGrid();

    // Draw game elements
    drawFood();
    drawSnake();
}

// Game Loop
function gameLoop(currentTime) {
    if (!lastFrameTime) lastFrameTime = currentTime;

    const deltaTime = currentTime - lastFrameTime;
    const gameSpeed = getGameSpeed();

    if (deltaTime >= gameSpeed) {
        if (!gameState.gamePaused) {
            updateGame();
        }
        drawGame();
        lastFrameTime = currentTime;
    }

    if (gameState.gameActive) {
        gameLoopId = requestAnimationFrame(gameLoop);
    }
}

// Start Game
function startGame() {
    if (!gameState.gameActive) {
        gameState.gameActive = true;
        gameState.gamePaused = false;
        gameState.startTime = Date.now();
        gameState.gameOverTime = null;
        lastFrameTime = 0;

        startBtn.textContent = 'Resume';
        pauseBtn.disabled = false;
        pauseBtn.textContent = 'Pause';
        difficultySelect.disabled = true;
        gameStatusDisplay.textContent = '';

        gameLoopId = requestAnimationFrame(gameLoop);
    } else if (gameState.gamePaused) {
        gameState.gamePaused = false;
        pauseBtn.textContent = 'Pause';
        gameStatusDisplay.textContent = '';
        gameLoopId = requestAnimationFrame(gameLoop);
    }
}

// Pause Game
function pauseGame() {
    if (gameState.gameActive && !gameState.gamePaused) {
        gameState.gamePaused = true;
        pauseBtn.textContent = 'Resume';
        displayGameStatus('Paused', 'warning');
    } else if (gameState.gamePaused) {
        gameState.gamePaused = false;
        pauseBtn.textContent = 'Pause';
        gameStatusDisplay.textContent = '';
        gameLoopId = requestAnimationFrame(gameLoop);
    }
}

// Reset Game
function resetGame() {
    gameState.snake = [{ x: 10, y: 10 }];
    gameState.direction = { x: 1, y: 0 };
    gameState.nextDirection = { x: 1, y: 0 };
    gameState.score = 0;
    gameState.level = 1;
    gameState.gameActive = false;
    gameState.gamePaused = false;
    gameState.startTime = null;
    gameState.gameOverTime = null;
    lastFrameTime = 0;

    if (gameLoopId) {
        cancelAnimationFrame(gameLoopId);
    }

    currentScoreDisplay.textContent = '0';
    levelDisplay.textContent = '1';
    startBtn.textContent = 'Start Game';
    pauseBtn.disabled = true;
    pauseBtn.textContent = 'Pause';
    difficultySelect.disabled = false;
    gameStatusDisplay.textContent = '';

    generateFood();
    drawGame();
}

// End Game
function endGame(reason) {
    gameState.gameActive = false;
    gameState.gamePaused = false;
    gameState.gameOverTime = Date.now();

    if (gameLoopId) {
        cancelAnimationFrame(gameLoopId);
    }

    // Update high score
    if (gameState.score > gameState.highScore) {
        gameState.highScore = gameState.score;
        localStorage.setItem('snakeHighScore', gameState.highScore);
        highScoreDisplay.textContent = gameState.highScore;
        displayGameStatus(`Game Over! New High Score: ${gameState.score}! ${reason}`, 'error');
        playSound('gameover');
    } else {
        displayGameStatus(`Game Over! Score: ${gameState.score}. ${reason}`, 'error');
        playSound('gameover');
    }

    startBtn.textContent = 'Start Game';
    pauseBtn.disabled = true;
    pauseBtn.textContent = 'Pause';
    difficultySelect.disabled = false;

    drawGame();
}

// Display Game Status Message
function displayGameStatus(message, type = 'success') {
    gameStatusDisplay.textContent = message;
    gameStatusDisplay.className = 'game-status ' + (type === 'warning' ? 'warning' : type === 'error' ? 'error' : '');
}

// Handle Direction Change with Smooth Control
function changeDirection(newDirection) {
    // Prevent reversing into itself
    if ((newDirection.x === -gameState.direction.x && newDirection.x !== 0) ||
        (newDirection.y === -gameState.direction.y && newDirection.y !== 0)) {
        return;
    }

    gameState.nextDirection = newDirection;
}

// Keyboard Event Listeners
document.addEventListener('keydown', (e) => {
    if (!gameState.gameActive) return;

    switch (e.key.toUpperCase()) {
        case 'ARROWUP':
        case 'W':
            e.preventDefault();
            changeDirection({ x: 0, y: -1 });
            break;
        case 'ARROWDOWN':
        case 'S':
            e.preventDefault();
            changeDirection({ x: 0, y: 1 });
            break;
        case 'ARROWLEFT':
        case 'A':
            e.preventDefault();
            changeDirection({ x: -1, y: 0 });
            break;
        case 'ARROWRIGHT':
        case 'D':
            e.preventDefault();
            changeDirection({ x: 1, y: 0 });
            break;
        case ' ':
            e.preventDefault();
            pauseGame();
            break;
    }
});

// Mobile Touch Controls
let touchStartX = 0;
let touchStartY = 0;

canvas.addEventListener('touchstart', (e) => {
    touchStartX = e.touches[0].clientX;
    touchStartY = e.touches[0].clientY;
});

canvas.addEventListener('touchmove', (e) => {
    if (!gameState.gameActive) return;

    e.preventDefault();

    const touchEndX = e.touches[0].clientX;
    const touchEndY = e.touches[0].clientY;

    const diffX = touchEndX - touchStartX;
    const diffY = touchEndY - touchStartY;

    // Minimum swipe distance
    const minSwipeDistance = 30;

    if (Math.abs(diffX) > Math.abs(diffY)) {
        if (Math.abs(diffX) > minSwipeDistance) {
            if (diffX > 0) {
                changeDirection({ x: 1, y: 0 }); // Right
            } else {
                changeDirection({ x: -1, y: 0 }); // Left
            }
        }
    } else {
        if (Math.abs(diffY) > minSwipeDistance) {
            if (diffY > 0) {
                changeDirection({ x: 0, y: 1 }); // Down
            } else {
                changeDirection({ x: 0, y: -1 }); // Up
            }
        }
    }

    touchStartX = touchEndX;
    touchStartY = touchEndY;
});

// Button Event Listeners
startBtn.addEventListener('click', startGame);
pauseBtn.addEventListener('click', pauseGame);
resetBtn.addEventListener('click', resetGame);

// Difficulty Change Handler
difficultySelect.addEventListener('change', (e) => {
    gameState.difficulty = e.target.value;
    if (!gameState.gameActive) {
        displayGameStatus(`Difficulty: ${gameState.difficulty.toUpperCase()}`, 'success');
    }
});

// Sound Effects (Simple Web Audio API)
function playSound(soundType) {
    if (!gameState.soundEnabled) return;

    try {
        const audioContext = new (window.AudioContext || window.webkitAudioContext)();

        let frequency, duration;

        switch (soundType) {
            case 'eat':
                frequency = 800;
                duration = 0.1;
                break;
            case 'gameover':
                frequency = 200;
                duration = 0.5;
                break;
            default:
                return;
        }

        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();

        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);

        oscillator.frequency.value = frequency;
        oscillator.type = 'sine';

        gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + duration);

        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + duration);
    } catch (e) {
        // Audio context not available or user has denied permissions
        console.log('Sound effects unavailable');
    }
}

// Canvas Resize Handler for Responsiveness
function resizeCanvas() {
    const container = canvas.parentElement;
    const maxSize = Math.min(container.clientWidth - 4, 400);

    canvas.style.width = maxSize + 'px';
    canvas.style.height = maxSize + 'px';
}

// Initialize Game
function initGame() {
    initializeHighScore();
    generateFood();
    drawGame();
    resizeCanvas();

    window.addEventListener('resize', resizeCanvas);

    displayGameStatus('Ready to play! Press Start Game', 'success');
}

// Start the game when page loads
document.addEventListener('DOMContentLoaded', initGame);
