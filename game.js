const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

canvas.width = window.innerWidth;
canvas.height = window.innerHeight * 0.75;

window.addEventListener("resize", () => {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight * 0.75;
});

let keys = {};
let lastTime = 0;
let fps = 0;

document.addEventListener("keydown", e => {
    keys[e.key.toLowerCase()] = true;
    if (e.key.toLowerCase() === "p") game.togglePause();
});

document.addEventListener("keyup", e => {
    keys[e.key.toLowerCase()] = false;
});

canvas.addEventListener("click", e => {
    game.player.shoot(e.clientX, e.clientY);
});

class Entity {
    constructor(x, y, radius) {
        this.x = x;
        this.y = y;
        this.radius = radius;
    }

    draw() {
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fill();
    }

    isColliding(other) {
        const dx = this.x - other.x;
        const dy = this.y - other.y;
        return Math.sqrt(dx * dx + dy * dy) < this.radius + other.radius;
    }
}

class Player extends Entity {
    constructor() {
        super(canvas.width / 2, canvas.height / 2, 20);
        this.speed = 5;
        this.hp = 100;
    }

    update() {
        if (keys["w"] || keys["arrowup"]) this.y -= this.speed;
        if (keys["s"] || keys["arrowdown"]) this.y += this.speed;
        if (keys["a"] || keys["arrowleft"]) this.x -= this.speed;
        if (keys["d"] || keys["arrowright"]) this.x += this.speed;
    }

    shoot(mx, my) {
        const angle = Math.atan2(my - this.y, mx - this.x);
        game.projectiles.push(new Projectile(this.x, this.y, angle));
    }
}

class Enemy extends Entity {
    constructor() {
        const x = Math.random() * canvas.width;
        const y = Math.random() * canvas.height;
        super(x, y, 15);
        this.speed = 2;
    }

    update() {
        const angle = Math.atan2(game.player.y - this.y, game.player.x - this.x);
        this.x += Math.cos(angle) * this.speed;
        this.y += Math.sin(angle) * this.speed;
    }
}

class EnemyBoss extends Enemy {
    constructor() {
        super();
        this.radius = 40;
        this.speed = 1;
    }
}

class Projectile extends Entity {
    constructor(x, y, angle) {
        super(x, y, 5);
        this.speed = 8;
        this.angle = angle;
    }

    update() {
        this.x += Math.cos(this.angle) * this.speed;
        this.y += Math.sin(this.angle) * this.speed;
    }
}

class GameManager {
    constructor() {
        this.player = new Player();
        this.enemies = [];
        this.projectiles = [];
        this.score = 0;
        this.time = 0;
        this.paused = false;
        this.gameOver = false;

        setInterval(() => this.spawnEnemy(), 2000);
        setInterval(() => this.spawnBoss(), 15000);
        setInterval(() => this.time++, 1000);
    }

    spawnEnemy() {
        if (!this.paused) this.enemies.push(new Enemy());
    }

    spawnBoss() {
        if (!this.paused) this.enemies.push(new EnemyBoss());
    }

    togglePause() {
        this.paused = !this.paused;
    }

    update() {
        if (this.paused || this.gameOver) return;

        this.player.update();

        this.enemies.forEach(e => e.update());
        this.projectiles.forEach(p => p.update());

        this.enemies.forEach((enemy, ei) => {
            if (enemy.isColliding(this.player)) {
                this.player.hp -= 10;

                document.body.classList.add("flash");
                setTimeout(() => document.body.classList.remove("flash"), 300);

                if (this.player.hp <= 0) {
                    this.player.hp = 0;
                    this.endGame();
                }
            }

            this.projectiles.forEach((proj, pi) => {
                if (proj.isColliding(enemy)) {
                    this.enemies.splice(ei, 1);
                    this.projectiles.splice(pi, 1);
                    this.score += 10;
                }
            });
        });

        document.getElementById("score").innerText = this.score;
        document.getElementById("hpBar").style.width = this.player.hp + "%";
        document.getElementById("timer").innerText = "Time: " + this.time;

        localStorage.setItem("cyberHighScore",
            Math.max(this.score, localStorage.getItem("cyberHighScore") || 0));
        document.getElementById("highScore").innerText =
            localStorage.getItem("cyberHighScore");
    }

    draw() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        ctx.fillStyle = "cyan";
        this.player.draw();

        ctx.fillStyle = "red";
        this.enemies.forEach(e => e.draw());

        ctx.fillStyle = "yellow";
        this.projectiles.forEach(p => {
            ctx.save();
            ctx.translate(p.x, p.y);
            ctx.rotate(p.angle);
            ctx.beginPath();
            ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        });
        if (this.gameOver) {
            ctx.fillStyle = "white";
            ctx.font = "60px Arial";
            ctx.textAlign = "center";
            ctx.fillText("GAME OVER", canvas.width / 2, canvas.height / 2);

            ctx.font = "25px Arial";
            ctx.fillText("Apasă RESTART", canvas.width / 2, canvas.height / 2 + 50);
        }
    }
    endGame() {
        this.gameOver = true;

        clearInterval(this.enemyInterval);
        clearInterval(this.bossInterval);
        clearInterval(this.timerInterval);

        localStorage.setItem("cyberHighScore",
            Math.max(this.score, localStorage.getItem("cyberHighScore") || 0)
        );
    }
}

const game = new GameManager();

function animate(timestamp) {
    const delta = timestamp - lastTime;
    fps = Math.round(1000 / delta);
    lastTime = timestamp;

    document.getElementById("fps").innerText = fps;

    game.update();
    game.draw();

    requestAnimationFrame(animate);
}

requestAnimationFrame(animate);

document.getElementById("startBtn").onclick = () => game.paused = false;
document.getElementById("restartBtn").onclick = () => location.reload();
document.getElementById("instructionsBtn").onclick =
    () => document.getElementById("instructions").classList.toggle("hidden");

document.getElementById("modeToggle").onclick =
    () => document.body.classList.toggle("neon-mode");