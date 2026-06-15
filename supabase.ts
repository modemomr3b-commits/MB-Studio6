import React, { useEffect, useRef } from 'react';

export default function AmbientBackground() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', handleResize);

    // Track cursor for background spotlight feedback
    let mouseX = width / 2;
    let mouseY = height / 2;
    let currentMouseX = width / 2;
    let currentMouseY = height / 2;

    const handleMouseMove = (e: MouseEvent) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
    };

    window.addEventListener('mousemove', handleMouseMove);

    // Dynamic Dust Particles
    const maxParticles = 45;
    const particles: Array<{
      x: number;
      y: number;
      size: number;
      dx: number;
      dy: number;
      alpha: number;
      angle: number;
      angularSpeed: number;
    }> = [];

    for (let i = 0; i < maxParticles; i++) {
      particles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        size: Math.random() * 1.5 + 0.4,
        dx: (Math.random() - 0.5) * 0.25,
        dy: -Math.random() * 0.35 - 0.1,
        alpha: Math.random() * 0.5 + 0.1,
        angle: Math.random() * Math.PI,
        angularSpeed: (Math.random() - 0.5) * 0.02
      });
    }

    // Moving golden light streaks (beams of golden ambiance)
    const streaks: Array<{
      x: number;
      y: number;
      width: number;
      length: number;
      angle: number;
      speed: number;
      alpha: number;
    }> = [];

    for (let i = 0; i < 3; i++) {
      streaks.push({
        x: Math.random() * width,
        y: -100,
        width: Math.random() * 80 + 40,
        length: Math.random() * 400 + 300,
        angle: (115 * Math.PI) / 180, // diagonal light rays
        speed: Math.random() * 0.2 + 0.08,
        alpha: Math.random() * 0.15 + 0.05
      });
    }

    let animId: number;

    const tick = () => {
      if (!ctx || !canvas) return;

      // Dark, velvety ambient backdrop clear
      ctx.fillStyle = '#050505';
      ctx.fillRect(0, 0, width, height);

      // 1. Subtle, slow mouse-spotlight illumination (Subtle and luxury glow following cursor)
      // Lerp mouse positions to keep movement ultra fluid and silky
      currentMouseX += (mouseX - currentMouseX) * 0.04;
      currentMouseY += (mouseY - currentMouseY) * 0.04;

      const spotGrad = ctx.createRadialGradient(
        currentMouseX,
        currentMouseY,
        50,
        currentMouseX,
        currentMouseY,
        width > 768 ? 450 : 250
      );
      spotGrad.addColorStop(0, 'rgba(197, 160, 89, 0.035)'); // Gold warmth
      spotGrad.addColorStop(0.5, 'rgba(10, 10, 10, 0.01)');
      spotGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = spotGrad;
      ctx.fillRect(0, 0, width, height);

      // 2. Render moving light beams / streaks
      streaks.forEach((str) => {
        str.y += str.speed;
        str.x += str.speed * Math.cos(str.angle);

        if (str.y > height + 200 || str.x < -200) {
          str.y = -200;
          str.x = Math.random() * (width + 200);
        }

        ctx.save();
        ctx.translate(str.x, str.y);
        ctx.rotate(str.angle);

        // Gradient for soft light beam fade
        const beamGrad = ctx.createLinearGradient(0, 0, 0, str.length);
        beamGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
        beamGrad.addColorStop(0.5, `rgba(212, 175, 55, ${str.alpha})`);
        beamGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');

        ctx.fillStyle = beamGrad;
        ctx.fillRect(-str.width / 2, 0, str.width, str.length);
        ctx.restore();
      });

      // 3. Render floating dust particles
      particles.forEach((p) => {
        p.x += p.dx;
        p.y += p.dy;
        p.angle += p.angularSpeed;

        // Reset if offscreen
        if (p.y < -10) {
          p.y = height + 10;
          p.x = Math.random() * width;
        }
        if (p.x < -10 || p.x > width + 10) {
          p.x = Math.random() * width;
        }

        const wave = Math.sin(p.angle) * 0.15;
        ctx.beginPath();
        ctx.arc(p.x + wave * 10, p.y, p.size, 0, Math.PI * 2);
        
        ctx.fillStyle = `rgba(245, 227, 181, ${p.alpha})`;
        ctx.shadowColor = 'rgba(212, 175, 55, 0.45)';
        ctx.shadowBlur = 6;
        ctx.fill();
        ctx.shadowBlur = 0;
      });

      // 4. Subtle overall decorative golden grid lines for deep graphic layout
      ctx.strokeStyle = 'rgba(215, 185, 120, 0.015)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = 100; x < width; x += 300) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
      }
      ctx.stroke();

      animId = requestAnimationFrame(tick);
    };

    tick();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('mousemove', handleMouseMove);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 z-0 pointer-events-none w-full h-full object-cover"
    />
  );
}
