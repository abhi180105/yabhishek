import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { computeHalftoneDotRadius } from '../../utils/exhibitionMath';

interface HalftoneWipeProps {
  triggerKey: string;
  targetTheme: 'dark' | 'light';
  direction?: 1 | -1;
  reducedMotion: boolean;
  onMidpoint?: () => void;
}

/**
 * Variable-radius slightly-diagonal halftone dot wipe sweeping seamlessly
 * across alternating dark/light exhibition rooms (matches the reference
 * solid-to-pinpoint dot matrix sweep). Calls onMidpoint when solid cover
 * hits peak so text & room theme invert cleanly behind the dots.
 */
export function HalftoneWipe({
  triggerKey,
  targetTheme,
  direction = 1,
  reducedMotion,
  onMidpoint,
}: HalftoneWipeProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const firstMount = useRef(true);
  const tweenRef = useRef<gsap.core.Tween | null>(null);
  const onMidpointRef = useRef(onMidpoint);
  onMidpointRef.current = onMidpoint;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, []);

  useEffect(() => {
    if (firstMount.current) {
      firstMount.current = false;
      return;
    }
    const canvas = canvasRef.current;
    if (!canvas || reducedMotion) {
      onMidpointRef.current?.();
      return;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      onMidpointRef.current?.();
      return;
    }

    if (tweenRef.current) {
      tweenRef.current.kill();
      tweenRef.current = null;
    }

    const fill = targetTheme === 'light' ? '#F1F1EF' : '#080808';
    const state = { progress: 0.08 };
    let firedMidpoint = false;

    const draw = () => {
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      const p = state.progress;
      if (p <= 0.002 || p >= 0.998) return;

      const cell = Math.max(26, Math.round(Math.min(w, h) / 21));
      const maxRadius = cell * 0.74;
      const cols = Math.ceil(w / cell) + 1;
      const rows = Math.ceil(h / cell) + 1;

      ctx.fillStyle = fill;
      ctx.beginPath();

      for (let r = 0; r < rows; r++) {
        const cy = r * cell + cell * 0.5;
        const ny = cy / Math.max(1, h);
        for (let c = 0; c < cols; c++) {
          const cx = c * cell + cell * 0.5;
          const nx = cx / Math.max(1, w);
          const normRadius = computeHalftoneDotRadius(nx, ny, p, direction);
          if (normRadius <= 0.02) continue;

          const rad = normRadius * maxRadius;
          ctx.moveTo(cx + rad, cy);
          ctx.arc(cx, cy, rad, 0, Math.PI * 2);
        }
      }
      ctx.fill();
    };

    // Draw first visible wave immediately so fast transitions show crisp dots right away
    draw();

    tweenRef.current = gsap.to(state, {
      progress: 1,
      duration: 0.78,
      ease: 'power2.inOut',
      onUpdate: () => {
        if (!firedMidpoint && state.progress >= 0.48) {
          firedMidpoint = true;
          onMidpointRef.current?.();
        }
        draw();
      },
      onComplete: () => {
        if (!firedMidpoint) {
          firedMidpoint = true;
          onMidpointRef.current?.();
        }
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        tweenRef.current = null;
      },
    });

    return () => {
      if (tweenRef.current) {
        tweenRef.current.kill();
        tweenRef.current = null;
      }
    };
  }, [triggerKey, targetTheme, direction, reducedMotion]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="halftone-overlay h-full w-full"
    />
  );
}
