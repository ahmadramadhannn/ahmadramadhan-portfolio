import { useEffect, useImperativeHandle, useRef, forwardRef } from 'react';

export type BurstKind = 'project' | 'copy' | 'milestone';

export interface ConfettiCanvasHandle {
  burst: (options: {
    x?: number;
    y?: number;
    kind: BurstKind;
    accent?: 'amber' | 'teal' | 'coral' | 'sage';
  }) => void;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rotation: number;
  vRot: number;
  life: number;
  maxLife: number;
  color: string;
  shape: 'ribbon' | 'circle' | 'star';
  gravity: number;
  drag: number;
}

const ACCENT_PALETTES: Record<'amber' | 'teal' | 'coral' | 'sage', string[]> = {
  amber: ['#f59e0b', '#ffd43b', '#e68a00', '#fff4dc', '#d95f2e'],
  teal: ['#0f8b7c', '#38d9a9', '#ffd43b', '#e8fff9', '#f59e0b'],
  coral: ['#e85d3f', '#ff9b80', '#ffd43b', '#fff4dc', '#0f8b7c'],
  sage: ['#5ca341', '#a8e68c', '#ffd43b', '#fff4dc', '#0f8b7c'],
};

const MILESTONE_PALETTE = [
  '#f59e0b',
  '#ffd43b',
  '#0f8b7c',
  '#38d9a9',
  '#e85d3f',
  '#ff9b80',
  '#5ca341',
  '#fff4dc',
];

function drawStar(ctx: CanvasRenderingContext2D, r: number) {
  const inner = r * 0.42;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const rad = i % 2 === 0 ? r : inner;
    const angle = (i * Math.PI) / 4;
    const px = Math.cos(angle) * rad;
    const py = Math.sin(angle) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

export const ConfettiCanvas = forwardRef<ConfettiCanvasHandle>(
  function ConfettiCanvas(_props, ref) {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const particlesRef = useRef<Particle[]>([]);
    const rafRef = useRef<number>(0);
    const lastTimeRef = useRef<number>(0);
    const viewRef = useRef({ w: 1200, h: 800, dpr: 1 });

    const resize = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = window.innerWidth;
      const h = window.innerHeight;
      viewRef.current = { w, h, dpr };
      canvas.width = Math.max(1, Math.floor(w * dpr));
      canvas.height = Math.max(1, Math.floor(h * dpr));
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    };

    const tick = (now: number) => {
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (!canvas || !ctx) {
        rafRef.current = 0;
        return;
      }

      const dt = Math.min(0.05, lastTimeRef.current ? (now - lastTimeRef.current) / 1000 : 0.016);
      lastTimeRef.current = now;

      const { w, h } = viewRef.current;
      ctx.clearRect(0, 0, w, h);

      const list = particlesRef.current;
      for (let i = list.length - 1; i >= 0; i--) {
        const p = list[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          list.splice(i, 1);
          continue;
        }
        p.vx *= Math.pow(p.drag, dt * 60);
        p.vy = p.vy * Math.pow(p.drag, dt * 60) + p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rotation += p.vRot * dt;

        const progress = p.life / p.maxLife;
        const alpha = progress < 0.65 ? 1 : Math.max(0, 1 - (progress - 0.65) / 0.35);

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.fillStyle = p.color;

        if (p.shape === 'ribbon') {
          const flutter = 0.55 + Math.abs(Math.sin(p.rotation * 1.8)) * 0.45;
          ctx.fillRect(-p.size * 0.6, -p.size * 0.28 * flutter, p.size * 1.2, p.size * 0.56 * flutter);
        } else if (p.shape === 'star') {
          drawStar(ctx, p.size * 0.72);
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.42, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      if (list.length > 0) {
        rafRef.current = window.requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, w, h);
        rafRef.current = 0;
        lastTimeRef.current = 0;
      }
    };

    const spawn = (
      x: number,
      y: number,
      count: number,
      palette: string[],
      spread: number,
      speedMin: number,
      speedMax: number,
      baseAngle = -Math.PI / 2,
      maxLifeMin = 0.7,
      maxLifeMax = 1.2,
      gravity = 520,
      starBias = 0.3
    ) => {
      const shapes: Particle['shape'][] = ['ribbon', 'circle', 'star'];
      const list = particlesRef.current;
      // Soft cap keeps frame budget silky even on rapid clicks
      if (list.length > 260) {
        list.splice(0, list.length - 180);
      }
      for (let i = 0; i < count; i++) {
        const angle = baseAngle + (Math.random() - 0.5) * spread;
        const speed = speedMin + Math.random() * (speedMax - speedMin);
        const r = Math.random();
        const shape = r < starBias ? 'star' : shapes[Math.floor(Math.random() * 2)];
        list.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: 6 + Math.random() * 6.5,
          rotation: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 9,
          life: 0,
          maxLife: maxLifeMin + Math.random() * (maxLifeMax - maxLifeMin),
          color: palette[Math.floor(Math.random() * palette.length)],
          shape,
          gravity,
          drag: 0.96,
        });
      }
    };

    const ensureLoop = () => {
      if (!rafRef.current) {
        lastTimeRef.current = performance.now();
        rafRef.current = window.requestAnimationFrame(tick);
      }
    };

    useImperativeHandle(ref, () => ({
      burst: ({ x, y, kind, accent = 'amber' }) => {
        if (typeof window === 'undefined') return;
        if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
          return;
        }
        const { w, h } = viewRef.current;
        const ox = x ?? w / 2;
        const oy = y ?? h / 2;

        if (kind === 'project') {
          spawn(ox, oy, 22, ACCENT_PALETTES[accent], Math.PI * 2, 110, 290, -Math.PI / 2, 0.65, 1.1, 460, 0.38);
        } else if (kind === 'copy') {
          spawn(ox, oy, 16, ['#ffd43b', '#f59e0b', '#fff4dc', '#38d9a9'], Math.PI * 1.4, 90, 230, -Math.PI / 2, 0.55, 0.9, 360, 0.55);
        } else {
          // Big cheerful milestone confetti cannons from center + both lower sides!
          spawn(ox, oy, 26, MILESTONE_PALETTE, Math.PI * 2, 160, 380, -Math.PI / 2, 0.9, 1.5, 480, 0.4);
          spawn(w * 0.14, h * 0.72, 34, MILESTONE_PALETTE, 0.95, 340, 620, -Math.PI * 0.34, 1.2, 1.95, 520, 0.25);
          spawn(w * 0.86, h * 0.72, 34, MILESTONE_PALETTE, 0.95, 340, 620, -Math.PI * 0.66, 1.2, 1.95, 520, 0.25);
        }

        ensureLoop();
      },
    }));

    useEffect(() => {
      resize();
      window.addEventListener('resize', resize);
      return () => {
        window.removeEventListener('resize', resize);
        if (rafRef.current) {
          window.cancelAnimationFrame(rafRef.current);
          rafRef.current = 0;
        }
      };
    }, []);

    return (
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[60] h-full w-full"
      />
    );
  }
);
