import React, { useEffect, useRef } from 'react';

/**
 * InteractiveAuroraBackground
 * An ultra-modern, mouse-reactive fluid aurora mesh canvas.
 * Moves with dynamic fluid wave mechanics and cursor gravity.
 */
export default function InteractiveAuroraBackground() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    // Mouse coordinates with easing
    const mouse = {
      x: width * 0.5,
      y: height * 0.35,
      targetX: width * 0.5,
      targetY: height * 0.35,
      radius: 350,
      active: false,
    };

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };

    const handleMouseMove = (e) => {
      mouse.targetX = e.clientX;
      mouse.targetY = e.clientY;
      mouse.active = true;
    };

    const handleMouseLeave = () => {
      mouse.targetX = width * 0.5;
      mouse.targetY = height * 0.35;
      mouse.active = false;
    };

    window.addEventListener('resize', handleResize);
    window.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseleave', handleMouseLeave);

    // Aurora Nodes Configuration
    const orbs = [
      { x: width * 0.25, y: height * 0.25, vx: 0.3, vy: 0.2, r: 280, color: 'rgba(99, 102, 241, 0.32)' }, // Arcane Indigo
      { x: width * 0.75, y: height * 0.3, vx: -0.25, vy: 0.3, r: 320, color: 'rgba(139, 92, 246, 0.26)' }, // Purple Glow
      { x: width * 0.5, y: height * 0.65, vx: 0.2, vy: -0.25, r: 360, color: 'rgba(6, 182, 212, 0.22)' },   // Cyan/Teal
      { x: width * 0.8, y: height * 0.75, vx: -0.3, vy: -0.2, r: 250, color: 'rgba(245, 158, 11, 0.18)' },  // Warm Amber
    ];

    let t = 0;

    const render = () => {
      t += 0.008;

      // Smooth mouse interpolation
      mouse.x += (mouse.targetX - mouse.x) * 0.06;
      mouse.y += (mouse.targetY - mouse.y) * 0.06;

      ctx.clearRect(0, 0, width, height);

      // Render Dynamic Aurora Fluid Orbs with interactive cursor gravity
      orbs.forEach((orb, i) => {
        // Natural floating oscillation
        orb.x += Math.sin(t + i * 1.5) * 0.8;
        orb.y += Math.cos(t + i * 1.2) * 0.8;

        // Mouse attraction / deflection
        const dx = mouse.x - orb.x;
        const dy = mouse.y - orb.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist < mouse.radius) {
          const force = (1 - dist / mouse.radius) * 1.8;
          orb.x += (dx / dist) * force * 15;
          orb.y += (dy / dist) * force * 15;
        }

        const gradient = ctx.createRadialGradient(
          orb.x,
          orb.y,
          0,
          orb.x,
          orb.y,
          orb.r + Math.sin(t * 2 + i) * 20
        );
        gradient.addColorStop(0, orb.color);
        gradient.addColorStop(1, 'transparent');

        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(orb.x, orb.y, orb.r + 30, 0, Math.PI * 2);
        ctx.fill();
      });

      // Render dynamic interactive cursor spotlight
      if (mouse.active || mouse.x > 0) {
        const spotGrad = ctx.createRadialGradient(
          mouse.x,
          mouse.y,
          0,
          mouse.x,
          mouse.y,
          320
        );
        spotGrad.addColorStop(0, 'rgba(99, 102, 241, 0.16)');
        spotGrad.addColorStop(0.5, 'rgba(56, 189, 248, 0.06)');
        spotGrad.addColorStop(1, 'transparent');

        ctx.fillStyle = spotGrad;
        ctx.beginPath();
        ctx.arc(mouse.x, mouse.y, 320, 0, Math.PI * 2);
        ctx.fill();
      }

      // Draw subtle isometric grid lines that ripple around the cursor
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.025)';
      ctx.lineWidth = 1;
      const gridSize = 64;

      for (let x = 0; x < width; x += gridSize) {
        ctx.beginPath();
        for (let y = 0; y < height; y += 16) {
          const dx = mouse.x - x;
          const dy = mouse.y - y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          const warp = dist < 220 ? (1 - dist / 220) * 12 : 0;
          const warpedX = x + (dx / (dist || 1)) * -warp;

          if (y === 0) ctx.moveTo(warpedX, y);
          else ctx.lineTo(warpedX, y);
        }
        ctx.stroke();
      }

      for (let y = 0; y < height; y += gridSize) {
        ctx.beginPath();
        for (let x = 0; x < width; x += 16) {
          const dx = mouse.x - x;
          const dy = mouse.y - y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          const warp = dist < 220 ? (1 - dist / 220) * 12 : 0;
          const warpedY = y + (dy / (dist || 1)) * -warp;

          if (x === 0) ctx.moveTo(x, warpedY);
          else ctx.lineTo(x, warpedY);
        }
        ctx.stroke();
      }

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseleave', handleMouseLeave);
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 pointer-events-none z-0 opacity-80 transition-opacity duration-1000"
      style={{ filter: 'blur(30px)' }}
    />
  );
}
