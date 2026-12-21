import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

const COLORS = ['#E4574C', '#F2B84B', '#3FA66B', '#4C8DF2', '#F08A5D', '#B8860B', '#FFD166', '#E76F51'];

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  rotation: number;
  vr: number;
  shape: 'rect' | 'circle';
}

const ConfettiBurst: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) {
      return;
    }

    const dpr = window.devicePixelRatio || 1;
    let width = window.innerWidth;
    let height = window.innerHeight;

    const resize = (): void => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const particles: Particle[] = [];

    // 两侧礼花炮
    for (let index = 0; index < 120; index += 1) {
      const fromLeft = index % 2 === 0;
      const originX = fromLeft ? width * 0.12 : width * 0.88;
      const originY = height * 0.72;
      const angle = (fromLeft ? -65 : -115) + (Math.random() - 0.5) * 50;
      const speed = 12 + Math.random() * 16;
      const rad = (angle * Math.PI) / 180;
      particles.push({
        x: originX,
        y: originY,
        vx: Math.cos(rad) * speed,
        vy: Math.sin(rad) * speed,
        size: 5 + Math.random() * 7,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        rotation: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 0.3,
        shape: Math.random() > 0.35 ? 'rect' : 'circle',
      });
    }

    // 顶部飘落的彩纸
    for (let index = 0; index < 70; index += 1) {
      particles.push({
        x: Math.random() * width,
        y: -20 - Math.random() * height * 0.4,
        vx: (Math.random() - 0.5) * 2,
        vy: 2 + Math.random() * 3.5,
        size: 4 + Math.random() * 6,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        rotation: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 0.25,
        shape: Math.random() > 0.4 ? 'rect' : 'circle',
      });
    }

    const start = performance.now();
    const DURATION = 3200;
    const FADE_START = 2300;
    let frame = 0;

    const render = (now: number): void => {
      const elapsed = now - start;
      ctx.clearRect(0, 0, width, height);

      if (elapsed > DURATION) {
        return;
      }

      const alpha = elapsed > FADE_START ? Math.max(0, 1 - (elapsed - FADE_START) / (DURATION - FADE_START)) : 1;
      ctx.globalAlpha = alpha;

      particles.forEach((particle) => {
        particle.vy += 0.32;
        particle.vx *= 0.988;
        particle.vy *= 0.992;
        particle.x += particle.vx;
        particle.y += particle.vy;
        particle.rotation += particle.vr;

        ctx.save();
        ctx.translate(particle.x, particle.y);
        ctx.rotate(particle.rotation);
        ctx.fillStyle = particle.color;

        if (particle.shape === 'circle') {
          ctx.beginPath();
          ctx.arc(0, 0, particle.size / 2, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillRect(-particle.size / 2, -particle.size / 4, particle.size, particle.size / 2);
        }
        ctx.restore();
      });

      frame = window.requestAnimationFrame(render);
    };

    frame = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener('resize', resize);
    };
  }, []);

  if (typeof document === 'undefined') {
    return null;
  }

  return createPortal(
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 z-[200]"
      aria-hidden="true"
    />,
    document.body,
  );
};

export default ConfettiBurst;
