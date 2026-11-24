import React, { useEffect, useImperativeHandle, useRef, forwardRef } from 'react';

export interface ParticleCanvasHandle {
  spawnSnapSparks: (x: number, y: number, color?: string) => void;
  spawnLineHoistBurst: (rectX: number, rectY: number, rectW: number, rectH: number) => void;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  decay: number;
  kind: 'SPARK' | 'STEAM' | 'RING';
  radius?: number;
}

export const ParticleCanvas = forwardRef<ParticleCanvasHandle>((_, ref) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<Spark[]>([]);

  useImperativeHandle(ref, () => ({
    spawnSnapSparks(x: number, y: number, color: string = '#FACC15') {
      // Shockwave lock ring
      particlesRef.current.push({
        x,
        y,
        vx: 0,
        vy: 0,
        size: 2,
        color,
        alpha: 0.9,
        decay: 0.055,
        kind: 'RING',
        radius: 6,
      });

      // 14 crisp metallic welding sparks
      for (let i = 0; i < 14; i++) {
        const angle = (Math.PI * 2 * i) / 14 + (Math.random() - 0.5) * 0.35;
        const speed = 2.2 + Math.random() * 4.5;
        particlesRef.current.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: 1.8 + Math.random() * 2.2,
          color: i % 2 === 0 ? '#FEF08A' : color,
          alpha: 1,
          decay: 0.038 + Math.random() * 0.025,
          kind: 'SPARK',
        });
      }
    },

    spawnLineHoistBurst(rectX: number, rectY: number, rectW: number, rectH: number) {
      // Spawn pneumatic steam clouds + high-energy gold sparks along the cleared line
      const count = 36;
      for (let i = 0; i < count; i++) {
        const px = rectX + Math.random() * rectW;
        const py = rectY + Math.random() * rectH;
        const isSteam = i % 3 === 0;
        particlesRef.current.push({
          x: px,
          y: py,
          vx: (Math.random() - 0.5) * (isSteam ? 2.5 : 7),
          vy: (Math.random() - 0.7) * (isSteam ? 3.2 : 7.5),
          size: isSteam ? 10 + Math.random() * 12 : 2.2 + Math.random() * 2.8,
          color: isSteam ? 'rgba(226, 232, 240, 0.45)' : i % 2 === 0 ? '#34D399' : '#FACC15',
          alpha: 1,
          decay: isSteam ? 0.028 : 0.032,
          kind: isSteam ? 'STEAM' : 'SPARK',
        });
      }
    },
  }));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    const resize = () => {
      if (!canvas) return;
      const dpr = window.devicePixelRatio || 1;
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const loop = () => {
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

      const list = particlesRef.current;
      for (let i = list.length - 1; i >= 0; i--) {
        const p = list[i];
        p.x += p.vx;
        p.y += p.vy;
        p.alpha -= p.decay;

        if (p.alpha <= 0) {
          list.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha);

        if (p.kind === 'RING') {
          p.radius = (p.radius || 6) + 2.6;
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
          ctx.stroke();
        } else if (p.kind === 'STEAM') {
          p.size += 0.35;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        } else {
          p.vy += 0.14; // gravity on welding sparks
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.rect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
          ctx.fill();
        }

        ctx.restore();
      }

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 pointer-events-none z-40"
      aria-hidden="true"
    />
  );
});
