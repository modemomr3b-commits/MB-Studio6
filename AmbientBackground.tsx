import React, { useRef, useEffect, useState } from 'react';

interface InteractiveLogoProps {
  scale?: number;
  interactive?: boolean;
}

export default function InteractiveLogo({ scale = 1, interactive = true }: InteractiveLogoProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const mouseRef = useRef({ x: 0, y: 0, targetX: 0, targetY: 0 });
  const [isHovered, setIsHovered] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let width = canvas.width;
    let height = canvas.height;

    // Handle high DPI screens
    const resize = () => {
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      width = rect.width * 2;
      height = rect.height * 2;
      canvas.width = width;
      canvas.height = height;
    };
    
    resize();
    window.addEventListener('resize', resize);

    // Golden dust particles
    const particleCount = 65;
    const particles: Array<{
      x: number;
      y: number;
      z: number;
      size: number;
      speed: number;
      angle: number;
      alpha: number;
    }> = [];

    for (let i = 0; i < particleCount; i++) {
      particles.push({
        x: (Math.random() - 0.5) * 350,
        y: (Math.random() - 0.5) * 350,
        z: Math.random() * 200 - 100,
        size: Math.random() * 1.8 + 0.5,
        speed: Math.random() * 0.4 + 0.1,
        angle: Math.random() * Math.PI * 2,
        alpha: Math.random() * 0.6 + 0.2
      });
    }

    // 3D Rotation vectors
    let rotX = 0;
    let rotY = 0;
    let currentRotX = 0;
    let currentRotY = 0;
    let pulseAngle = 0;

    const handleMouseMove = (e: MouseEvent) => {
      if (!interactive) return;
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left - rect.width / 2;
      const y = e.clientY - rect.top - rect.height / 2;
      // Map coordinates to target rotations
      mouseRef.current.targetX = (x / rect.width) * 0.4;
      mouseRef.current.targetY = (y / rect.height) * 0.4;
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (!interactive || e.touches.length === 0) return;
      const rect = canvas.getBoundingClientRect();
      const x = e.touches[0].clientX - rect.left - rect.width / 2;
      const y = e.touches[0].clientY - rect.top - rect.height / 2;
      mouseRef.current.targetX = (x / rect.width) * 0.4;
      mouseRef.current.targetY = (y / rect.height) * 0.4;
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('touchmove', handleTouchMove);

    const render = () => {
      if (!ctx || !canvas) return;

      // Clear with ultra deep black transparency to create velvet motion trails
      ctx.fillStyle = 'rgba(10, 10, 10, 0.15)';
      ctx.fillRect(0, 0, width, height);

      // Smooth inertia rotation
      rotX += (mouseRef.current.targetX - rotX) * 0.08;
      rotY += (mouseRef.current.targetY - rotY) * 0.08;

      // Auto-rotation idle loop combined with mouse influence
      pulseAngle += 0.006;
      const idleAngleX = Math.sin(pulseAngle) * 0.12;
      const idleAngleY = Math.cos(pulseAngle * 0.7) * 0.12;

      currentRotX = rotY + idleAngleX; // mapping vertical mouse to rotX
      currentRotY = rotX + idleAngleY; // mapping horizontal mouse to rotY

      // Set origin to center
      ctx.save();
      ctx.translate(width / 2, height / 2);
      ctx.scale(scale * 1.8, scale * 1.8);

      // Draw subtle background radial gold flare
      const bgGrad = ctx.createRadialGradient(0, 0, 10, 0, 0, 180);
      bgGrad.addColorStop(0, 'rgba(197, 160, 89, 0.05)');
      bgGrad.addColorStop(1, 'rgba(10, 10, 10, 0)');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(-200, -200, 400, 400);

      // Project and draw particles
      particles.forEach(p => {
        p.angle += p.speed * 0.02;
        p.y += Math.sin(p.angle) * 0.15;
        p.x += Math.cos(p.angle) * 0.15;

        // Apply 3D rotation to particles
        let px = p.x;
        let py = p.y;
        let pz = p.z;

        // Rotate Y
        const cosY = Math.cos(currentRotY);
        const sinY = Math.sin(currentRotY);
        const x1 = px * cosY - pz * sinY;
        const z1 = px * sinY + pz * cosY;

        // Rotate X
        const cosX = Math.cos(currentRotX);
        const sinX = Math.sin(currentRotX);
        const y2 = py * cosX - z1 * sinX;
        const z2 = py * sinX + z1 * cosX;

        // Perspective project
        const fov = 300;
        const scalePerspective = fov / (fov + z2);
        const finalX = x1 * scalePerspective;
        const finalY = y2 * scalePerspective;

        if (finalX > -250 && finalX < 250 && finalY > -250 && finalY < 250) {
          const depthAlpha = Math.max(0.1, Math.min(1, (z2 + 100) / 200));
          ctx.beginPath();
          ctx.arc(finalX, finalY, p.size * scalePerspective, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(212, 175, 55, ${p.alpha * depthAlpha})`;
          ctx.shadowBlur = 10;
          ctx.shadowColor = '#d4af37';
          ctx.fill();
          ctx.shadowBlur = 0;
        }
      });

      // Render the luxury emblem monogram 3D geometric lines
      // Let's draw double-lined modern abstract letters M and B with golden metallic gradient
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // Design vectors of Crown-Shield and Monogram MB
      // Each vector is specified as {x, y, z}
      interface Point3D { x: number; y: number; z: number }

      const M_Outer: Point3D[] = [
        { x: -55, y: 35, z: 10 },
        { x: -55, y: -35, z: 10 },
        { x: -25, y: 0, z: 25 },
        { x: 5, y: -35, z: 10 },
        { x: 5, y: 35, z: 10 }
      ];

      const B_Outer: Point3D[] = [
        { x: 12, y: 35, z: 10 },
        { x: 12, y: -35, z: 10 },
        { x: 38, y: -35, z: 15 },
        { x: 48, y: -18, z: 20 },
        { x: 38, y: 0, z: 15 },
        { x: 12, y: 0, z: 10 },
        { x: 38, y: 0, z: 15 },
        { x: 52, y: 17, z: 22 },
        { x: 38, y: 35, z: 15 },
        { x: 12, y: 35, z: 10 }
      ];

      const Crown: Point3D[] = [
        { x: -20, y: -48, z: 0 },
        { x: -35, y: -62, z: -5 },
        { x: -10, y: -54, z: 15 },
        { x: 0, y: -70, z: 25 }, // Crest Peak
        { x: 10, y: -54, z: 15 },
        { x: 35, y: -62, z: -5 },
        { x: 20, y: -48, z: 0 }
      ];

      // Inner details for elegant luxury skeleton
      const M_Inner: Point3D[] = [
        { x: -45, y: 35, z: -10 },
        { x: -45, y: -23, z: -10 },
        { x: -25, y: -5, z: 0 },
        { x: -5, y: -23, z: -10 },
        { x: -5, y: 35, z: -10 }
      ];

      const B_Inner_1: Point3D[] = [
        { x: 22, y: -8, z: -5 },
        { x: 34, y: -8, z: 0 },
        { x: 40, y: -18, z: 5 },
        { x: 34, y: -27, z: 0 },
        { x: 22, y: -27, z: -5 },
        { x: 22, y: -8, z: -5 }
      ];

      const B_Inner_2: Point3D[] = [
        { x: 22, y: 27, z: -5 },
        { x: 34, y: 27, z: 0 },
        { x: 44, y: 17, z: 5 },
        { x: 34, y: 8, z: 0 },
        { x: 22, y: 8, z: -5 },
        { x: 22, y: 27, z: -5 }
      ];

      // Project 3D coordinate function
      const project = (p: Point3D) => {
        // Rotate Y
        const cosY = Math.cos(currentRotY);
        const sinY = Math.sin(currentRotY);
        const x1 = p.x * cosY - p.z * sinY;
        const z1 = p.x * sinY + p.z * cosY;

        // Rotate X
        const cosX = Math.cos(currentRotX);
        const sinX = Math.sin(currentRotX);
        const y2 = p.y * cosX - z1 * sinX;
        const z2 = p.y * sinX + z1 * cosX;

        // Perspective multiplication
        const dist = 280;
        const scalFactor = dist / (dist + z2);
        return {
          x: x1 * scalFactor,
          y: y2 * scalFactor,
          zDepth: z2
        };
      };

      // Draw shiny 3D line strip helper
      const draw3DPath = (path: Point3D[], closed = false) => {
        if (path.length === 0) return;
        ctx.beginPath();
        const start = project(path[0]);
        ctx.moveTo(start.x, start.y);

        for (let i = 1; i < path.length; i++) {
          const pt = project(path[i]);
          ctx.lineTo(pt.x, pt.y);
        }

        if (closed) {
          ctx.closePath();
        }

        // Luxurious gold gradient with highlight sweeping
        const sweepX = Math.sin(pulseAngle * 1.5) * 100;
        const grad = ctx.createLinearGradient(-100 + sweepX, -100, 100 + sweepX, 100);
        grad.addColorStop(0, '#534221'); // Deep burnished bronze
        grad.addColorStop(0.35, '#c5a059'); // Soft muted metallic gold
        grad.addColorStop(0.5, '#ffffff'); // Liquid glass glint
        grad.addColorStop(0.65, '#f5e3b5'); // Bright royal yellow
        grad.addColorStop(1, '#816024'); // Venetian gold shadow

        ctx.strokeStyle = grad;
        ctx.shadowColor = 'rgba(212, 175, 55, 0.45)';
        ctx.shadowBlur = isHovered ? 25 : 12;
        ctx.stroke();
        ctx.shadowBlur = 0;
      };

      // Draw all segments
      draw3DPath(M_Outer, false);
      draw3DPath(M_Inner, false);
      draw3DPath(B_Outer, false);
      draw3DPath(B_Inner_1, true);
      draw3DPath(B_Inner_2, true);
      draw3DPath(Crown, false);

      // Draw exquisite structural support links connecting inner and outer layers for that high-tech luxury chronos look
      const supports: [Point3D, Point3D][] = [
        [M_Outer[0], M_Inner[0]],
        [M_Outer[4], M_Inner[4]],
        [M_Outer[2], M_Inner[2]],
        [M_Outer[1], M_Inner[1]],
        [M_Outer[3], M_Inner[3]],
        [Crown[3], { x: 0, y: -48, z: 12 }],
        [{ x: 12, y: -35, z: 10 }, { x: 22, y: -27, z: -5 }],
        [{ x: 12, y: 35, z: 10 }, { x: 22, y: 27, z: -5 }]
      ];

      ctx.lineWidth = 1.2;
      supports.forEach(([p1, p2]) => {
        const pt1 = project(p1);
        const pt2 = project(p2);
        ctx.beginPath();
        ctx.moveTo(pt1.x, pt1.y);
        ctx.lineTo(pt2.x, pt2.y);
        
        ctx.strokeStyle = 'rgba(212, 175, 55, 0.28)';
        ctx.stroke();
      });

      // Draw modern circular surrounding alignment rings
      ctx.lineWidth = 0.8;
      ctx.setLineDash([4, 18]);
      ctx.beginPath();
      ctx.arc(0, 0, 95, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(245, 227, 181, 0.3)';
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.setLineDash([2, 5]);
      ctx.beginPath();
      ctx.arc(0, 0, 105, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(212, 175, 55, 0.15)';
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.restore();

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('touchmove', handleTouchMove);
    };
  }, [scale, interactive, isHovered]);

  return (
    <div 
      className="relative flex items-center justify-center cursor-pointer overflow-visible"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <canvas
        ref={canvasRef}
        className="w-[280px] h-[280px] md:w-[380px] md:h-[380px] rounded-full drop-shadow-[0_0_50px_rgba(212,175,55,0.15)] filter"
        style={{ maxWidth: '100%', maxHeight: '100%' }}
      />
      <div className="absolute inset-0 rounded-full pointer-events-none bg-radial-gradient from-transparent to-black/10 opacity-60" />
    </div>
  );
}
