import { useEffect, useRef, useState, useCallback } from 'react';
import { Gamepad2, Trophy, RotateCcw, UserCheck, Eye } from 'lucide-react';
import { getSocket } from '../../lib/socket';
import { soundManager } from '../../lib/soundEffects';
import type { User } from '../../types';

interface ArcadeGameProps {
  roomCode: string;
  currentUser: User;
}

interface PlayerInfo {
  userId: string;
  displayName: string;
  score: number;
}

export function ArcadeGame({ roomCode, currentUser }: ArcadeGameProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const socket = getSocket();

  // Players
  const [player1, setPlayer1] = useState<PlayerInfo | null>(null);
  const [player2, setPlayer2] = useState<PlayerInfo | null>(null);
  const [mySlot, setMySlot] = useState<1 | 2 | null>(null);

  // Scores
  const [score1, setScore1] = useState(0);
  const [score2, setScore2] = useState(0);

  // Game loop state refs for smooth 60fps rendering
  const gameStateRef = useRef({
    paddle1Y: 150,
    paddle2Y: 150,
    paddleHeight: 70,
    paddleWidth: 10,
    ballX: 300,
    ballY: 200,
    ballVx: 4,
    ballVy: 3,
    ballRadius: 7,
    isRunning: true,
  });

  // Handle incoming socket events
  useEffect(() => {
    const handleGameAction = (data: { senderSocketId: string; action: any }) => {
      const { action } = data;
      if (action.type === 'claim-slot') {
        if (action.slot === 1) {
          setPlayer1({ userId: action.user.id, displayName: action.user.displayName, score: 0 });
        } else if (action.slot === 2) {
          setPlayer2({ userId: action.user.id, displayName: action.user.displayName, score: 0 });
        }
      } else if (action.type === 'paddle-move') {
        if (action.slot === 1) {
          gameStateRef.current.paddle1Y = action.y;
        } else if (action.slot === 2) {
          gameStateRef.current.paddle2Y = action.y;
        }
      } else if (action.type === 'score-update') {
        setScore1(action.score1);
        setScore2(action.score2);
        soundManager.playScore();
      } else if (action.type === 'reset') {
        setScore1(0);
        setScore2(0);
        gameStateRef.current.ballX = 300;
        gameStateRef.current.ballY = 200;
      }
    };

    socket.on('game:action', handleGameAction);
    return () => {
      socket.off('game:action', handleGameAction);
    };
  }, [socket]);

  // Join as Player 1 or Player 2
  const claimSlot = (slot: 1 | 2) => {
    setMySlot(slot);
    if (slot === 1) {
      setPlayer1({ userId: currentUser.id, displayName: currentUser.displayName, score: 0 });
    } else {
      setPlayer2({ userId: currentUser.id, displayName: currentUser.displayName, score: 0 });
    }
    socket.emit('game:action', {
      roomCode,
      action: {
        type: 'claim-slot',
        slot,
        user: currentUser,
      },
    });
  };

  // Paddle control via mouse or touch
  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (!mySlot || !canvasRef.current) return;
      const rect = canvasRef.current.getBoundingClientRect();
      const scaleY = canvasRef.current.height / rect.height;
      const mouseY = (e.clientY - rect.top) * scaleY;
      const clampedY = Math.max(
        0,
        Math.min(canvasRef.current.height - gameStateRef.current.paddleHeight, mouseY - gameStateRef.current.paddleHeight / 2)
      );

      if (mySlot === 1) {
        gameStateRef.current.paddle1Y = clampedY;
      } else if (mySlot === 2) {
        gameStateRef.current.paddle2Y = clampedY;
      }

      socket.emit('game:action', {
        roomCode,
        action: {
          type: 'paddle-move',
          slot: mySlot,
          y: clampedY,
        },
      });
    },
    [mySlot, roomCode, socket]
  );

  // Reset match
  const handleReset = () => {
    setScore1(0);
    setScore2(0);
    socket.emit('game:action', {
      roomCode,
      action: { type: 'reset' },
    });
  };

  // Main 60FPS Game Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;

    const render = () => {
      const state = gameStateRef.current;
      const width = canvas.width;
      const height = canvas.height;

      // Update ball physics only if Player 1 (host controller) or self-hosted
      if (mySlot === 1 || !player2) {
        state.ballX += state.ballVx;
        state.ballY += state.ballVy;

        // Top / Bottom wall bounce
        if (state.ballY - state.ballRadius <= 0) {
          state.ballY = state.ballRadius;
          state.ballVy = -state.ballVy;
          soundManager.playArcadeBounce();
        } else if (state.ballY + state.ballRadius >= height) {
          state.ballY = height - state.ballRadius;
          state.ballVy = -state.ballVy;
          soundManager.playArcadeBounce();
        }

        // Left Paddle Collision (Player 1)
        if (
          state.ballX - state.ballRadius <= 25 &&
          state.ballX - state.ballRadius >= 15 &&
          state.ballY >= state.paddle1Y &&
          state.ballY <= state.paddle1Y + state.paddleHeight
        ) {
          state.ballVx = Math.abs(state.ballVx) * 1.05;
          const hitOffset = (state.ballY - (state.paddle1Y + state.paddleHeight / 2)) / (state.paddleHeight / 2);
          state.ballVy = hitOffset * 5;
          soundManager.playArcadeBounce();
        }

        // Right Paddle Collision (Player 2 / AI)
        if (
          state.ballX + state.ballRadius >= width - 25 &&
          state.ballX + state.ballRadius <= width - 15 &&
          state.ballY >= state.paddle2Y &&
          state.ballY <= state.paddle2Y + state.paddleHeight
        ) {
          state.ballVx = -Math.abs(state.ballVx) * 1.05;
          const hitOffset = (state.ballY - (state.paddle2Y + state.paddleHeight / 2)) / (state.paddleHeight / 2);
          state.ballVy = hitOffset * 5;
          soundManager.playArcadeBounce();
        }

        // AI automated right paddle if no Player 2
        if (!player2) {
          const targetY = state.ballY - state.paddleHeight / 2;
          state.paddle2Y += (targetY - state.paddle2Y) * 0.08;
        }

        // Score Check Left
        if (state.ballX < 0) {
          setScore2((s) => {
            const next = s + 1;
            socket.emit('game:action', {
              roomCode,
              action: { type: 'score-update', score1, score2: next },
            });
            return next;
          });
          state.ballX = width / 2;
          state.ballY = height / 2;
          state.ballVx = 4;
          state.ballVy = 3;
          soundManager.playScore();
        }

        // Score Check Right
        if (state.ballX > width) {
          setScore1((s) => {
            const next = s + 1;
            socket.emit('game:action', {
              roomCode,
              action: { type: 'score-update', score1: next, score2 },
            });
            return next;
          });
          state.ballX = width / 2;
          state.ballY = height / 2;
          state.ballVx = -4;
          state.ballVy = 3;
          soundManager.playScore();
        }
      }

      // Draw CRT / Neon Arcade Background
      ctx.fillStyle = '#0f0224';
      ctx.fillRect(0, 0, width, height);

      // Grid Lines
      ctx.strokeStyle = 'rgba(76, 29, 149, 0.2)';
      ctx.lineWidth = 1;
      for (let x = 0; x < width; x += 30) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      for (let y = 0; y < height; y += 30) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }

      // Center Divider line (dashed neon)
      ctx.strokeStyle = 'rgba(250, 236, 58, 0.4)';
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 8]);
      ctx.beginPath();
      ctx.moveTo(width / 2, 0);
      ctx.lineTo(width / 2, height);
      ctx.stroke();
      ctx.setLineDash([]);

      // Center Ring
      ctx.strokeStyle = 'rgba(250, 236, 58, 0.15)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(width / 2, height / 2, 50, 0, Math.PI * 2);
      ctx.stroke();

      // Draw Left Paddle (Player 1 - Electric Yellow)
      ctx.shadowColor = '#e8b84b';
      ctx.shadowBlur = 12;
      ctx.fillStyle = '#e8b84b';
      ctx.beginPath();
      ctx.roundRect(15, state.paddle1Y, state.paddleWidth, state.paddleHeight, 4);
      ctx.fill();

      // Draw Right Paddle (Player 2 - Neon Cyan)
      ctx.shadowColor = '#00f0ff';
      ctx.shadowBlur = 12;
      ctx.fillStyle = '#00f0ff';
      ctx.beginPath();
      ctx.roundRect(width - 25, state.paddle2Y, state.paddleWidth, state.paddleHeight, 4);
      ctx.fill();

      // Draw Ball (Neon Pink Glow)
      ctx.shadowColor = '#ff2a85';
      ctx.shadowBlur = 16;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(state.ballX, state.ballY, state.ballRadius, 0, Math.PI * 2);
      ctx.fill();

      ctx.shadowBlur = 0;

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [mySlot, player2, roomCode, score1, score2, socket]);

  return (
    <div className="flex flex-col h-full bg-[#12042b] text-slate-100 overflow-hidden select-none">
      {/* ── Top Bar: Match Score & Controls ────────────────────────────── */}
      <div className="flex-shrink-0 px-6 py-3.5 bg-[#1f0642] border-b border-white/[0.08] flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="h-8 w-8 rounded-lg bg-[#e8b84b] text-[#0b0b0f] flex items-center justify-center font-bold">
            <Gamepad2 className="h-4 w-4" />
          </div>
          <div>
            <h3 className="font-display font-bold text-sm text-slate-100 uppercase tracking-wider">
              Neon Cyber Pong
            </h3>
            <p className="text-[11px] text-[#9e9ca8]">Kosmi Arcade Arena</p>
          </div>
        </div>

        {/* Scoreboard */}
        <div className="flex items-center gap-6 bg-[#12042b] px-6 py-2 rounded-2xl border border-white/[0.08] font-display">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-[#e8b84b] truncate max-w-[80px]">
              {player1?.displayName || 'P1'}
            </span>
            <span className="text-2xl font-black text-white">{score1}</span>
          </div>

          <span className="text-slate-500 font-bold">:</span>

          <div className="flex items-center gap-2">
            <span className="text-2xl font-black text-white">{score2}</span>
            <span className="text-xs font-bold text-[#00f0ff] truncate max-w-[80px]">
              {player2?.displayName || (mySlot === 1 ? 'BOT' : 'P2')}
            </span>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2">
          <button
            onClick={handleReset}
            className="p-2 rounded-xl bg-[#2a085c] hover:bg-[#380b7a] text-slate-300 hover:text-white transition-colors cursor-pointer"
            title="Reset Match"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* ── Main Canvas Viewport ───────────────────────────────────────── */}
      <div className="flex-1 relative flex items-center justify-center p-4">
        <canvas
          ref={canvasRef}
          width={640}
          height={380}
          onMouseMove={handleMouseMove}
          className="rounded-2xl border-2 border-violet-600/40 shadow-2xl shadow-violet-950/80 cursor-crosshair max-w-full max-h-full"
        />

        {/* Slot Selection Overlay if not joined */}
        {!mySlot && (
          <div className="absolute inset-0 bg-[#12042b]/70 backdrop-blur-sm flex flex-col items-center justify-center gap-4">
            <div className="text-center">
              <Trophy className="h-10 w-10 text-[#e8b84b] mx-auto mb-2 animate-bounce" />
              <h2 className="text-2xl font-black font-display text-white tracking-wide">
                JOIN THE MATCH
              </h2>
              <p className="text-xs text-[#9e9ca8] max-w-xs mt-1">
                Move paddle with your mouse to return the cyber neon ball.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={() => claimSlot(1)}
                className="px-5 py-2.5 rounded-xl font-display font-bold text-xs bg-[#e8b84b] hover:bg-[#f2c96b] text-[#0b0b0f] shadow-lg shadow-[#e8b84b]/25 transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <UserCheck className="h-4 w-4" /> PLAY AS PLAYER 1
              </button>

              <button
                onClick={() => claimSlot(2)}
                className="px-5 py-2.5 rounded-xl font-display font-bold text-xs bg-[#00f0ff] hover:bg-[#66f5ff] text-[#0b0b0f] shadow-lg shadow-[#00f0ff]/25 transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <UserCheck className="h-4 w-4" /> PLAY AS PLAYER 2
              </button>

              <button
                onClick={() => setMySlot(null)}
                className="px-4 py-2.5 rounded-xl font-display font-medium text-xs bg-[#121218] hover:bg-[#2e0066] text-slate-300 transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <Eye className="h-4 w-4" /> SPECTATE
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ── Instructions Footer ────────────────────────────────────────── */}
      <div className="flex-shrink-0 px-6 py-2.5 bg-[#121218] border-t border-white/[0.08] flex items-center justify-between text-xs text-slate-400">
        <span>🎮 Controls: Move mouse up & down on canvas to slide your paddle</span>
        <span className="text-[#e8b84b] font-display">
          {mySlot ? `You are Playing as Player ${mySlot}` : 'Spectating live'}
        </span>
      </div>
    </div>
  );
}
