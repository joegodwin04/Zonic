import { useRef, useState, useEffect, useCallback } from 'react';
import { Palette, Trash2, Download, Eraser, Brush } from 'lucide-react';
import { getSocket } from '../../lib/socket';

interface WhiteboardProps {
  roomCode: string;
}

const COLORS = [
  { name: 'Yellow', value: '#e8b84b' },
  { name: 'Cyan', value: '#00f0ff' },
  { name: 'Magenta', value: '#ff2a85' },
  { name: 'Green', value: '#2ecc71' },
  { name: 'White', value: '#ffffff' },
  { name: 'Purple', value: '#a855f7' },
];

const SIZES = [2, 5, 10, 20];

export function Whiteboard({ roomCode }: WhiteboardProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [currentColor, setCurrentColor] = useState('#e8b84b');
  const [brushSize, setBrushSize] = useState(5);
  const [isEraser, setIsEraser] = useState(false);
  const isDrawingRef = useRef(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);

  const socket = getSocket();

  const drawSegment = useCallback(
    (x0: number, y0: number, x1: number, y1: number, color: string, size: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.strokeStyle = color;
      ctx.lineWidth = size;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke();
    },
    []
  );

  useEffect(() => {
    const handleStroke = (stroke: { x0: number; y0: number; x1: number; y1: number; color: string; size: number }) => {
      drawSegment(stroke.x0, stroke.y0, stroke.x1, stroke.y1, stroke.color, stroke.size);
    };

    const handleClear = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.fillStyle = '#0b0b0f';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    };

    socket.on('draw:stroke', handleStroke);
    socket.on('draw:clear', handleClear);

    return () => {
      socket.off('draw:stroke', handleStroke);
      socket.off('draw:clear', handleClear);
    };
  }, [socket, drawSegment]);

  // Initialize canvas background
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#0b0b0f';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }, []);

  const getCanvasCoords = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    isDrawingRef.current = true;
    const coords = getCanvasCoords(e);
    lastPointRef.current = coords;
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || !lastPointRef.current) return;
    const coords = getCanvasCoords(e);
    const color = isEraser ? '#0b0b0f' : currentColor;
    const size = isEraser ? brushSize * 2 : brushSize;

    drawSegment(lastPointRef.current.x, lastPointRef.current.y, coords.x, coords.y, color, size);

    socket.emit('draw:stroke', {
      roomCode,
      stroke: {
        x0: lastPointRef.current.x,
        y0: lastPointRef.current.y,
        x1: coords.x,
        y1: coords.y,
        color,
        size,
      },
    });

    lastPointRef.current = coords;
  };

  const handleMouseUp = () => {
    isDrawingRef.current = false;
    lastPointRef.current = null;
  };

  const handleClear = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#0b0b0f';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    socket.emit('draw:clear', { roomCode });
  };

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const a = document.createElement('a');
    a.download = `zonic-drawing-${roomCode}.png`;
    a.href = canvas.toDataURL();
    a.click();
  };

  return (
    <div className="flex flex-col h-full bg-[#100326] text-slate-100 overflow-hidden select-none">
      {/* ── Whiteboard Controls ────────────────────────────────────────── */}
      <div className="flex-shrink-0 px-4 py-3 bg-[#181821] border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-4">
        {/* Colors */}
        <div className="flex items-center gap-2">
          <Palette className="h-4 w-4 text-[#9e9ca8] mr-1" />
          <div className="flex items-center gap-1.5">
            {COLORS.map((c) => (
              <button
                key={c.name}
                onClick={() => {
                  setCurrentColor(c.value);
                  setIsEraser(false);
                }}
                style={{ backgroundColor: c.value }}
                title={c.name}
                className={`h-6 w-6 rounded-full transition-transform ${
                  currentColor === c.value && !isEraser
                    ? 'ring-2 ring-white scale-110 shadow-lg'
                    : 'opacity-80 hover:opacity-100 hover:scale-105'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Brush vs Eraser & Sizes */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 bg-[#12042b] p-1 rounded-xl border border-white/[0.08]">
            <button
              onClick={() => setIsEraser(false)}
              className={`p-1.5 rounded-lg text-xs font-medium flex items-center gap-1 transition-colors cursor-pointer ${
                !isEraser ? 'bg-[#e8b84b] text-[#0b0b0f] font-bold' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Brush className="h-3.5 w-3.5" /> Pen
            </button>
            <button
              onClick={() => setIsEraser(true)}
              className={`p-1.5 rounded-lg text-xs font-medium flex items-center gap-1 transition-colors cursor-pointer ${
                isEraser ? 'bg-[#e8b84b] text-[#0b0b0f] font-bold' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Eraser className="h-3.5 w-3.5" /> Eraser
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            {SIZES.map((s) => (
              <button
                key={s}
                onClick={() => setBrushSize(s)}
                className={`h-7 w-7 rounded-lg text-xs font-mono font-bold flex items-center justify-center border transition-all cursor-pointer ${
                  brushSize === s
                    ? 'bg-violet-700 border-[#e8b84b] text-white'
                    : 'bg-[#1a063b] border-white/[0.08] text-slate-400 hover:text-white'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        {/* Clear & Save */}
        <div className="flex items-center gap-2">
          <button
            onClick={handleClear}
            className="px-3 py-1.5 rounded-xl bg-rose-600/20 hover:bg-rose-600/30 border border-rose-500/30 text-rose-300 text-xs font-medium flex items-center gap-1 transition-colors cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" /> Clear
          </button>
          <button
            onClick={handleDownload}
            className="px-3 py-1.5 rounded-xl bg-[#2a085c] hover:bg-[#390c7a] border border-white/[0.08] text-slate-200 text-xs font-medium flex items-center gap-1 transition-colors cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" /> Export
          </button>
        </div>
      </div>

      {/* ── Main Canvas ────────────────────────────────────────────────── */}
      <div className="flex-1 flex items-center justify-center p-3 relative overflow-hidden">
        <canvas
          ref={canvasRef}
          width={800}
          height={500}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          className="rounded-2xl border border-white/[0.08] shadow-2xl shadow-violet-950/80 cursor-crosshair max-w-full max-h-full"
        />
      </div>
    </div>
  );
}
