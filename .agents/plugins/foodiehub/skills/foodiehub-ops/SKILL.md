---
name: foodiehub-ops
description: >-
  Operational runbooks, testing procedures, database seeding, and plugin management
  for the FoodieHub full-stack application.
---

# FoodieHub Operations & Maintenance Runbook

Use this skill when managing, running, testing, or modifying the FoodieHub platform.

## 1. Starting the Application
- **Backend API**:
  ```powershell
  cd backend
  node server.js
  ```
  Runs on `http://localhost:5000`.
- **Frontend**: Served automatically by Express statically from `/frontend` and root `/`.
  Access in browser: `http://localhost:5000/frontend/index.html`.

## 2. Seeding Test Data
- To reset and populate the database with complete test records across categories, restaurants, menu dishes, users, cart, and orders:
  ```powershell
  cd backend
  node utils/seed.js
  ```

## 3. Automated Testing
- Execute Jest test suite:
  ```powershell
  cd backend
  npm test
  ```

## 4. Frontend Plugins
- **Audio Feedback (`frontend/js/plugins/sound.js`)**:
  Synthesizes musical tones and chimes using the Web Audio API without external audio files.
- **Confetti Explosion (`frontend/js/plugins/confetti.js`)**:
  Fires colorful physics-simulated particle explosion upon successful checkout.
- **GPS Delivery Tracker (`frontend/js/plugins/delivery-map.js`)**:
  Renders dark obsidian canvas map with courier waypoint tracking on order details page.
- **Analytics Charts (`frontend/js/plugins/charts.js`)**:
  Renders Line, Doughnut, and Bar charts in the admin mission control dashboard.
- **Image Lightbox (`frontend/js/plugins/lightbox.js`)**:
  High-definition modal zoom with direct "Add to Cart" action on dishes.
- **Particle Mesh (`frontend/js/plugins/particles.js`)**:
  Ambient interactive constellation mesh for hero banners.
