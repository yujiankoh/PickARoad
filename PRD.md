# Product Requirement Document (PRD)

## Project Name: Grow Singapore 2050
**Sub-title**: Reimagining the Future of Urban Mobility  
**Purpose**: Submission for the **LTA Transport Future Game Design 2026** Competition  

---

## 1. Executive Summary
*Grow Singapore 2050* is an interactive, educational 3D browser game inspired by the classic Japanese puzzle game *Grow Island* by EYEZMAZE. The game challenges players to develop Singapore's transport infrastructure by placing **8 core transport innovations** in the optimal sequence. 

By experimenting with order, players learn the concept of **system integration** and **multi-modal synergies** — showing how walking, cycling, rail, buses, autonomous vehicles, smart infrastructure, green spaces, and car-lite urban planning work together to create a sustainable, livable city.

---

## 2. Goals & Objectives
- **Educational Value**: Teach players the principles of the Land Transport Authority (LTA) Master Plan, specifically the **Walk-Cycle-Ride** paradigm.
- **High Engagement**: Create a rewarding puzzle experience with a single "Perfect Ending" out of $8! = 40,320$ possible permutations, encouraging repeat play.
- **Visual Excellence**: WOW the competition judges with a high-fidelity 3D WebGL floating island, smooth low-poly models, custom lighting, shadows, and interactive zoom/rotation.
- **Accessibility**: Zero install, zero external dependencies, loading instantly in any standard modern web browser.

---

## 3. Core Mechanics

### 3.1. The 8 Innovations
The player is presented with 8 clickable panels, each representing a future transport initiative:
1. 🚶 **Sheltered Walkways (Walk)**: Paved footpaths, shelters, and sky gardens connecting residential blocks to transit hubs.
2. 🚲 **Cycling Network (Cycle)**: Dedicated lanes, protected networks, and cycling superhighways.
3. 🚇 **MRT Expansion (Ride - Rail)**: Rapid transit expansions (Jurong Region Line, Cross Island Line) and integrated hubs.
4. 🚌 **Smart Bus Network (Ride - Bus)**: Clean electric bus fleets, AI routing, and autonomous feeders.
5. 🤖 **Autonomous Vehicles (Innovation)**: Driverless robo-taxis and last-mile shuttles.
6. 🌿 **Green Corridors (Sustainability)**: Park connectors, green buffers, and wildlife eco-bridges.
7. 🏗️ **Smart Infrastructure (Smart Nation)**: IoT sensors, smart ERP 2.0 gantries, and digital twin traffic management.
8. 🏘️ **Car-Lite Districts (District Design)**: Pedestrianized town plazas, underground logistics, and car-free zones.

### 3.2. Evolution Levels
Each innovation starts at Level 0 (undeveloped) and can evolve up to **Level 4 (Utopian)**. 
Upon placement, an innovation's level is determined by the **Interaction Matrix** — checking which innovations were built *before* it. Placed innovations can also receive **retro-boosts** when complementary innovations are developed later.

### 3.3. The Interaction Matrix
The logic rewards strategic planning:
- **AVs (Autonomous Vehicles)** require **Smart Infrastructure** to navigate safely. Developing AVs before Smart Nation tech caps AV growth and causes traffic conflicts, whereas developing Smart Infrastructure first grants AVs a +2 synergy boost.
- **MRT Expansion** serves as the backbone. Feeder networks like **Cycling** and **Smart Buses** gain massive boosts when built *after* the MRT track is established.
- **Car-Lite Districts** benefit from early planning: reserving land first allows Walkways, Cycling, and Green Corridors to expand without spatial conflicts.

### 3.4. Optimal Order (The Secret Solution)
The single combination that achieves the maximum score of 32/32 (all systems at Level 4) is:
1. 🚶 **Sheltered Walkways** (Foundation)
2. 🌿 **Green Corridors** (Reclaims green corridors)
3. 🚲 **Cycling Network** (Integrates with green paths)
4. 🏗️ **Smart Infrastructure** (Establishes sensors)
5. 🚇 **MRT Expansion** (Builds primary rail backbone)
6. 🚌 **Smart Bus Network** (Integrates feeders with MRT)
7. 🤖 **Autonomous Vehicles** (Utilizes the smart network)
8. 🏘️ **Car-Lite Districts** (Completed paradise)

---

## 4. Visual & Audio Design

### 4.1. 3D WebGL Renderer (Three.js)
- **Floating Island**: A low-poly cylindrical floating landmass with bright green grass, layered soil cliffs, and animated blue WebGL water waves.
- **Camera Controls**: OrbitControls enabled, allowing click-and-drag rotation, scroll-zoom, and auto-rotation on title/ending overlays.
- **Stylized 3D Assets**: High-fidelity, cute, low-poly procedural models (spinning radar dishes, moving MRT trains, solar panels, and cafes).
- **Dynamic Lights**: Sunlight with soft shadows (PCFSoftShadowMap) plus a blue/cyan cyberpunk point light representing the Smart Nation grid.

### 4.2. 2D HUD/FX Overlay
- A secondary, transparent 2D canvas is overlaid on top of the WebGL container.
- **Vector Projection**: 3D positions are projected onto the 2D overlay in real-time, allowing 2D elements (floating text and particles) to float and explode exactly over their respective 3D objects.
- **Particles**: 7 distinct particle types (gold sparkles, brown debris, green leaves, colored confetti, smoke, blue electric lines, water splashes) to celebrate player decisions.

### 4.3. Synthesized Audio (Web Audio API)
- Purely procedural audio generation (zero static file loads).
- Satisfying oscillator blips, filtered noise whooshes, triumphant ending fanfares, and sad descending arpeggios for failures.

---

## 5. Technical Requirements
- **Frontend Stack**: HTML5, CSS3, vanilla JavaScript.
- **Libraries (CDN)**:
  - Three.js (r128)
  - Three.js OrbitControls
- **Hosting / Distribution**: Fully static web files. Can be run locally by double-clicking `index.html` or served via any basic web server (e.g. Python http.server, Firebase Hosting, GitHub Pages).

---

## 6. Target Deliverables (Git Repository)
1. `index.html`: Shell page with canvas stacking and CDN imports.
2. `css/style.css`: Glassmorphism panels, dark mode theme, overlays.
3. `js/innovations.js`: Data structures and score calculator.
4. `js/animations.js`: Tweening engine.
5. `js/particles.js`: Particle particle emitters.
6. `js/audio.js`: Synthesized Web Audio engine.
7. `js/renderer.js`: Three.js scene, camera, lights, meshes, and updates.
8. `js/game.js`: Game loop and orchestrator.
9. `README.md`: Gameplay instructions and repository guide.
10. `PRD.md`: Concept definition and requirements document.
11. `push_to_github.sh`: Command automation for git deployment.
