import { useEffect, useRef, useState } from 'react';
import { getLocalStorage, setLocalStorage } from '@/lib/utils';

interface Player {
  x: number;
  y: number;
  width: number;
  height: number;
  velocity: number;
  rotation: number;
}

interface Pipe {
  x: number;
  topHeight: number;
  gap: number;
  passed: boolean;
  width: number;
}

interface Enemy {
  id: number;
  x: number;
  y: number;
  width: number;
  height: number;
  imageIndex: number;
  mode: 'follow' | 'pass';
  spawnTime: number;
  active: boolean;
}

interface LeaderboardEntry {
  score: number;
  date: string;
}

export default function FlappyBird() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [gameState, setGameState] = useState<'menu' | 'playing' | 'gameover'>('menu');
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [showLeaderboard, setShowLeaderboard] = useState(false);

  const gameRef = useRef({
    player: {
      x: 150,
      y: 300,
      width: 50,
      height: 50,
      velocity: 0,
      rotation: 0,
    } as Player,
    pipes: [] as Pipe[],
    enemies: [] as Enemy[],
    score: 0,
    frameCount: 0,
    difficulty: 1,
    pipeSpeed: 3,
    gap: 200,
    nextEnemySpawn: 180,
    enemyIdCounter: 0,
    backgroundScroll: 0,
    cloudsScroll: 0,
    groundScroll: 0,
  });

  const imagesRef = useRef({
    player: null as HTMLImageElement | null,
    enemies: [] as HTMLImageElement[],
    background: null as HTMLImageElement | null,
    loaded: false,
  });

  const audioRef = useRef({
    background: null as HTMLAudioElement | null,
    gameover: null as HTMLAudioElement | null,
    enemy: null as HTMLAudioElement | null,
  });

  useEffect(() => {
    const playerImg = new Image();
    playerImg.src = '/images/player.png';
    
    const backgroundImg = new Image();
    backgroundImg.src = '/images/background.jpg';
    
    const enemyImages = [1, 2, 3, 4, 5].map(i => {
      const img = new Image();
      img.src = `/images/enemy${i}.png`;
      return img;
    });

    Promise.all([
      new Promise(resolve => playerImg.onload = resolve),
      new Promise(resolve => backgroundImg.onload = resolve),
      ...enemyImages.map(img => new Promise(resolve => img.onload = resolve))
    ]).then(() => {
      imagesRef.current.player = playerImg;
      imagesRef.current.background = backgroundImg;
      imagesRef.current.enemies = enemyImages;
      imagesRef.current.loaded = true;
    });

    const bgMusic = new Audio('/audio/background.mp3');
    bgMusic.loop = true;
    bgMusic.volume = 0.3;
    audioRef.current.background = bgMusic;

    const gameoverSound = new Audio('/audio/gameover.mp3');
    gameoverSound.volume = 0.5;
    audioRef.current.gameover = gameoverSound;

    const enemySound = new Audio('/audio/enemy.mp3');
    enemySound.loop = true;
    enemySound.volume = 0.4;
    audioRef.current.enemy = enemySound;

    const savedHighScore = getLocalStorage('flappyBirdHighScore') || 0;
    setHighScore(savedHighScore);

    const savedLeaderboard = getLocalStorage('flappyBirdLeaderboard') || [];
    setLeaderboard(savedLeaderboard);

    return () => {
      if (audioRef.current.background) {
        audioRef.current.background.pause();
        audioRef.current.background.currentTime = 0;
      }
      if (audioRef.current.enemy) {
        audioRef.current.enemy.pause();
        audioRef.current.enemy.currentTime = 0;
      }
    };
  }, []);

  const resetGame = () => {
    gameRef.current = {
      player: {
        x: 150,
        y: 300,
        width: 50,
        height: 50,
        velocity: 0,
        rotation: 0,
      },
      pipes: [],
      enemies: [],
      score: 0,
      frameCount: 0,
      difficulty: 1,
      pipeSpeed: 3,
      gap: 200,
      nextEnemySpawn: 180,
      enemyIdCounter: 0,
      backgroundScroll: 0,
      cloudsScroll: 0,
      groundScroll: 0,
    };
    setScore(0);
  };

  const startGame = () => {
    resetGame();
    setGameState('playing');
    
    if (audioRef.current.background) {
      audioRef.current.background.currentTime = 0;
      audioRef.current.background.play().catch(e => console.log('Background music play error:', e));
    }
  };

  const endGame = () => {
    setGameState('gameover');
    
    if (audioRef.current.background) {
      audioRef.current.background.pause();
    }
    
    if (audioRef.current.enemy) {
      audioRef.current.enemy.pause();
      audioRef.current.enemy.currentTime = 0;
    }

    if (audioRef.current.gameover) {
      audioRef.current.gameover.currentTime = 0;
      audioRef.current.gameover.play().catch(e => console.log('Gameover sound error:', e));
    }

    const finalScore = gameRef.current.score;
    
    if (finalScore > highScore) {
      setHighScore(finalScore);
      setLocalStorage('flappyBirdHighScore', finalScore);
    }

    const newEntry: LeaderboardEntry = {
      score: finalScore,
      date: new Date().toLocaleDateString(),
    };
    
    const updatedLeaderboard = [...leaderboard, newEntry]
      .sort((a, b) => b.score - a.score)
      .slice(0, 10);
    
    setLeaderboard(updatedLeaderboard);
    setLocalStorage('flappyBirdLeaderboard', updatedLeaderboard);
  };

  const jump = () => {
    if (gameState === 'playing') {
      gameRef.current.player.velocity = -8;
    }
  };

  const spawnPipe = () => {
    const minHeight = 50;
    const maxHeight = 400;
    const topHeight = Math.random() * (maxHeight - minHeight) + minHeight;

    gameRef.current.pipes.push({
      x: 800,
      topHeight,
      gap: gameRef.current.gap,
      passed: false,
      width: 60,
    });
  };

  const spawnEnemy = () => {
    const game = gameRef.current;
    const mode = Math.random() > 0.5 ? 'follow' : 'pass';
    
    const enemy: Enemy = {
      id: game.enemyIdCounter++,
      x: 800,
      y: Math.random() * 500 + 50,
      width: 60,
      height: 60,
      imageIndex: Math.floor(Math.random() * 5),
      mode,
      spawnTime: game.frameCount,
      active: true,
    };

    game.enemies.push(enemy);
    
    if (audioRef.current.enemy && game.enemies.filter(e => e.active).length === 1) {
      audioRef.current.enemy.currentTime = 0;
      audioRef.current.enemy.play().catch(e => console.log('Enemy sound error:', e));
    }
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationId: number;

    const gameLoop = () => {
      if (gameState !== 'playing') {
        return;
      }

      if (!imagesRef.current.loaded) {
        animationId = requestAnimationFrame(gameLoop);
        return;
      }

      const game = gameRef.current;
      game.frameCount++;

      game.player.velocity += 0.5;
      game.player.y += game.player.velocity;
      game.player.rotation = Math.min(Math.max(game.player.velocity * 3, -30), 90);

      if (game.player.y < 0) game.player.y = 0;
      if (game.player.y > canvas.height - game.player.height) {
        endGame();
        return;
      }

      if (game.frameCount % 90 === 0) {
        spawnPipe();
      }

      game.difficulty = 1 + Math.floor(game.score / 5) * 0.2;
      game.pipeSpeed = 3 + (game.difficulty - 1) * 1.5;
      game.gap = Math.max(120, 200 - (game.difficulty - 1) * 15);

      game.backgroundScroll -= 0.5;
      while (game.backgroundScroll <= -canvas.width) {
        game.backgroundScroll += canvas.width;
      }
      
      game.cloudsScroll -= 1;
      while (game.cloudsScroll <= -canvas.width) {
        game.cloudsScroll += canvas.width;
      }
      
      game.groundScroll -= game.pipeSpeed;
      while (game.groundScroll <= -50) {
        game.groundScroll += 50;
      }

      game.pipes.forEach((pipe, index) => {
        pipe.x -= game.pipeSpeed;

        if (!pipe.passed && pipe.x + pipe.width < game.player.x) {
          pipe.passed = true;
          game.score++;
          setScore(game.score);
        }

        const playerLeft = game.player.x;
        const playerRight = game.player.x + game.player.width;
        const playerTop = game.player.y;
        const playerBottom = game.player.y + game.player.height;

        const pipeLeft = pipe.x;
        const pipeRight = pipe.x + pipe.width;

        if (playerRight > pipeLeft && playerLeft < pipeRight) {
          if (playerTop < pipe.topHeight || playerBottom > pipe.topHeight + pipe.gap) {
            endGame();
            return;
          }
        }

        if (pipe.x < -pipe.width) {
          game.pipes.splice(index, 1);
        }
      });

      if (game.frameCount >= game.nextEnemySpawn) {
        spawnEnemy();
        game.nextEnemySpawn = game.frameCount + 300;
      }

      game.enemies.forEach((enemy) => {
        if (!enemy.active) return;

        const lifetime = game.frameCount - enemy.spawnTime;

        if (lifetime > 300) {
          enemy.active = false;
          return;
        }

        if (enemy.mode === 'follow') {
          const dx = game.player.x - enemy.x;
          const dy = game.player.y - enemy.y;
          const distance = Math.sqrt(dx * dx + dy * dy);
          
          if (distance > 5) {
            const speed = 2;
            enemy.x += (dx / distance) * speed;
            enemy.y += (dy / distance) * speed;
          }
        } else {
          enemy.x -= 6;
          if (enemy.x < -enemy.width) {
            enemy.active = false;
            return;
          }
        }

        const playerLeft = game.player.x;
        const playerRight = game.player.x + game.player.width;
        const playerTop = game.player.y;
        const playerBottom = game.player.y + game.player.height;

        const enemyLeft = enemy.x;
        const enemyRight = enemy.x + enemy.width;
        const enemyTop = enemy.y;
        const enemyBottom = enemy.y + enemy.height;

        if (
          playerRight > enemyLeft &&
          playerLeft < enemyRight &&
          playerBottom > enemyTop &&
          playerTop < enemyBottom
        ) {
          endGame();
          return;
        }
      });

      game.enemies = game.enemies.filter(e => e.active);
      
      if (game.enemies.length === 0 && audioRef.current.enemy) {
        audioRef.current.enemy.pause();
        audioRef.current.enemy.currentTime = 0;
      }

      if (imagesRef.current.background) {
        ctx.drawImage(imagesRef.current.background, game.backgroundScroll, 0, canvas.width, canvas.height);
        ctx.drawImage(imagesRef.current.background, game.backgroundScroll + canvas.width, 0, canvas.width, canvas.height);
      } else {
        ctx.fillStyle = '#87CEEB';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }

      ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
      for (let i = 0; i < 3; i++) {
        const cloudX = (game.cloudsScroll + i * 400) % (canvas.width + 400);
        const cloudY = 50 + i * 60;
        ctx.beginPath();
        ctx.arc(cloudX, cloudY, 30, 0, Math.PI * 2);
        ctx.arc(cloudX + 25, cloudY - 10, 35, 0, Math.PI * 2);
        ctx.arc(cloudX + 50, cloudY, 30, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = '#228B22';
      game.pipes.forEach(pipe => {
        ctx.fillRect(pipe.x, 0, pipe.width, pipe.topHeight);
        ctx.fillRect(pipe.x, pipe.topHeight + pipe.gap, pipe.width, canvas.height);
        
        ctx.strokeStyle = '#1a6b1a';
        ctx.lineWidth = 3;
        ctx.strokeRect(pipe.x, 0, pipe.width, pipe.topHeight);
        ctx.strokeRect(pipe.x, pipe.topHeight + pipe.gap, pipe.width, canvas.height);
      });

      game.enemies.forEach(enemy => {
        if (!enemy.active) return;
        const enemyImg = imagesRef.current.enemies[enemy.imageIndex];
        if (enemyImg) {
          ctx.save();
          ctx.translate(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2);
          ctx.drawImage(enemyImg, -enemy.width / 2, -enemy.height / 2, enemy.width, enemy.height);
          ctx.restore();
        }
      });

      if (imagesRef.current.player) {
        ctx.save();
        ctx.translate(game.player.x + game.player.width / 2, game.player.y + game.player.height / 2);
        ctx.rotate((game.player.rotation * Math.PI) / 180);
        ctx.drawImage(
          imagesRef.current.player,
          -game.player.width / 2,
          -game.player.height / 2,
          game.player.width,
          game.player.height
        );
        ctx.restore();
      }

      ctx.fillStyle = '#8B4513';
      for (let i = 0; i < Math.ceil(canvas.width / 50) + 1; i++) {
        const groundX = game.groundScroll + i * 50;
        ctx.fillRect(groundX, canvas.height - 30, 50, 30);
        ctx.fillStyle = '#654321';
        ctx.fillRect(groundX + 1, canvas.height - 29, 48, 2);
        ctx.fillStyle = '#8B4513';
      }

      ctx.fillStyle = 'white';
      ctx.strokeStyle = 'black';
      ctx.lineWidth = 3;
      ctx.font = 'bold 48px Arial';
      ctx.textAlign = 'center';
      ctx.strokeText(game.score.toString(), canvas.width / 2, 60);
      ctx.fillText(game.score.toString(), canvas.width / 2, 60);

      animationId = requestAnimationFrame(gameLoop);
    };

    if (gameState === 'playing') {
      gameLoop();
    }

    return () => {
      if (animationId) {
        cancelAnimationFrame(animationId);
      }
    };
  }, [gameState]);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (target.tagName === 'BUTTON') return;
      
      if (gameState === 'menu') {
        startGame();
      } else if (gameState === 'playing') {
        jump();
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'ArrowUp') {
        e.preventDefault();
        if (gameState === 'menu') {
          startGame();
        } else if (gameState === 'playing') {
          jump();
        }
      }
    };

    window.addEventListener('click', handleClick);
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('click', handleClick);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [gameState]);

  return (
    <div style={{ 
      width: '100vw', 
      height: '100vh', 
      display: 'flex', 
      alignItems: 'center', 
      justifyContent: 'center',
      background: 'linear-gradient(to bottom, #1a1a2e, #16213e)',
      position: 'relative',
    }}>
      <canvas
        ref={canvasRef}
        width={1000}
        height={600}
        style={{
          border: '4px solid #fff',
          borderRadius: '10px',
          boxShadow: '0 0 30px rgba(0,0,0,0.5)',
        }}
      />

      {gameState === 'menu' && (
        <div style={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          textAlign: 'center',
          color: 'white',
          background: 'rgba(0,0,0,0.8)',
          padding: '40px',
          borderRadius: '20px',
          border: '3px solid #ffd700',
        }}>
          <h1 style={{ fontSize: '48px', marginBottom: '20px', color: '#ffd700' }}>Flying Chintu</h1>
          <p style={{ fontSize: '24px', marginBottom: '30px' }}>Click or Press Space to Start</p>
          <p style={{ fontSize: '18px', color: '#aaa' }}>High Score: {highScore}</p>
          <button
            onClick={() => setShowLeaderboard(!showLeaderboard)}
            style={{
              marginTop: '20px',
              padding: '10px 20px',
              fontSize: '18px',
              background: '#4CAF50',
              color: 'white',
              border: 'none',
              borderRadius: '5px',
              cursor: 'pointer',
            }}
          >
            {showLeaderboard ? 'Hide' : 'Show'} Leaderboard
          </button>
          
          {showLeaderboard && (
            <div style={{
              marginTop: '20px',
              background: 'rgba(255,255,255,0.1)',
              padding: '20px',
              borderRadius: '10px',
            }}>
              <h2 style={{ fontSize: '24px', marginBottom: '10px' }}>Top Scores</h2>
              {leaderboard.length > 0 ? (
                leaderboard.map((entry, index) => (
                  <div key={index} style={{ fontSize: '18px', margin: '5px 0' }}>
                    {index + 1}. Score: {entry.score} - {entry.date}
                  </div>
                ))
              ) : (
                <p style={{ fontSize: '16px', color: '#aaa' }}>No scores yet</p>
              )}
            </div>
          )}
        </div>
      )}

      {gameState === 'gameover' && (
        <div style={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          textAlign: 'center',
          color: 'white',
          background: 'rgba(0,0,0,0.8)',
          padding: '40px',
          borderRadius: '20px',
          border: '3px solid #ff4444',
        }}>
          <h1 style={{ fontSize: '48px', marginBottom: '20px', color: '#ff4444' }}>Game Over!</h1>
          <p style={{ fontSize: '32px', marginBottom: '10px' }}>Score: {score}</p>
          <p style={{ fontSize: '24px', marginBottom: '30px', color: '#ffd700' }}>High Score: {highScore}</p>
          <button
            onClick={() => {
              setGameState('menu');
              setShowLeaderboard(false);
            }}
            style={{
              padding: '15px 30px',
              fontSize: '24px',
              background: '#4CAF50',
              color: 'white',
              border: 'none',
              borderRadius: '10px',
              cursor: 'pointer',
            }}
          >
            Back to Menu
          </button>
          <p style={{ fontSize: '16px', marginTop: '30px', color: '#888' }}>Made by Sam Khan</p>
        </div>
      )}
    </div>
  );
}
