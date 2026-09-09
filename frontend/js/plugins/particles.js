/**
 * particles.js — GPT-6 Ambient Particle Mesh Plugin for FoodieHub
 * Renders a subtle interactive constellation mesh with reactive neon nodes.
 */

export class ParticleMesh {
  constructor(targetEl) {
    this.target = typeof targetEl === 'string' ? document.querySelector(targetEl) : targetEl;
    if (!this.target) return;

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    this.canvas = document.createElement('canvas');
    this.canvas.className = 'ambient-mesh-canvas';
    this.canvas.style.cssText = `
      position: absolute;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      pointer-events: none;
      z-index: 1;
      opacity: 0.7;
    `;

    // Ensure parent is relative
    const pos = window.getComputedStyle(this.target).position;
    if (pos === 'static') {
      this.target.style.position = 'relative';
    }

    this.target.insertBefore(this.canvas, this.target.firstChild);
    this.ctx = this.canvas.getContext('2d');
    this.particles = [];
    this.mouse = { x: -9999, y: -9999, radius: 100 };
    this.animId = null;

    this._setupResize();
    this._initParticles();
    this._bindEvents();
    this._loop();
  }

  _setupResize() {
    const resize = () => {
      if (!this.canvas || !this.target) return;
      const rect = this.target.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = rect.width;
      this.height = rect.height;
      this.canvas.width = this.width * dpr;
      this.canvas.height = this.height * dpr;
      this.ctx.scale(dpr, dpr);
    };
    resize();
    window.addEventListener('resize', resize);
  }

  _initParticles() {
    const count = Math.min(Math.floor((this.width * this.height) / 16000), 50);
    this.particles = [];

    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        vx: (Math.random() - 0.5) * 0.45,
        vy: (Math.random() - 0.5) * 0.45,
        radius: Math.random() * 2 + 1,
        alpha: Math.random() * 0.4 + 0.2,
      });
    }
  }

  _bindEvents() {
    this.target.addEventListener('mousemove', (e) => {
      const rect = this.target.getBoundingClientRect();
      this.mouse.x = e.clientX - rect.left;
      this.mouse.y = e.clientY - rect.top;
    });

    this.target.addEventListener('mouseleave', () => {
      this.mouse.x = -9999;
      this.mouse.y = -9999;
    });
  }

  _loop() {
    if (document.hidden) {
      this.animId = requestAnimationFrame(() => this._loop());
      return;
    }

    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;

    ctx.clearRect(0, 0, w, h);

    // Update & draw particles
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];

      p.x += p.vx;
      p.y += p.vy;

      if (p.x < 0 || p.x > w) p.vx *= -1;
      if (p.y < 0 || p.y > h) p.vy *= -1;

      // Mouse interactivity
      const dx = this.mouse.x - p.x;
      const dy = this.mouse.y - p.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < this.mouse.radius) {
        p.x -= (dx / dist) * 1.5;
        p.y -= (dy / dist) * 1.5;
      }

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 107, 53, ${p.alpha})`;
      ctx.fill();

      // Connect lines
      for (let j = i + 1; j < this.particles.length; j++) {
        const p2 = this.particles[j];
        const ldx = p.x - p2.x;
        const ldy = p.y - p2.y;
        const ldist = Math.sqrt(ldx * ldx + ldy * ldy);

        if (ldist < 110) {
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.strokeStyle = `rgba(255, 188, 0, ${(1 - ldist / 110) * 0.15})`;
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }
    }

    this.animId = requestAnimationFrame(() => this._loop());
  }

  destroy() {
    if (this.animId) cancelAnimationFrame(this.animId);
    if (this.canvas.parentNode) this.canvas.parentNode.removeChild(this.canvas);
  }
}

export function initParticleMesh(selector = '.hero') {
  const el = typeof selector === 'string' ? document.querySelector(selector) : selector;
  if (el) {
    return new ParticleMesh(el);
  }
  return null;
}

export default initParticleMesh;
