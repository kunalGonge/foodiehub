/**
 * confetti.js — Confetti Celebration Plugin for FoodieHub
 * Zero-dependency physics-based canvas confetti for celebrating orders and achievements.
 */

export function launchConfetti({
  particleCount = 130,
  duration = 3500,
  spread = 100,
  origin = { x: 0.5, y: 0.6 },
  colors = ['#ff6b35', '#ffbc00', '#10b981', '#3b82f6', '#a855f7', '#ec4899', '#f97316', '#ffffff']
} = {}) {
  // Check if reduced motion is preferred
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return;
  }

  const canvas = document.createElement('canvas');
  canvas.id = 'fh-confetti-canvas';
  canvas.style.cssText = `
    position: fixed;
    top: 0;
    left: 0;
    width: 100vw;
    height: 100vh;
    pointer-events: none;
    z-index: 999999;
  `;
  document.body.appendChild(canvas);

  const ctx = canvas.getContext('2d');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  function resize() {
    canvas.width = window.innerWidth * dpr;
    canvas.height = window.innerHeight * dpr;
    ctx.scale(dpr, dpr);
  }
  resize();

  const particles = [];
  const startX = window.innerWidth * (origin.x ?? 0.5);
  const startY = window.innerHeight * (origin.y ?? 0.6);

  for (let i = 0; i < particleCount; i++) {
    const angle = (Math.random() * spread - spread / 2 - 90) * (Math.PI / 180);
    const speed = Math.random() * 14 + 10;
    particles.push({
      x: startX,
      y: startY,
      vx: Math.cos(angle) * speed + (Math.random() - 0.5) * 4,
      vy: Math.sin(angle) * speed,
      color: colors[Math.floor(Math.random() * colors.length)],
      size: Math.random() * 8 + 6,
      tilt: Math.random() * 10 - 10,
      tiltAngle: Math.random() * Math.PI,
      tiltSpeed: Math.random() * 0.1 + 0.05,
      wobble: Math.random() * Math.PI * 2,
      wobbleSpeed: Math.random() * 0.12 + 0.05,
      shape: Math.random() > 0.4 ? 'rect' : Math.random() > 0.5 ? 'circle' : 'ribbon',
      opacity: 1,
      decay: Math.random() * 0.006 + 0.004,
    });
  }

  const startTime = performance.now();
  let animId = null;

  function render(time) {
    const elapsed = time - startTime;
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

    let activeCount = 0;

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      if (p.opacity <= 0 || p.y > window.innerHeight + 50) continue;

      activeCount++;

      // Physics
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.42; // gravity
      p.vx *= 0.985; // air drag
      p.vy *= 0.985;

      p.wobble += p.wobbleSpeed;
      p.tiltAngle += p.tiltSpeed;
      p.tilt = Math.sin(p.tiltAngle) * 12;

      if (elapsed > duration * 0.6) {
        p.opacity -= p.decay * 2.5;
      }

      ctx.save();
      ctx.globalAlpha = Math.max(0, p.opacity);
      ctx.fillStyle = p.color;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.wobble);

      const xWobble = Math.cos(p.wobble) * (p.size / 2);

      if (p.shape === 'rect') {
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.7);
      } else if (p.shape === 'circle') {
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.45, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Ribbon
        ctx.beginPath();
        ctx.moveTo(-xWobble, -p.size);
        ctx.lineTo(xWobble, p.size);
        ctx.lineTo(xWobble + 3, p.size);
        ctx.lineTo(-xWobble + 3, -p.size);
        ctx.closePath();
        ctx.fill();
      }

      ctx.restore();
    }

    if (activeCount > 0 && elapsed < duration + 1000) {
      animId = requestAnimationFrame(render);
    } else {
      cleanup();
    }
  }

  function cleanup() {
    if (animId) cancelAnimationFrame(animId);
    if (canvas.parentNode) {
      canvas.parentNode.removeChild(canvas);
    }
  }

  animId = requestAnimationFrame(render);

  return cleanup;
}

export default launchConfetti;
