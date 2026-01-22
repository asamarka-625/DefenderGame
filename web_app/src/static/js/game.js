/* ================== DEVICE ================== */
const isTouchDevice = 'ontouchstart' in window || navigator.maxTouchPoints > 0;

/* ================== ORIENTATION ================== */
function checkOrientation() {
    const warning = document.getElementById('rotateWarning');
    if (window.innerHeight > window.innerWidth) {
        if (warning) warning.style.display = 'flex';
    } else {
        if (warning) warning.style.display = 'none';
        resizeCanvas();
    }
}

/* ================== CONFIG ================== */
const config = {
    baseRadius: 45,
    turretLength: 40,
    bulletSpeed: 15,
    enemySpeed: 0.8,
    coinsPerKill: 3,
    baseMaxHealth: 100,
    sprayAngle: 0.3,
    sprayParticles: 5,
    powerShotCooldown: 10000,
    mapOpacity: 0.6,
    mapScale: 1,
    routes: {},
    routeSpeed: 1.5,
    routeChangeInterval: 3
};

/* ================== GAME STATE ================== */
const gameState = {
    coins: 0,
    score: 0,
    wave: 1,
    health: config.baseMaxHealth,
    isRunning: false,
    gameOver: false,
    damage: 1,
    fireRate: 5,
    accuracy: 1,
    enemies: [],
    bullets: [],
    sprayParticles: [],
    mouseX: 0,
    mouseY: 0,
    isMouseDown: false,
    sprayMode: 'precise',
    powerShotAvailable: true,
    accuracyLevel: 1,
    fireRateLevel: 1,
    damageLevel: 1,
    showRoutes: false,
    playerAvatar: null,
    damageTexts: []
};

/* ================== DOM ================== */
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const coinsElement = document.getElementById('coins');
const scoreElement = document.getElementById('score');
const waveElement = document.getElementById('wave');
const waveDisplay = document.getElementById('waveDisplay');
const healthElement = document.getElementById('health');

const waveButton = document.getElementById('waveButton');
const sprayModeElement = document.getElementById('sprayButton');
const sprayButton = document.getElementById('sprayButton');
const powerButton = document.getElementById('powerButton');
const gameOverScreen = document.getElementById('gameOverScreen');

const accuracyCostElement = document.getElementById('accuracyCost');
const fireRateCostElement = document.getElementById('fireRateCost');
const damageCostElement = document.getElementById('damageCost');

/* ================== FULLSCREEN CANVAS ================== */
const MAP_WIDTH = 1000;
const MAP_HEIGHT = 600;

function initRoutes() {
    // фиксированные маршруты
    config.routes = {
        route1: [
            { x: 300, y: 600 },
            { x: 300, y: 360 },
            { x: 500, y: 300 }
        ],
        route2: [
            { x: 800, y: 0 },
            { x: 700, y: 240 },
            { x: 500, y: 300 }
        ],
        route3: [
            { x: 800, y: 600 },
            { x: 600, y: 180 },
            { x: 500, y: 300 }
        ]
    };
}

function mapX(x) {
    return x * (canvas.width / MAP_WIDTH);
}

function mapY(y) {
    return y * (canvas.height / MAP_HEIGHT);
}

function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    // пересчитываем экранные координаты существующих врагов
    gameState.enemies.forEach(e => {
        e.x = mapX(e.route[e.current].x);
        e.y = mapY(e.route[e.current].y);
    });
}

function toggleRoutes() {
    gameState.showRoutes = !gameState.showRoutes;
}

function drawRoutes() {
    if (!gameState.showRoutes) return;

    ctx.save();
    ctx.strokeStyle = 'yellow';
    ctx.lineWidth = 2;

    for (const key in config.routes) {
        const route = config.routes[key];
        ctx.beginPath();
        ctx.moveTo(mapX(route[0].x), mapY(route[0].y));
        for (let i = 1; i < route.length; i++) {
            ctx.lineTo(mapX(route[i].x), mapY(route[i].y));
        }
        ctx.stroke();
    }

    ctx.restore();
}

/* ================== INPUT ================== */
canvas.addEventListener('touchstart', e => {
    e.preventDefault();
    const t = e.touches[0];
    const r = canvas.getBoundingClientRect();
    const scaleX = canvas.width / canvas.clientWidth;
    const scaleY = canvas.height / canvas.clientHeight;
    gameState.mouseX = (t.clientX - r.left) * scaleX;
    gameState.mouseY = (t.clientY - r.top) * scaleY;
    gameState.isMouseDown = true;
}, { passive: false });

canvas.addEventListener('touchmove', e => {
    e.preventDefault();
    const t = e.touches[0];
    const r = canvas.getBoundingClientRect();
    const scaleX = canvas.width / canvas.clientWidth;
    const scaleY = canvas.height / canvas.clientHeight;
    gameState.mouseX = (t.clientX - r.left) * scaleX;
    gameState.mouseY = (t.clientY - r.top) * scaleY;
}, { passive: false });

canvas.addEventListener('touchend', () => {
    gameState.isMouseDown = false;
});

/* ================== DAMAGE TEXT ================== */
class DamageText {
    constructor(x, y, text) {
        this.x = x;
        this.y = y;
        this.text = text;
        this.alpha = 1;       // прозрачность
        this.dy = -0.5;       // скорость подъема
        this.life = 60;       // кадры жизни (~1 сек)
    }

    update() {
        this.y += this.dy;
        this.life--;
        this.alpha = this.life / 60;
    }

    draw() {
        ctx.save();
        ctx.globalAlpha = this.alpha;
        ctx.fillStyle = 'yellow';
        ctx.font = 'bold 16px Arial';
        ctx.textAlign = 'center';
        ctx.fillText(this.text, this.x, this.y);
        ctx.restore();
    }
}

/* ================== ENEMY ================== */
class Enemy {
    constructor(type, routeName) {
        this.type = type;
        this.route = config.routes[routeName]; // логические координаты
        this.current = 0;

        // экранные координаты
        this.x = mapX(this.route[0].x);
        this.y = mapY(this.route[0].y);

        this.radius = type === 'boss' ? 35 : type === 'armored' ? 20 : 15;
        this.speed = config.enemySpeed * (type === 'boss' ? 0.5 : 1);
        this.health = type === 'boss' ? 30 : type === 'armored' ? 10 : 4;
        this.maxHealth = this.health;

        this.isHit = false;
        this.hitTime = 0;
    }

    update() {
        if (this.current >= this.route.length) return;

        const target = this.route[this.current];
        const targetX = mapX(target.x);
        const targetY = mapY(target.y);

        const dx = targetX - this.x;
        const dy = targetY - this.y;
        const dist = Math.hypot(dx, dy);

        if (dist < 5) {
            this.current++;
            if (this.current >= this.route.length) {
                takeDamage(5);
                gameState.enemies.splice(gameState.enemies.indexOf(this), 1);
                return;
            }
        } else {
            this.x += dx / dist * this.speed;
            this.y += dy / dist * this.speed;
        }

        // ======= Обработка мигания =======
        if (this.isHit) {
            this.hitTime -= 16; // примерно 60 FPS
            if (this.hitTime <= 0) this.isHit = false;
        }
    }

    draw() {
        ctx.save();

        // мигание при попадании
        ctx.fillStyle = this.isHit ? 'red' : (this.type === 'boss' ? 'purple' : this.type === 'armored' ? 'gray' : 'green');

        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fill();

        // HP-бар
        ctx.fillStyle = 'red';
        ctx.fillRect(this.x - this.radius, this.y - this.radius - 8, this.radius*2, 4);
        ctx.fillStyle = 'lime';
        ctx.fillRect(this.x - this.radius, this.y - this.radius - 8, this.radius*2 * (this.health / this.maxHealth), 4);

        ctx.restore();
    }


    hit(dmg) {
        this.health -= dmg;
        this.isHit = true;       // <-- включаем красный
        this.hitTime = 150;      // <-- таймер в миллисекундах
        gameState.damageTexts.push(new DamageText(this.x, this.y - this.radius, dmg));

        if (this.health <= 0) {
            addCoins(5);
            addScore(10);
            gameState.enemies.splice(gameState.enemies.indexOf(this), 1);
        }
    }
}

/* ================== BULLET ================== */
class Bullet {
    constructor(x, y, angle, spray) {
        this.x = x;
        this.y = y;
        this.angle = angle;
        this.speed = config.bulletSpeed * (spray ? 0.5 : 1);
        this.radius = 4;       // размер пули
        this.life = 60;       // время жизни пули в кадрах
    }

    update() {
        this.x += Math.cos(this.angle) * this.speed;
        this.y += Math.sin(this.angle) * this.speed;
        this.life--;
    }

    draw() {
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fillStyle = '#00ff00';
        ctx.fill();
    }
}

/* ================== SHOOTING ================== */
function shootAtMouse() {
    const cx = canvas.width / 2;
    const cy = canvas.height / 2;

    const angle = Math.atan2(gameState.mouseY - cy, gameState.mouseX - cx);

    // Начало пули на конце турели
    const startX = cx + Math.cos(angle) * config.turretLength;
    const startY = cy + Math.sin(angle) * config.turretLength;

    // Основная пуля
    gameState.bullets.push(new Bullet(startX, startY, angle, gameState.sprayMode === 'spray'));

    // Спрей
    if (gameState.sprayMode === 'spray') {
        for (let i = 1; i < config.sprayParticles; i++) {
            const a = angle + (Math.random() - 0.5) * config.sprayAngle;
            gameState.bullets.push(new Bullet(startX, startY, a, true));
        }
    }
}

let lastShotTime = 0;
function updateShooting() {
    if (!gameState.isMouseDown) return;

    const now = Date.now();
    const interval = 1000 / gameState.fireRate;
    if (now - lastShotTime >= interval) {
        lastShotTime = now;
        shootAtMouse();
    }
}

/* ================== UPDATE ================== */
function update() {
    if (!gameState.isRunning) return;

    // ========== Обновление пуль ==========
    gameState.bullets.forEach(b => b.update());
    gameState.bullets = gameState.bullets.filter(b => b.life > 0);

    // ========== Обновление врагов ==========
    gameState.enemies.forEach(e => e.update());

    // ========== Проверка попаданий ==========
    gameState.bullets.forEach(b => {
        gameState.enemies.forEach(e => {
            const dist = Math.hypot(b.x - e.x, b.y - e.y);
            if (dist < e.radius) {
                e.hit(gameState.damage);
                b.life = 0;
            }
        });
    });

    // ========== Обновление текста урона ==========
    gameState.damageTexts.forEach(t => t.update());
    gameState.damageTexts = gameState.damageTexts.filter(t => t.life > 0);

    // ========== Непрерывная стрельба ==========
    updateShooting();
}

/* ================== DRAW ================== */
function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Рисуем маршруты, если включены
    drawRoutes();

    // Рисуем врагов и пули
    gameState.enemies.forEach(e => e.draw());
    gameState.bullets.forEach(b => b.draw());
    gameState.damageTexts.forEach(t => t.draw());
}

/* ================== LOOP ================== */
function loop() {
    update();
    draw();
    requestAnimationFrame(loop);
}

/* ================== UI ================== */
function startWave() {
    gameState.isRunning = true;
    for (let i = 0; i < 5 + gameState.wave; i++) {
        setTimeout(() => {
            const types = ['normal', 'armored', 'boss'];
            const t = types[Math.floor(Math.random() * types.length)];
            const r = Object.keys(config.routes);
            gameState.enemies.push(new Enemy(t, r[Math.floor(Math.random() * r.length)]));
        }, i * 700);
    }
}

function toggleSprayMode() {
    gameState.sprayMode = gameState.sprayMode === 'precise' ? 'spray' : 'precise';
    sprayModeElement.textContent = gameState.sprayMode === 'precise' ? 'Прицельный' : 'Спрей';
}

function addCoins(v) {
    gameState.coins += v;
    coinsElement.textContent = gameState.coins;
}

function addScore(v) {
    gameState.score += v;
    scoreElement.textContent = gameState.score;
}

function takeDamage(v) {
    gameState.health -= v;
    healthElement.textContent = gameState.health;
    if (gameState.health <= 0) gameOver();
}

function gameOver() {
    gameState.gameOver = true;
    gameOverScreen.style.display = 'block';
}

/* ================== INIT ================== */
window.addEventListener('resize', checkOrientation);
window.addEventListener('orientationchange', checkOrientation);

resizeCanvas();
initRoutes();
checkOrientation();
loop();
