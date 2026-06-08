# 🏝️ Grow Singapore 2050 (3D Edition)

**A Grow Island-style 3D browser game built for the LTA Transport Future Game Design 2026 competition.**

> *Reimagine how we move, live, and connect in 2050*

---

## 🎮 How to Play

1. **Open `index.html`** in any modern web browser.
2. Click **"Start Building"** on the title screen.
3. Read the instructions, then click **"Let's Build!"**
4. **Interact with the 3D Island**:
   - **Click & Drag** to orbit/rotate the island in 3D.
   - **Scroll Wheel / Pinch Zoom** to zoom in and out.
5. **Click an innovation panel** at the bottom to place it on the island.
6. Watch the 3D models pop up, animate, and interact!
7. Try to find the single **perfect order** to get all 8 innovations to **Level 4** for the Utopian ending!

---

## 🚆 The 8 Transport Innovations

| Icon | Innovation | LTA Theme |
|------|-----------|-----------|
| 🚶 | Sheltered Walkways | Walk |
| 🚲 | Cycling Network | Cycle |
| 🚇 | MRT Expansion | Ride |
| 🚌 | Smart Bus Network | Ride |
| 🤖 | Autonomous Vehicles | Innovation |
| 🌿 | Green Corridors | Sustainability |
| 🏗️ | Smart Infrastructure | Smart Nation |
| 🏘️ | Car-Lite Districts | Car-Lite |

---

## 💡 The Puzzle & Interaction Matrix

Each of the 8 innovations can grow through **4 evolution levels**. When you place an innovation, its level is calculated based on what is already on the island, and it can also retroactively boost previously placed systems:

- **Order Matters**: Developing autonomous vehicles (AVs) *before* Smart Infrastructure limits AV routing and triggers collision warnings. Developing Smart Infrastructure first grants AVs a +2 synergy boost!
- **Backbone Integration**: Developing feed-in networks (like Cycling Paths and Smart Buses) *after* the MRT backbone is completed yields optimal feeder synergies.
- **District Design**: Establishing Car-Lite Districts early reserves pedestrian corridors, boosting subsequent Walkways and Green Corridors.

There are **40,320 possible combinations** — find the perfect sequence to score 32/32!

---

## 🛠️ Technical Implementation Details

- **3D WebGL Rendering (Three.js)**: Uses Three.js for a beautiful, low-poly 3D floating island. Includes shadow mapping, ambient lighting, and custom cyberpunk glows.
- **OrbitControls**: Fully interactive camera orbit, zoom, and panning.
- **Hybrid 2D/3D Rendering**: Screen projection maps 3D coordinate changes in real-time, overlaying 2D canvas effects (flying icons, floating points, particle bursts) perfectly over 3D models.
- **Procedural Audio**: 100% synthesized sound effects generated dynamically using the **Web Audio API** (no static asset load latency).
- **Responsive Layout**: Fluid CSS grid/flex and `aspect-ratio` canvas scaling.

---

## 📁 Project Structure

```
PickARoad/
├── index.html            # Main HTML structure with stacked 3D/2D canvases
├── PRD.md                # Product Requirement Document for LTA Competition
├── README.md             # This instructions file
├── push_to_github.sh     # Automates git deployment to GitHub
├── css/
│   └── style.css         # Glassmorphism panel styling & absolute layout rules
└── js/
    ├── innovations.js    # Data schemas, matrix algorithms & score calculator
    ├── animations.js     # Standalone Tweening & Sequencer engine
    ├── particles.js      # 2D Screen-projected particle effect system (7 types)
    ├── audio.js          # Procedural Web Audio synthesizer
    ├── renderer.js       # Three.js 3D engine, custom models, loops, and projection
    └── game.js           # Core state orchestrator & loop controller
```

---

## 🚀 Pushing to GitHub (Yu Jian's Repo)

To clone and push this project, we have created an automated shell script: `push_to_github.sh`. 

### Prerequisites (Xcode License)
If you are on macOS and haven't accepted the Xcode license, you must open your terminal and run:
```bash
sudo xcodebuild -license
```
(Press `Space` to scroll to the bottom, then type `agree` and hit `Enter`).

### Executing Pushing Script
Run the script from the project root directory:
```bash
chmod +x push_to_github.sh
./push_to_github.sh
```
This script will initialize a local git repo, stage all files, create a commit, connect to remote `https://github.com/yujiankoh/PickARoad.git`, create a branch `feature/3d-game`, and push.

---

*Developed for the LTA Transport Future Game Design 2026 Competition.*
