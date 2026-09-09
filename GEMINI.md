# FoodieHub Project Guidelines & Architecture

## Overview
FoodieHub is a full-stack discovery and online food ordering application built with vanilla JavaScript, modern CSS3 (GPT-6 Obsidian theme), Node.js, Express, and MongoDB.

## Key Architecture Principles
1. **Frontend Architecture**:
   - Zero-build modular ES6+ architecture (`import`/`export`).
   - Unified design tokens in `frontend/css/styles.css` and `frontend/css/admin.css`.
   - Unified API client in `frontend/js/api.js`.
   - Plugin suite located in `frontend/js/plugins/`:
     - `sound.js`: Web Audio API sound feedback (cart actions, order completion).
     - `confetti.js`: Canvas confetti explosion celebration.
     - `delivery-map.js`: Interactive simulated live GPS delivery tracking map.
     - `charts.js`: Canvas analytics line, doughnut, and bar charts.
     - `lightbox.js`: Food dish high-definition image zoom and quick order modal.
     - `particles.js`: Ambient mesh particle constellation for hero sections.

2. **Backend Architecture**:
   - Express REST API with MongoDB/Mongoose.
   - Controllers handle business logic (`backend/controllers/`).
   - Protected routes guarded with `authMiddleware.js` and `adminMiddleware.js`.
   - CORS middleware permits all local development origins (`http://localhost:*`, `http://127.0.0.1:*`).

3. **Data Management**:
   - Test data seeded via `node utils/seed.js` inside `backend/`.
   - Always verify that test accounts remain accessible:
     - Admin: `admin@foodiehub.com` / `admin123`
     - Customer: `demo@foodiehub.com` / `demo123`
