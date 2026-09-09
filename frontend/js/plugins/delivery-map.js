/**
 * delivery-map.js — Interactive Live GPS Delivery Tracker Plugin for FoodieHub
 * Renders a futuristic dark-themed simulated live GPS route map with animated courier,
 * waypoint nodes, radar pulses, speed & distance telemetry, and real-time ETA updates.
 */

export class DeliveryTracker {
  constructor(container, order = {}) {
    this.container = typeof container === 'string' ? document.querySelector(container) : container;
    this.order = order;
    this.status = order.status || 'PLACED';
    this.animId = null;
    this.progress = this._getInitialProgress(this.status);
    this.isSimulating = false;
    this.speed = 24; // km/h
    this.totalDistanceKm = 3.8;
    this.remainingDistance = this.totalDistanceKm * (1 - this.progress);
    this.riderName = 'Vikram Sharma';
    this.riderVehicle = 'Honda Activa 6G • MH 12 AB 4590';
    this.riderRating = '4.9 ★';

    this._init();
  }

  _getInitialProgress(status) {
    switch (status) {
      case 'PLACED': return 0.05;
      case 'CONFIRMED': return 0.15;
      case 'PREPARING': return 0.28;
      case 'OUT_FOR_DELIVERY': return 0.65;
      case 'DELIVERED': return 1.0;
      default: return 0.1;
    }
  }

  _init() {
    if (!this.container) return;
    this.container.innerHTML = this._getHTML();
    this.canvas = this.container.querySelector('#deliveryMapCanvas');
    if (!this.canvas) return;
    this.ctx = this.canvas.getContext('2d');

    this._setupResize();
    this._bindEvents();
    this._startAnimation();
  }

  _getHTML() {
    const restaurantName = this.order.restaurant?.name || this.order.restaurantName || 'Restaurant Kitchen';
    const deliveryAddr = this.order.deliveryAddress || this.order.deliveryInfo || {};
    const destStr = [deliveryAddr.street, deliveryAddr.city].filter(Boolean).join(', ') || 'Customer Home';
    const isOut = this.status === 'OUT_FOR_DELIVERY';
    const isDelivered = this.status === 'DELIVERED';

    return `
      <div class="delivery-tracker-widget">
        <div class="delivery-tracker-header">
          <div class="tracker-title-wrap">
            <span class="tracker-live-dot ${isOut ? 'pulsing' : ''}"></span>
            <div>
              <h4 class="tracker-title">Live GPS Delivery Tracking</h4>
              <p class="tracker-subtitle">
                ${isDelivered ? 'Order completed & delivered to your doorstep' : 
                  isOut ? 'Courier is on the way with your hot meal' : 
                  'Courier assigned • Standing by at restaurant'}
              </p>
            </div>
          </div>
          <div class="tracker-badge-group">
            <button class="btn btn-ghost btn-sm tracker-sim-btn" id="trackerSimToggle">
              ${this.isSimulating ? '⏸ Pause Sim' : '▶ Simulate Ride'}
            </button>
            <span class="tracker-eta-badge" id="trackerEtaBadge">
              ${isDelivered ? 'Delivered 🎉' : isOut ? 'ETA: ~12 mins' : 'ETA: ~25 mins'}
            </span>
          </div>
        </div>

        <div class="delivery-map-viewport">
          <canvas id="deliveryMapCanvas"></canvas>
          
          <div class="map-overlay-node node-restaurant" title="${restaurantName}">
            <div class="node-icon">🍳</div>
            <div class="node-label">
              <strong>${restaurantName}</strong>
              <small>Pickup Point</small>
            </div>
          </div>

          <div class="map-overlay-node node-destination" title="${destStr}">
            <div class="node-icon">🏠</div>
            <div class="node-label">
              <strong>${deliveryAddr.fullName || 'You'}</strong>
              <small>${destStr}</small>
            </div>
          </div>
        </div>

        <!-- Telemetry bar -->
        <div class="delivery-telemetry-grid">
          <div class="telemetry-card">
            <div class="telemetry-label">Status</div>
            <div class="telemetry-value" id="trackerStatusVal">${this._formatStatus(this.status)}</div>
          </div>
          <div class="telemetry-card">
            <div class="telemetry-label">Remaining Distance</div>
            <div class="telemetry-value" id="trackerDistVal">${(this.remainingDistance).toFixed(1)} km</div>
          </div>
          <div class="telemetry-card">
            <div class="telemetry-label">Courier Speed</div>
            <div class="telemetry-value" id="trackerSpeedVal">${isOut || this.isSimulating ? '28 km/h' : '0 km/h'}</div>
          </div>
          <div class="telemetry-card">
            <div class="telemetry-label">Live Radar</div>
            <div class="telemetry-value text-success" id="trackerSignalVal">● 99.8% Online</div>
          </div>
        </div>

        <!-- Courier Rider Card -->
        <div class="courier-card">
          <div class="courier-avatar">🛵</div>
          <div class="courier-info">
            <div class="courier-name">${this.riderName} <span class="courier-badge">${this.riderRating}</span></div>
            <div class="courier-vehicle">${this.riderVehicle}</div>
          </div>
          <div class="courier-actions">
            <button class="btn btn-secondary btn-sm" id="btnCallRider" title="Call Courier">
              📞 Call
            </button>
            <button class="btn btn-ghost btn-sm" id="btnMsgRider" title="Message Courier">
              💬 Chat
            </button>
          </div>
        </div>
      </div>
    `;
  }

  _formatStatus(s) {
    switch (s) {
      case 'PLACED': return 'Order Placed';
      case 'CONFIRMED': return 'Confirmed by Kitchen';
      case 'PREPARING': return 'Cooking in Progress';
      case 'OUT_FOR_DELIVERY': return 'Out for Delivery';
      case 'DELIVERED': return 'Delivered';
      case 'CANCELLED': return 'Cancelled';
      default: return s;
    }
  }

  _setupResize() {
    const updateSize = () => {
      if (!this.canvas) return;
      const rect = this.canvas.parentElement.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = rect.width || 600;
      this.height = 240;
      this.canvas.width = this.width * dpr;
      this.canvas.height = this.height * dpr;
      this.ctx.scale(dpr, dpr);
    };
    updateSize();
    window.addEventListener('resize', updateSize);
  }

  _bindEvents() {
    const simBtn = this.container.querySelector('#trackerSimToggle');
    if (simBtn) {
      simBtn.addEventListener('click', () => {
        this.isSimulating = !this.isSimulating;
        simBtn.textContent = this.isSimulating ? '⏸ Pause Sim' : '▶ Simulate Ride';
        simBtn.classList.toggle('active', this.isSimulating);
      });
    }

    const callBtn = this.container.querySelector('#btnCallRider');
    if (callBtn) {
      callBtn.addEventListener('click', () => {
        alert(`Calling ${this.riderName} (${this.riderVehicle})...\nConnected via secure FoodieHub relay.`);
      });
    }

    const msgBtn = this.container.querySelector('#btnMsgRider');
    if (msgBtn) {
      msgBtn.addEventListener('click', () => {
        const msg = prompt(`Send a quick message to ${this.riderName}:`, 'Please ring doorbell upon arrival!');
        if (msg) {
          alert(`Message dispatched to ${this.riderName}: "${msg}"`);
        }
      });
    }
  }

  _getRoutePoint(t) {
    // Cubic bezier path between start (Restaurant) and end (Customer Home)
    const p0 = { x: 70, y: 70 };
    const p1 = { x: this.width * 0.35, y: 30 };
    const p2 = { x: this.width * 0.65, y: this.height - 40 };
    const p3 = { x: this.width - 70, y: this.height - 70 };

    const u = 1 - t;
    const tt = t * t;
    const uu = u * u;
    const uuu = uu * u;
    const ttt = tt * t;

    const x = uuu * p0.x + 3 * uu * t * p1.x + 3 * u * tt * p2.x + ttt * p3.x;
    const y = uuu * p0.y + 3 * uu * t * p1.y + 3 * u * tt * p2.y + ttt * p3.y;

    // Derivative for tangent / heading angle
    const dx = 3 * uu * (p1.x - p0.x) + 6 * u * t * (p2.x - p1.x) + 3 * tt * (p3.x - p2.x);
    const dy = 3 * uu * (p1.y - p0.y) + 6 * u * t * (p2.y - p1.y) + 3 * tt * (p3.y - p2.y);
    const angle = Math.atan2(dy, dx);

    return { x, y, angle };
  }

  _startAnimation() {
    let tick = 0;

    const loop = () => {
      tick++;

      if (this.isSimulating) {
        this.progress += 0.0025;
        if (this.progress > 1) this.progress = 0.05;
        this.remainingDistance = Math.max(0, this.totalDistanceKm * (1 - this.progress));
        this._updateTelemetry();
      }

      this._draw(tick);
      this.animId = requestAnimationFrame(loop);
    };

    this.animId = requestAnimationFrame(loop);
  }

  _updateTelemetry() {
    const distEl = this.container.querySelector('#trackerDistVal');
    const speedEl = this.container.querySelector('#trackerSpeedVal');
    const etaEl = this.container.querySelector('#trackerEtaBadge');

    if (distEl) distEl.textContent = `${this.remainingDistance.toFixed(1)} km`;
    if (speedEl) speedEl.textContent = this.progress >= 1 ? '0 km/h' : '31 km/h';
    if (etaEl) {
      if (this.progress >= 0.98) {
        etaEl.textContent = 'Arrived at Doorstep 🎉';
      } else {
        const mins = Math.max(1, Math.round(this.remainingDistance * 3.5));
        etaEl.textContent = `ETA: ~${mins} mins`;
      }
    }
  }

  _draw(tick) {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    if (!ctx || !w || !h) return;

    ctx.clearRect(0, 0, w, h);

    // 1. Dark futuristic background grid
    ctx.fillStyle = '#0f1118';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.035)';
    ctx.lineWidth = 1;
    const gridSize = 28;
    for (let x = 0; x < w; x += gridSize) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y < h; y += gridSize) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // 2. City road backdrop lines
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(20, h * 0.4);
    ctx.lineTo(w - 20, h * 0.4);
    ctx.moveTo(w * 0.4, 10);
    ctx.lineTo(w * 0.4, h - 10);
    ctx.stroke();

    // 3. Draw Planned Delivery Route Path
    ctx.beginPath();
    for (let i = 0; i <= 100; i++) {
      const pt = this._getRoutePoint(i / 100);
      if (i === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    }
    // Ambient route glow
    ctx.strokeStyle = 'rgba(255, 107, 53, 0.2)';
    ctx.lineWidth = 8;
    ctx.stroke();

    // Route line
    ctx.strokeStyle = 'rgba(255, 107, 53, 0.4)';
    ctx.lineWidth = 4;
    ctx.stroke();

    // 4. Draw Traveled / Active Route Path
    const activeSteps = Math.floor(this.progress * 100);
    if (activeSteps > 0) {
      ctx.beginPath();
      for (let i = 0; i <= activeSteps; i++) {
        const pt = this._getRoutePoint(i / 100);
        if (i === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      }
      ctx.strokeStyle = '#ff6b35';
      ctx.lineWidth = 4;
      ctx.stroke();
    }

    // 5. Courier Position & Radar Waves
    const riderPt = this._getRoutePoint(this.progress);

    // Radar pulse wave
    const pulseRad = ((tick * 1.2) % 36);
    const pulseAlpha = Math.max(0, 1 - pulseRad / 36);
    ctx.beginPath();
    ctx.arc(riderPt.x, riderPt.y, pulseRad + 8, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(255, 107, 53, ${pulseAlpha * 0.6})`;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Outer glow ring
    ctx.beginPath();
    ctx.arc(riderPt.x, riderPt.y, 14, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 107, 53, 0.25)';
    ctx.fill();

    // Rider core
    ctx.beginPath();
    ctx.arc(riderPt.x, riderPt.y, 9, 0, Math.PI * 2);
    ctx.fillStyle = '#ff6b35';
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Draw courier icon emoji centered over rider
    ctx.font = '14px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🛵', riderPt.x, riderPt.y - 18);
  }

  destroy() {
    if (this.animId) cancelAnimationFrame(this.animId);
  }
}

export function mountDeliveryTracker(container, orderData) {
  return new DeliveryTracker(container, orderData);
}

export default DeliveryTracker;
