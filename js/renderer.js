/**
 * renderer.js — Three.js WebGL 3D rendering engine
 * Grow Singapore 2050
 * 
 * Renders a gorgeous 3D low-poly floating island with animated water,
 * sky box, and interactive camera controls (OrbitControls).
 * Places and animates 3D models for all 8 transport innovations.
 * Uses a secondary transparent 2D canvas on top for UI and particle effects.
 */
window.GS = window.GS || {};

// ─── Constants ─────────────────────────────────────────────────
const CANVAS_W = 960;
const CANVAS_H = 700;
const GRID_SIZE = 9;
const TILE_SPACING = 1.1;

class IslandRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    
    // Set internal resolution of 2D canvas overlay
    this.canvas.width = CANVAS_W;
    this.canvas.height = CANVAS_H;

    this.container = document.getElementById('three-container');
    this.time = 0;
    this.shakeX = 0;
    this.shakeY = 0;
    this.floatingTexts = [];
    this.flyingIcons = [];
    
    // Mesh tracking
    this.innovationMeshes = {}; // id -> THREE.Group
    this.innovationStates = {}; // id -> { scale, alpha, glowIntensity }
    this.animatedObjects = [];   // list of objects that need custom frame updates
    
    this._initThree();
  }

  // ─── Initialize Three.js ──────────────────────────────────────
  _initThree() {
    // Scene
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0a0e1a); // Dark space theme
    this.scene.fog = new THREE.FogExp2(0x0a0e1a, 0.018);

    // Camera
    this.camera = new THREE.PerspectiveCamera(40, CANVAS_W / CANVAS_H, 0.1, 1000);
    this.camera.position.set(0, 11, 15);

    // WebGL Renderer
    this.threeRenderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.threeRenderer.setSize(this.container.clientWidth || CANVAS_W, this.container.clientHeight || CANVAS_H);
    this.threeRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.threeRenderer.shadowMap.enabled = true;
    this.threeRenderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.threeRenderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.threeRenderer.toneMappingExposure = 1.05;
    this.container.appendChild(this.threeRenderer.domElement);

    // OrbitControls
    this.controls = new THREE.OrbitControls(this.camera, this.threeRenderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.05;
    this.controls.maxPolarAngle = Math.PI / 2 - 0.05; // Don't allow camera under water
    this.controls.minDistance = 6;
    this.controls.maxDistance = 25;
    this.controls.target.set(0, 0, 0);

    // Lights
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.55);
    this.scene.add(ambientLight);

    // Directional (Sun) Light casting shadows
    this.dirLight = new THREE.DirectionalLight(0xffffff, 0.75);
    this.dirLight.position.set(12, 18, 6);
    this.dirLight.castShadow = true;
    this.dirLight.shadow.mapSize.width = 2048;
    this.dirLight.shadow.mapSize.height = 2048;
    this.dirLight.shadow.camera.near = 0.5;
    this.dirLight.shadow.camera.far = 40;
    const d = 9;
    this.dirLight.shadow.camera.left = -d;
    this.dirLight.shadow.camera.right = d;
    this.dirLight.shadow.camera.top = d;
    this.dirLight.shadow.camera.bottom = -d;
    this.scene.add(this.dirLight);

    // Sub-light for nice cyberpunk blue glow
    this.cyberLight = new THREE.PointLight(0x00f2fe, 0.5, 30);
    this.cyberLight.position.set(0, 5, 0);
    this.scene.add(this.cyberLight);

    // Common Materials Setup
    this._initMaterials();

    // Create Base Island Environment
    this._createBaseIsland();
  }

  _initMaterials() {
    this.mats = {
      grass: new THREE.MeshStandardMaterial({ color: 0x3d7044, roughness: 0.85, metalness: 0.1 }),
      dirt: new THREE.MeshStandardMaterial({ color: 0x6e4e37, roughness: 0.9, metalness: 0.05 }),
      water: new THREE.MeshStandardMaterial({ color: 0x1289a7, roughness: 0.1, metalness: 0.3, transparent: true, opacity: 0.75 }),
      road: new THREE.MeshStandardMaterial({ color: 0x1e272e, roughness: 0.7, metalness: 0.1 }),
      roadMarking: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8 }),
      steel: new THREE.MeshStandardMaterial({ color: 0xdcdde1, roughness: 0.4, metalness: 0.6 }),
      darkSteel: new THREE.MeshStandardMaterial({ color: 0x7f8c8d, roughness: 0.5, metalness: 0.5 }),
      glass: new THREE.MeshPhysicalMaterial({ color: 0x74b9ff, transparent: true, opacity: 0.4, roughness: 0.1, transmission: 0.6, thickness: 0.5 }),
      glowBlue: new THREE.MeshBasicMaterial({ color: 0x00f2fe }),
      glowGreen: new THREE.MeshBasicMaterial({ color: 0x43e97b }),
      glowRed: new THREE.MeshBasicMaterial({ color: 0xf5576c }),
      gold: new THREE.MeshStandardMaterial({ color: 0xffd700, roughness: 0.3, metalness: 0.8 }),
      leaves: new THREE.MeshStandardMaterial({ color: 0x2ecc71, roughness: 0.9 }),
      flowerPink: new THREE.MeshStandardMaterial({ color: 0xff7675 }),
      wood: new THREE.MeshStandardMaterial({ color: 0xcd6133, roughness: 0.9 }),
      cone: new THREE.MeshStandardMaterial({ color: 0xff7f50 }),
      white: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 }),
      grey: new THREE.MeshStandardMaterial({ color: 0xbdc581, roughness: 0.7 }),
      hologram: new THREE.MeshBasicMaterial({ color: 0x06b6d4, transparent: true, opacity: 0.3, wireframe: true })
    };
  }

  // ─── Create Base Island ──────────────────────────────────────
  _createBaseIsland() {
    this.islandGroup = new THREE.Group();
    this.scene.add(this.islandGroup);

    // 1. Grassy Plateau (Top layer)
    const grassGeo = new THREE.CylinderGeometry(5.8, 6.0, 0.4, 32);
    const grassMesh = new THREE.Mesh(grassGeo, this.mats.grass);
    grassMesh.position.y = 0.2;
    grassMesh.receiveShadow = true;
    this.islandGroup.add(grassMesh);

    // 2. Dirt/Rock Base (Soil layer underneath)
    const dirtGeo = new THREE.CylinderGeometry(6.0, 4.8, 2.2, 32);
    const dirtMesh = new THREE.Mesh(dirtGeo, this.mats.dirt);
    dirtMesh.position.y = -1.1;
    dirtMesh.receiveShadow = true;
    this.islandGroup.add(dirtMesh);

    // 3. Water Plane
    const waterGeo = new THREE.PlaneGeometry(35, 35, 16, 16);
    this.waterMesh = new THREE.Mesh(waterGeo, this.mats.water);
    this.waterMesh.rotation.x = -Math.PI / 2;
    this.waterMesh.position.y = -0.6;
    this.waterMesh.receiveShadow = true;
    this.scene.add(this.waterMesh);

    // Save initial water vertex positions for wave animations
    this.waterGeoPositions = this.waterMesh.geometry.attributes.position.clone();

    // 4. Roads (Stylized connection network)
    this._createIslandRoads();
  }

  _createIslandRoads() {
    const roadGroup = new THREE.Group();
    
    // Circular Ring Road connecting key zones
    const ringRoadGeo = new THREE.RingGeometry(3.5, 4.1, 32);
    const ringRoadMat = this.mats.road;
    const ringRoad = new THREE.Mesh(ringRoadGeo, ringRoadMat);
    ringRoad.rotation.x = -Math.PI / 2;
    ringRoad.position.y = 0.405; // slightly above grass
    ringRoad.receiveShadow = true;
    roadGroup.add(ringRoad);

    // Road dash lines
    const dashCount = 16;
    for (let i = 0; i < dashCount; i++) {
      const angle = (i / dashCount) * Math.PI * 2;
      const x = Math.cos(angle) * 3.8;
      const z = Math.sin(angle) * 3.8;
      const dash = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.002, 0.15), this.mats.roadMarking);
      dash.position.set(x, 0.41, z);
      dash.rotation.y = -angle;
      roadGroup.add(dash);
    }

    // Connector avenues
    const centerAvenueGeo = new THREE.BoxGeometry(0.6, 0.01, 7.0);
    const centerAvenue = new THREE.Mesh(centerAvenueGeo, this.mats.road);
    centerAvenue.position.set(0, 0.402, 0);
    centerAvenue.receiveShadow = true;
    roadGroup.add(centerAvenue);

    this.islandGroup.add(roadGroup);
  }

  // Convert Grid Coordinates (gx, gy) to 3D World Positions
  gridToWorld(gx, gy) {
    const x = (gx - 4) * TILE_SPACING;
    const z = (gy - 4) * TILE_SPACING;
    return new THREE.Vector3(x, 0.4, z); // relative to island top surface
  }

  // ─── Resize WebGL ────────────────────────────────────────────
  resize(width, height) {
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.threeRenderer.setSize(width, height);
  }

  // ─── Update loop ─────────────────────────────────────────────
  update(dt) {
    this.time += dt;

    // 1. Animate Water Waves
    const positions = this.waterMesh.geometry.attributes.position;
    const initialPositions = this.waterGeoPositions;
    for (let i = 0; i < positions.count; i++) {
      const x = initialPositions.getX(i);
      const y = initialPositions.getY(i);
      const wave = Math.sin(x * 0.4 + this.time * 0.0012) * 0.1 + Math.cos(y * 0.4 + this.time * 0.0016) * 0.1;
      positions.setZ(i, wave);
    }
    positions.needsUpdate = true;
    this.waterMesh.geometry.computeVertexNormals();

    // 2. Custom updates for animated 3D assets
    this.animatedObjects.forEach(obj => {
      if (typeof obj.update === 'function') {
        obj.update(dt, this.time);
      }
    });

    // 3. Update HUD overlays (2D Canvas)
    this._updateOverlay(dt);
  }

  _updateOverlay(dt) {
    // Update floating texts
    this.floatingTexts = this.floatingTexts.filter(ft => {
      ft.y -= dt * 0.04;
      ft.life -= dt;
      ft.alpha = Math.max(0, ft.life / ft.maxLife);
      return ft.life > 0;
    });

    // Update flying icons
    this.flyingIcons = this.flyingIcons.filter(fi => {
      fi.progress += dt / fi.duration;
      if (fi.progress >= 1) {
        fi.progress = 1;
        return false;
      }
      return true;
    });
  }

  addFloatingText(text, x, y, color = '#fff', size = 20) {
    this.floatingTexts.push({
      text, x, y, color, size,
      life: 1500, maxLife: 1500, alpha: 1
    });
  }

  addFlyingIcon(icon, fromX, fromY, toX, toY, duration = 600) {
    this.flyingIcons.push({
      icon, fromX, fromY, toX, toY,
      duration, progress: 0
    });
  }

  // Projection: Get screen coordinates (960x700 space) of a grid location
  getInnovationScreenPos(id) {
    const innovation = GS.INNOVATIONS.find(i => i.id === id);
    if (!innovation) return { x: 0, y: 0 };

    const pos = this.gridToWorld(innovation.gridX, innovation.gridY);
    pos.y += 0.8; // raise above ground level slightly for particle emitter
    
    // Project to screen
    pos.project(this.camera);

    const x = (pos.x * 0.5 + 0.5) * CANVAS_W;
    const y = (-(pos.y * 0.5) + 0.5) * CANVAS_H;

    return { x, y };
  }

  // ─── Main Render ─────────────────────────────────────────────
  render(gameState) {
    // Title auto-rotation
    if (gameState.phase === 'title' || gameState.phase === 'intro') {
      this.controls.autoRotate = true;
      this.controls.autoRotateSpeed = 0.8;
    } else {
      this.controls.autoRotate = false;
    }

    // Update controls
    this.controls.update();

    // Check placing states, create or update 3D meshes
    for (const item of gameState.placed) {
      const id = item.id;
      const level = item.level;
      
      const currentMesh = this.innovationMeshes[id];
      if (!currentMesh || currentMesh.userData.level !== level) {
        // Remove old mesh
        if (currentMesh) {
          this.scene.remove(currentMesh);
          this._disposeHierarchy(currentMesh);
        }
        
        // Build new mesh group
        const group = this._buildInnovation(id, level);
        const pos = this.gridToWorld(currentMesh ? currentMesh.userData.gridX : GS.INNOVATIONS.find(i => i.id === id).gridX, 
                                     currentMesh ? currentMesh.userData.gridY : GS.INNOVATIONS.find(i => i.id === id).gridY);
        group.position.copy(pos);
        group.userData = { id, level, gridX: GS.INNOVATIONS.find(i => i.id === id).gridX, gridY: GS.INNOVATIONS.find(i => i.id === id).gridY };
        
        // Initial state for animation
        group.scale.set(0.01, 0.01, 0.01);
        
        this.scene.add(group);
        this.innovationMeshes[id] = group;
      }
      
      // Sync mesh scale with Tween system in game.js
      const mesh = this.innovationMeshes[id];
      const state = this.innovationStates[id];
      if (mesh && state) {
        mesh.scale.set(state.scale, state.scale, state.scale);
        
        // Update opacity/emissive if alpha exists
        mesh.traverse(child => {
          if (child.isMesh && child.material && child.material.transparent) {
            child.material.opacity = (child.material.userData.baseOpacity || 1) * state.alpha;
          }
        });
      }
    }

    // Remove meshes that are no longer in game (e.g. on Replay reset)
    for (const id in this.innovationMeshes) {
      const exists = gameState.placed.some(p => p.id === id);
      if (!exists) {
        this.scene.remove(this.innovationMeshes[id]);
        this._disposeHierarchy(this.innovationMeshes[id]);
        delete this.innovationMeshes[id];
      }
    }

    // Render WebGL 3D Scene
    this.threeRenderer.render(this.scene, this.camera);

    // Render 2D overlays on top of 3D Canvas
    this._renderOverlay2D();
  }

  _renderOverlay2D() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

    // Draw Flying Icons
    this.flyingIcons.forEach(fi => {
      ctx.save();
      const x = fi.fromX + (fi.toX - fi.fromX) * fi.progress;
      const y = fi.fromY + (fi.toY - fi.fromY) * fi.progress;
      
      // Calculate parabolic arc
      const arc = Math.sin(fi.progress * Math.PI) * 120;
      
      const scale = 1.0 + Math.sin(fi.progress * Math.PI) * 0.6;
      ctx.translate(x, y - arc);
      ctx.scale(scale, scale);
      ctx.font = '32px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      
      // Shadow
      ctx.shadowColor = 'rgba(0,0,0,0.5)';
      ctx.shadowBlur = 10;
      ctx.fillText(fi.icon, 0, 0);
      ctx.restore();
    });

    // Draw Floating Texts
    this.floatingTexts.forEach(ft => {
      ctx.save();
      ctx.globalAlpha = ft.alpha;
      ctx.fillStyle = ft.color;
      ctx.font = `bold ${ft.size}px 'Space Grotesk', sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = 'rgba(0,0,0,0.5)';
      ctx.shadowBlur = 4;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    });
  }

  // Clean memory leaks when removing meshes
  _disposeHierarchy(obj) {
    if (obj.geometry) obj.geometry.dispose();
    if (obj.material) {
      if (Array.isArray(obj.material)) {
        obj.material.forEach(m => m.dispose());
      } else {
        obj.material.dispose();
      }
    }
    if (obj.children) {
      obj.children.forEach(c => this._disposeHierarchy(c));
    }
  }

  // ─── Build 3D Innovations Procedurally ───────────────────────
  _buildInnovation(id, level) {
    const group = new THREE.Group();

    switch (id) {
      case 'walkways':
        this._buildWalkways(group, level);
        break;
      case 'cycling':
        this._buildCycling(group, level);
        break;
      case 'mrt':
        this._buildMRT(group, level);
        break;
      case 'bus':
        this._buildBus(group, level);
        break;
      case 'av':
        this._buildAV(group, level);
        break;
      case 'green':
        this._buildGreen(group, level);
        break;
      case 'smart':
        this._buildSmart(group, level);
        break;
      case 'carlite':
        this._buildCarLite(group, level);
        break;
    }

    // Enable cast/receive shadows for all parts
    group.traverse(child => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });

    return group;
  }

  // 1. Walkways Model Generator
  _buildWalkways(group, level) {
    // Level 1: Flat dirt footpath
    if (level >= 1) {
      const path = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.01, 0.8), this.mats.dirt);
      path.position.y = 0.005;
      group.add(path);
    }

    // Level 2: Paved path with glass/steel canopy
    if (level >= 2) {
      // Re-tile path with light grey pavement
      const pave = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.02, 0.8), this.mats.steel);
      pave.position.y = 0.01;
      group.add(pave);

      // Support pillars
      const pillarGeo = new THREE.CylinderGeometry(0.02, 0.02, 0.5, 8);
      const p1 = new THREE.Mesh(pillarGeo, this.mats.darkSteel);
      p1.position.set(-0.35, 0.25, -0.35);
      const p2 = p1.clone();
      p2.position.set(-0.35, 0.25, 0.35);
      const p3 = p1.clone();
      p3.position.set(0.35, 0.25, -0.35);
      const p4 = p1.clone();
      p4.position.set(0.35, 0.25, 0.35);
      group.add(p1, p2, p3, p4);

      // Glass canopy roof
      const canopy = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.02, 0.9), this.mats.glass);
      canopy.position.y = 0.5;
      group.add(canopy);
    }

    // Level 3: Dual paths with Solar Panels on canopy
    if (level >= 3) {
      // Add Solar Panel grids on top of the glass canopy
      const panel1 = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.02, 0.7), this.mats.glowBlue);
      panel1.position.set(-0.2, 0.52, 0);
      panel1.rotation.y = 0.1;
      const panel2 = panel1.clone();
      panel2.position.set(0.2, 0.52, 0);
      panel2.rotation.y = -0.1;
      group.add(panel1, panel2);
    }

    // Level 4: Elevated Sky Gardens
    if (level >= 4) {
      // Remove or build on top: Create an elevated sky garden ring above
      const ringGeo = new THREE.CylinderGeometry(0.65, 0.65, 0.08, 16, 1, true);
      const ring = new THREE.Mesh(ringGeo, this.mats.leaves);
      ring.position.y = 1.0;
      group.add(ring);

      // Elevated path surface inside garden
      const skyWalk = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.02, 16), this.mats.steel);
      skyWalk.position.y = 1.01;
      group.add(skyWalk);

      // White pillars holding the Sky Garden
      const pGeo = new THREE.CylinderGeometry(0.04, 0.04, 1.0, 8);
      const leftP = new THREE.Mesh(pGeo, this.mats.white);
      leftP.position.set(-0.4, 0.5, 0);
      const rightP = leftP.clone();
      rightP.position.set(0.4, 0.5, 0);
      group.add(leftP, rightP);

      // Small trees growing on the elevated sky deck
      const tree1 = this._createMiniTree(0.25);
      tree1.position.set(-0.35, 1.0, -0.35);
      const tree2 = this._createMiniTree(0.3);
      tree2.position.set(0.35, 1.0, 0.35);
      group.add(tree1, tree2);
    }
  }

  // 2. Cycling Network Model Generator
  _buildCycling(group, level) {
    // Level 1: Ground asphalt path
    if (level >= 1) {
      const asphalt = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.015, 0.8), this.mats.road);
      asphalt.position.y = 0.007;
      group.add(asphalt);
    }

    // Level 2: Red-painted lanes
    if (level >= 2) {
      const redLane = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.02, 0.8), this.mats.glowRed);
      redLane.position.set(0.18, 0.01, 0);
      group.add(redLane);

      // Add a simple bicycle parked model
      const bike = this._createBicycleModel(0.2);
      bike.position.set(-0.2, 0.1, 0);
      group.add(bike);
    }

    // Level 3: Separated cycling lane with security barriers
    if (level >= 3) {
      // Steel dividing barrier
      const barrierGeo = new THREE.BoxGeometry(0.03, 0.1, 0.8);
      const barrier = new THREE.Mesh(barrierGeo, this.mats.white);
      barrier.position.set(0.01, 0.05, 0);
      group.add(barrier);

      // Glowing markers on the barrier
      const dot = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.02, 0.08), this.mats.glowBlue);
      dot.position.set(0.01, 0.11, 0);
      group.add(dot);
    }

    // Level 4: Tubular Grade-Separated Cycling Expressways
    if (level >= 4) {
      // Big glass tubes curving across
      const tubeGeo = new THREE.CylinderGeometry(0.35, 0.35, 0.9, 16, 1, true);
      const tube = new THREE.Mesh(tubeGeo, this.mats.glass);
      tube.rotation.x = Math.PI / 2;
      tube.position.y = 0.6;
      group.add(tube);

      // Elevated track inside tube
      const innerRoad = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.01, 0.9), this.mats.glowRed);
      innerRoad.position.y = 0.45;
      group.add(innerRoad);

      // Support pillars
      const pillarGeo = new THREE.CylinderGeometry(0.05, 0.05, 0.45, 8);
      const p1 = new THREE.Mesh(pillarGeo, this.mats.white);
      p1.position.set(0, 0.22, -0.3);
      const p2 = p1.clone();
      p2.position.set(0, 0.22, 0.3);
      group.add(p1, p2);

      // Moving cyclist inside tube
      const rider = this._createBicycleModel(0.25);
      rider.position.set(0, 0.47, 0);
      group.add(rider);

      // Add to animation
      this.animatedObjects.push({
        mesh: rider,
        update: (dt, time) => {
          rider.position.z = Math.sin(time * 0.002) * 0.35;
        }
      });
    }
  }

  // 3. MRT Expansion Model Generator
  _buildMRT(group, level) {
    // Level 1: Site markings & cones
    if (level === 1) {
      const cone1 = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.15, 8), this.mats.cone);
      cone1.position.set(-0.2, 0.075, -0.2);
      const cone2 = cone1.clone();
      cone2.position.set(0.2, 0.075, 0.2);
      const fence = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.1, 0.02), this.mats.wood);
      fence.position.set(0, 0.05, 0);
      group.add(cone1, cone2, fence);
    }

    // Level 2: Construction scaffolding & Excavator Crane
    if (level === 2) {
      // Lattice scaffold
      const scaffold = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.6, 0.7), this.mats.hologram);
      scaffold.position.set(0, 0.3, 0);
      group.add(scaffold);

      // Construction crane
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.15, 8), this.mats.darkSteel);
      base.position.set(0.1, 0.075, 0.1);
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.7, 8), this.mats.cone);
      tower.position.set(0.1, 0.45, 0.1);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.03, 0.03), this.mats.darkSteel);
      arm.position.set(-0.1, 0.8, 0.1);
      group.add(base, tower, arm);

      this.animatedObjects.push({
        mesh: arm,
        update: (dt, time) => {
          arm.rotation.y = Math.sin(time * 0.001) * 0.6;
        }
      });
    }

    // Level 3: Elevated Track & Basic Station
    if (level === 3) {
      // Concrete pillars and track
      const track = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.08, 1.2), this.mats.grey);
      track.position.set(0, 0.6, 0);
      const p1 = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.6, 8), this.mats.white);
      p1.position.set(0, 0.3, 0);
      group.add(track, p1);

      // Standard Train
      const train = this._createMRTCar(0.4);
      train.position.set(0, 0.67, 0);
      group.add(train);

      this.animatedObjects.push({
        mesh: train,
        update: (dt, time) => {
          train.position.z = Math.sin(time * 0.0015) * 0.4;
        }
      });
    }

    // Level 4: Futuristic Dome Hub & Loop Track
    if (level >= 4) {
      // Glass station dome
      const domeGeo = new THREE.SphereGeometry(0.5, 16, 16, 0, Math.PI * 2, 0, Math.PI / 2);
      const dome = new THREE.Mesh(domeGeo, this.mats.glass);
      dome.position.set(0, 0, 0);
      dome.scale.y = 1.2;
      group.add(dome);

      // Elevated loop track
      const loopGeo = new THREE.RingGeometry(0.7, 0.9, 32);
      const loop = new THREE.Mesh(loopGeo, this.mats.grey);
      loop.rotation.x = -Math.PI / 2;
      loop.position.y = 0.55;
      group.add(loop);

      // Supports for loop
      for (let i = 0; i < 4; i++) {
        const angle = (i / 4) * Math.PI * 2;
        const p = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.55, 8), this.mats.white);
        p.position.set(Math.cos(angle) * 0.8, 0.275, Math.sin(angle) * 0.8);
        group.add(p);
      }

      // Futuristic MRT train with multiple carriages glides along loop
      const carriageGroup = new THREE.Group();
      const c1 = this._createMRTCar(0.18, 0x00f2fe);
      c1.position.set(0.8, 0.6, 0);
      
      const c2 = this._createMRTCar(0.18, 0x00f2fe);
      c2.position.set(0.77, 0.6, -0.2);
      c2.rotation.y = -0.25;

      const c3 = this._createMRTCar(0.18, 0x00f2fe);
      c3.position.set(0.77, 0.6, 0.2);
      c3.rotation.y = 0.25;

      carriageGroup.add(c1, c2, c3);
      group.add(carriageGroup);

      this.animatedObjects.push({
        mesh: carriageGroup,
        update: (dt, time) => {
          carriageGroup.rotation.y = time * 0.0015;
        }
      });
    }
  }

  // 4. Smart Bus Network Model Generator
  _buildBus(group, level) {
    // Roads Segment
    const asphalt = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.01, 0.8), this.mats.road);
    asphalt.position.y = 0.005;
    group.add(asphalt);

    // Level 1: Diesel Bus (Blocky green old bus)
    if (level === 1) {
      const bus = this._createBusModel(0.4, 0.15, 0.18, 0x1abc9c);
      bus.position.set(-0.15, 0.1, 0);
      group.add(bus);
    }

    // Level 2: Clean Electric Bus & Stop
    if (level === 2) {
      // Modern glass shelter
      const stop = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.25, 0.4), this.mats.glass);
      stop.position.set(0.25, 0.13, 0.1);
      const roof = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.02, 0.45), this.mats.steel);
      roof.position.set(0.25, 0.26, 0.1);
      group.add(stop, roof);

      // Electric Bus (glowing blue charge detail)
      const eBus = this._createBusModel(0.42, 0.15, 0.18, 0x2ecc71);
      eBus.position.set(-0.15, 0.1, 0);
      group.add(eBus);
    }

    // Level 3: Smart Routing Station with AI screens
    if (level === 3) {
      // Rebuild stop as high-tech terminal
      const stop = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.35, 0.4), this.mats.white);
      stop.position.set(0.25, 0.18, 0.1);
      
      const screen = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.15, 0.25), this.mats.glowBlue);
      screen.position.set(0.14, 0.25, 0.1);
      group.add(stop, screen);

      // Electric bus moving back and forth
      const bus = this._createBusModel(0.42, 0.15, 0.18, 0x06b6d4);
      bus.position.set(-0.15, 0.1, 0);
      group.add(bus);

      this.animatedObjects.push({
        mesh: bus,
        update: (dt, time) => {
          bus.position.z = Math.sin(time * 0.0018) * 0.3;
        }
      });
    }

    // Level 4: Fully Autonomous Electric Bus Terminal
    if (level >= 4) {
      // Large terminals & induction chargers
      const charger = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.02, 16), this.mats.glowGreen);
      charger.position.set(0.2, 0.015, -0.2);
      group.add(charger);

      // Sleek autonomous shuttle bus (glowing green/white trim)
      const avBus1 = this._createBusModel(0.35, 0.16, 0.16, 0xffffff, 0x43e97b);
      avBus1.position.set(-0.2, 0.09, 0.15);
      
      const avBus2 = this._createBusModel(0.35, 0.16, 0.16, 0xffffff, 0x43e97b);
      avBus2.position.set(0.2, 0.09, -0.2);

      group.add(avBus1, avBus2);

      this.animatedObjects.push({
        update: (dt, time) => {
          avBus1.position.z = Math.sin(time * 0.0015) * 0.25;
          avBus2.scale.setScalar(0.95 + Math.sin(time * 0.005) * 0.05); // charging animation scale pulsing
        }
      });
    }
  }

  // 5. Autonomous Vehicles Model Generator
  _buildAV(group, level) {
    // Road Segment
    const road = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.01, 0.8), this.mats.road);
    road.position.y = 0.005;
    group.add(road);

    // Level 1: Coned-off test zone
    if (level === 1) {
      const cone1 = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.1, 8), this.mats.cone);
      cone1.position.set(-0.25, 0.05, -0.25);
      const cone2 = cone1.clone();
      cone2.position.set(0.25, 0.05, 0.25);
      group.add(cone1, cone2);

      const pod = this._createAVPodModel(0.14, 0x00f2fe);
      pod.position.set(0, 0.08, 0);
      group.add(pod);
    }

    // Level 2: AV Dedicated lane and shuttle pods
    if (level === 2) {
      const blueLine = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.015, 0.8), this.mats.glowBlue);
      blueLine.position.set(0.18, 0.01, 0);
      group.add(blueLine);

      const pod1 = this._createAVPodModel(0.14, 0x00f2fe);
      pod1.position.set(-0.18, 0.08, -0.2);
      const pod2 = this._createAVPodModel(0.14, 0x00f2fe);
      pod2.position.set(0.18, 0.08, 0.2);
      group.add(pod1, pod2);

      this.animatedObjects.push({
        update: (dt, time) => {
          pod1.position.z = Math.sin(time * 0.0015) * 0.2;
          pod2.position.z = -Math.sin(time * 0.0015) * 0.2;
        }
      });
    }

    // Level 3: Mixed Traffic (AVs and manual cars)
    if (level === 3) {
      const pod = this._createAVPodModel(0.14, 0x00f2fe);
      pod.position.set(-0.18, 0.08, -0.15);
      
      const manualCar = this._createManualCarModel(0.14, 0xff7675);
      manualCar.position.set(0.18, 0.08, 0.15);
      
      group.add(pod, manualCar);

      this.animatedObjects.push({
        update: (dt, time) => {
          pod.position.z = Math.sin(time * 0.002) * 0.22;
          manualCar.position.z = -Math.sin(time * 0.0017) * 0.22;
        }
      });
    }

    // Level 4: Autonomous Highway Network & Roaming Pods
    if (level >= 4) {
      // Grid lines glow patterns on road
      const gridLine = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.012, 0.04), this.mats.glowBlue);
      gridLine.position.set(0, 0.012, 0);
      group.add(gridLine);

      // Wireless charger pad
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.01, 16), this.mats.glowBlue);
      pad.position.set(0.2, 0.014, -0.2);
      group.add(pad);

      // Multiple AV Pods navigating
      const pod1 = this._createAVPodModel(0.13, 0x00f2fe);
      pod1.position.set(-0.2, 0.08, 0);
      
      const pod2 = this._createAVPodModel(0.13, 0x43e97b);
      pod2.position.set(0.2, 0.08, -0.2); // sitting on charger

      group.add(pod1, pod2);

      this.animatedObjects.push({
        update: (dt, time) => {
          pod1.position.z = Math.sin(time * 0.0025) * 0.25;
        }
      });
    }
  }

  // 6. Green Corridors Model Generator
  _buildGreen(group, level) {
    // Base grass detail
    if (level >= 1) {
      const grassDeck = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.01, 0.8), this.mats.grass);
      grassDeck.position.y = 0.005;
      group.add(grassDeck);

      // Simple wildflowers
      const f1 = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 6), this.mats.flowerPink);
      f1.position.set(-0.2, 0.03, -0.2);
      const f2 = f1.clone();
      f2.position.set(0.2, 0.03, 0.2);
      group.add(f1, f2);
    }

    // Level 2: Low-poly trees
    if (level === 2) {
      const t1 = this._createMiniTree(0.4);
      t1.position.set(-0.15, 0, -0.15);
      const t2 = this._createMiniTree(0.5);
      t2.position.set(0.15, 0, 0.15);
      group.add(t1, t2);
    }

    // Level 3: Lush Park Connector with benches
    if (level === 3) {
      const t1 = this._createMiniTree(0.5);
      t1.position.set(-0.25, 0, -0.25);
      const t2 = this._createMiniTree(0.65);
      t2.position.set(0.2, 0, -0.2);
      const t3 = this._createMiniTree(0.45);
      t3.position.set(-0.15, 0, 0.25);
      group.add(t1, t2, t3);

      // Small bench
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.03, 0.08), this.mats.wood);
      seat.position.set(0.1, 0.06, 0.15);
      const support = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.05, 0.06), this.mats.white);
      support.position.set(0.1, 0.025, 0.15);
      group.add(seat, support);
    }

    // Level 4: Elevated Wildlife Eco-Bridge
    if (level >= 4) {
      // Big green arched bridge crossing from one side to another
      const bridgeArchGeo = new THREE.BoxGeometry(0.8, 0.1, 0.8);
      const bridge = new THREE.Mesh(bridgeArchGeo, this.mats.grass);
      bridge.position.y = 0.55;
      group.add(bridge);

      // Support pillars
      const p1 = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.5, 8), this.mats.white);
      p1.position.set(-0.35, 0.25, 0);
      const p2 = p1.clone();
      p2.position.set(0.35, 0.25, 0);
      group.add(p1, p2);

      // Plant trees on the bridge deck
      const tree1 = this._createMiniTree(0.35);
      tree1.position.set(-0.2, 0.6, -0.15);
      const tree2 = this._createMiniTree(0.45);
      tree2.position.set(0.15, 0.6, 0.15);
      group.add(tree1, tree2);

      // Small waterfall falling off the edge of the bridge
      const waterfall = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.55), this.mats.water);
      waterfall.position.set(0.401, 0.275, 0);
      waterfall.rotation.y = Math.PI / 2;
      group.add(waterfall);

      this.animatedObjects.push({
        update: (dt, time) => {
          waterfall.scale.y = 1.0 + Math.sin(time * 0.01) * 0.05; // falling water flicker
        }
      });
    }
  }

  // 7. Smart Infrastructure Model Generator
  _buildSmart(group, level) {
    // Base tile
    const pavement = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.02, 0.8), this.mats.steel);
    pavement.position.y = 0.01;
    group.add(pavement);

    // Level 1: Traffic lights
    if (level === 1) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.55, 8), this.mats.darkSteel);
      pole.position.set(0, 0.275, 0);
      const lightBox = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.15, 0.06), this.mats.road);
      lightBox.position.set(0, 0.55, 0);
      const greenSignal = new THREE.Mesh(new THREE.SphereGeometry(0.015, 6, 6), this.mats.glowGreen);
      greenSignal.position.set(0, 0.5, 0.035);
      group.add(pole, lightBox, greenSignal);
    }

    // Level 2: Surveillance cameras / Traffic Sensors
    if (level === 2) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.65, 8), this.mats.darkSteel);
      pole.position.set(0, 0.325, 0);
      
      const sensorNode = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), this.mats.white);
      sensorNode.position.set(0, 0.65, 0);
      
      const cameraBox = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.1), this.mats.glowBlue);
      cameraBox.position.set(0, 0.65, 0.08);
      group.add(pole, sensorNode, cameraBox);

      this.animatedObjects.push({
        update: (dt, time) => {
          sensorNode.rotation.y = Math.sin(time * 0.001) * 0.8;
          cameraBox.rotation.y = Math.sin(time * 0.001) * 0.8;
        }
      });
    }

    // Level 3: Smart ERP 2.0 road gantries
    if (level === 3) {
      // Portal arch gantry
      const post1 = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.65, 8), this.mats.white);
      post1.position.set(-0.35, 0.325, 0);
      const post2 = post1.clone();
      post2.position.set(0.35, 0.325, 0);
      
      const beam = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.06, 0.06), this.mats.white);
      beam.position.set(0, 0.65, 0);
      group.add(post1, post2, beam);

      // Glowing screen display on the gantry
      const sign = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.05, 0.08), this.mats.glowBlue);
      sign.position.set(0, 0.65, 0.01);
      group.add(sign);
    }

    // Level 4: Digital Twin Center & Holographic Tower
    if (level >= 4) {
      // Main central server tower (futuristic style)
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.8, 12), this.mats.white);
      tower.position.set(0, 0.4, 0);
      group.add(tower);

      // Spinning radar dish on top
      const radar = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.02, 0.06, 12), this.mats.glowBlue);
      radar.position.set(0, 0.83, 0);
      radar.rotation.x = 0.4;
      group.add(radar);

      // Holographic glowing coordinate rings around tower
      const holoRing = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.02, 8, 24), this.mats.glowBlue);
      holoRing.rotation.x = Math.PI / 2;
      holoRing.position.y = 0.45;
      group.add(holoRing);

      this.animatedObjects.push({
        update: (dt, time) => {
          radar.rotation.y = time * 0.005;
          holoRing.position.y = 0.3 + Math.sin(time * 0.003) * 0.15;
          holoRing.rotation.z = time * 0.001;
        }
      });
    }
  }

  // 8. Car-Lite Districts Model Generator
  _buildCarLite(group, level) {
    // Level 1: Surface parking lot filled with 4 cars
    if (level === 1) {
      const lot = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.01, 0.8), this.mats.road);
      lot.position.y = 0.005;
      group.add(lot);

      // Lot stripe markings
      const lines = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.015, 0.02), this.mats.roadMarking);
      lines.position.set(0, 0.01, 0);
      group.add(lines);

      // Parked cars
      const c1 = this._createManualCarModel(0.16, 0xff7675);
      c1.position.set(-0.2, 0.07, -0.2);
      const c2 = this._createManualCarModel(0.16, 0x74b9ff);
      c2.position.set(-0.2, 0.07, 0.2);
      const c3 = this._createManualCarModel(0.16, 0xffbe76);
      c3.position.set(0.2, 0.07, -0.2);
      const c4 = this._createManualCarModel(0.16, 0x2ecc71);
      c4.position.set(0.2, 0.07, 0.2);
      group.add(c1, c2, c3, c4);
    }

    // Level 2: Reclaimed parking space and Multi-story green garage
    if (level === 2) {
      // Grass deck covering half of it
      const grassLot = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.012, 0.4), this.mats.grass);
      grassLot.position.set(0, 0.006, 0.2);
      group.add(grassLot);

      // Concrete parking garage building on other half
      const garage = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.35, 0.35), this.mats.grey);
      garage.position.set(0, 0.175, -0.2);
      group.add(garage);

      // Green ivy/plants on garage walls
      const ivy = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.2, 0.1), this.mats.leaves);
      ivy.position.set(0, 0.175, -0.1);
      group.add(ivy);

      // Small trees in park area
      const tree = this._createMiniTree(0.35);
      tree.position.set(-0.2, 0, 0.2);
      group.add(tree);
    }

    // Level 3: Completely pedestrianized public plaza
    if (level === 3) {
      // Tiled floor
      const tiled = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.015, 0.8), this.mats.white);
      tiled.position.y = 0.007;
      group.add(tiled);

      // Center water fountain
      const fountainBase = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.08, 12), this.mats.steel);
      fountainBase.position.set(0, 0.04, 0);
      const waterPlume = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), this.mats.water);
      waterPlume.position.set(0, 0.1, 0);
      group.add(fountainBase, waterPlume);

      // Cafe tables with sun umbrellas
      const table = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.12, 8), this.mats.white);
      table.position.set(-0.25, 0.06, -0.25);
      
      const umbrellaPole = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.3, 8), this.mats.darkSteel);
      umbrellaPole.position.set(-0.25, 0.15, -0.25);
      const umbrellaCone = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.1, 12), this.mats.glowBlue);
      umbrellaCone.position.set(-0.25, 0.3, -0.25);
      
      group.add(table, umbrellaPole, umbrellaCone);

      this.animatedObjects.push({
        update: (dt, time) => {
          waterPlume.scale.y = 1.0 + Math.sin(time * 0.02) * 0.15; // fountain water splash jitter
        }
      });
    }

    // Level 4: People Paradise & Underground Logistics Dome
    if (level >= 4) {
      // Large grass park deck
      const park = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.01, 0.8), this.mats.grass);
      park.position.y = 0.005;
      group.add(park);

      // Big high-tech eco community dome (glass)
      const domeGeo = new THREE.SphereGeometry(0.35, 16, 16, 0, Math.PI * 2, 0, Math.PI / 2);
      const dome = new THREE.Mesh(domeGeo, this.mats.glass);
      dome.scale.y = 1.25;
      dome.position.set(0, 0, 0.1);
      group.add(dome);

      // Solar tree models (glowing leaves)
      const solarTree = this._createSolarTree();
      solarTree.position.set(-0.25, 0.01, -0.25);
      group.add(solarTree);

      // Underground logistics portal tunnel
      const portal = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.15, 0.25), this.mats.grey);
      portal.position.set(0.25, 0.075, -0.25);
      const entry = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.1, 0.01), this.mats.road);
      entry.position.set(0.25, 0.07, -0.126);
      group.add(portal, entry);
    }
  }

  // ─── Procedural Shape Helpers ──────────────────────────────
  _createMiniTree(height = 0.5) {
    const tree = new THREE.Group();
    // Trunk
    const trunkGeo = new THREE.CylinderGeometry(0.03, 0.04, height * 0.3, 8);
    const trunk = new THREE.Mesh(trunkGeo, this.mats.wood);
    trunk.position.y = (height * 0.3) / 2;
    tree.add(trunk);

    // Leaves
    const leavesGeo = new THREE.ConeGeometry(height * 0.35, height * 0.8, 8);
    const foliage = new THREE.Mesh(leavesGeo, this.mats.leaves);
    foliage.position.y = height * 0.3 + (height * 0.8) / 2 - 0.05;
    tree.add(foliage);

    return tree;
  }

  _createSolarTree() {
    const tree = new THREE.Group();
    // Spiral white trunk
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.04, 0.35, 8), this.mats.white);
    trunk.position.y = 0.175;
    tree.add(trunk);

    // Glowing solar disc leaves
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.015, 12), this.mats.glowBlue);
    disc.position.y = 0.35;
    tree.add(disc);
    return tree;
  }

  _createBicycleModel(scale = 0.2) {
    const bike = new THREE.Group();
    bike.scale.set(scale, scale, scale);

    // Red frame
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.4, 0.04), this.mats.glowRed);
    frame.position.y = 0.2;
    frame.rotation.z = 0.5;
    bike.add(frame);

    // Wheels (thin black cylinders)
    const wheelGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.02, 8);
    const w1 = new THREE.Mesh(wheelGeo, this.mats.road);
    w1.rotation.x = Math.PI / 2;
    w1.position.set(-0.35, 0.18, 0);

    const w2 = w1.clone();
    w2.position.set(0.35, 0.18, 0);

    bike.add(w1, w2);
    return bike;
  }

  _createMRTCar(length = 0.4, glowColorHex = 0x00f2fe) {
    const car = new THREE.Group();
    
    // Train body (grey box)
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, length), this.mats.steel);
    body.position.y = 0.05;
    car.add(body);

    // Glowing side stripe window
    const windowMat = new THREE.MeshBasicMaterial({ color: glowColorHex });
    const sideGlowLeft = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.03, length - 0.06), windowMat);
    sideGlowLeft.position.set(-0.071, 0.05, 0);
    const sideGlowRight = sideGlowLeft.clone();
    sideGlowRight.position.set(0.071, 0.05, 0);
    car.add(sideGlowLeft, sideGlowRight);

    return car;
  }

  _createBusModel(length = 0.4, width = 0.15, height = 0.18, colorHex = 0x2ecc71, glowColorHex = null) {
    const bus = new THREE.Group();

    // Body
    const bodyMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.5 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(width, height, length), bodyMat);
    body.position.y = height / 2;
    bus.add(body);

    // Windows (glass slots)
    const windowGeo = new THREE.BoxGeometry(width + 0.01, 0.05, length - 0.08);
    const windows = new THREE.Mesh(windowGeo, this.mats.glass);
    windows.position.y = height - 0.05;
    bus.add(windows);

    // Wheels
    const wGeo = new THREE.CylinderGeometry(0.035, 0.035, 0.02, 8);
    const w1 = new THREE.Mesh(wGeo, this.mats.road);
    w1.rotation.z = Math.PI / 2;
    w1.position.set(-width / 2, 0, -length / 4);

    const w2 = w1.clone();
    w2.position.set(width / 2, 0, -length / 4);

    const w3 = w1.clone();
    w3.position.set(-width / 2, 0, length / 4);

    const w4 = w1.clone();
    w4.position.set(width / 2, 0, length / 4);

    bus.add(w1, w2, w3, w4);

    // Electric glow stripe
    if (glowColorHex) {
      const gMat = new THREE.MeshBasicMaterial({ color: glowColorHex });
      const glow = new THREE.Mesh(new THREE.BoxGeometry(width + 0.015, 0.015, length - 0.1), gMat);
      glow.position.y = height / 4;
      bus.add(glow);
    }

    return bus;
  }

  _createAVPodModel(radius = 0.14, colorHex = 0x00f2fe) {
    const pod = new THREE.Group();

    // Spherical pod body
    const bodyGeo = new THREE.SphereGeometry(radius, 12, 12);
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 });
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    body.scale.set(0.9, 0.8, 1.2); // stretch oval
    body.position.y = radius;
    pod.add(body);

    // Glass visor
    const visorGeo = new THREE.SphereGeometry(radius * 0.95, 8, 8, 0, Math.PI, 0.3, Math.PI * 0.5);
    const visor = new THREE.Mesh(visorGeo, this.mats.glass);
    visor.position.set(0, radius, 0.02);
    pod.add(visor);

    // Glowing chassis ring
    const ringGeo = new THREE.TorusGeometry(radius * 0.95, 0.015, 6, 16);
    const ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: colorHex }));
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.04;
    pod.add(ring);

    return pod;
  }

  _createManualCarModel(length = 0.3, colorHex = 0xff7675) {
    const car = new THREE.Group();

    // Body bottom
    const bMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.5 });
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.06, length), bMat);
    base.position.y = 0.04;
    car.add(base);

    // Cabin top
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.06, length * 0.6), this.mats.glass);
    cabin.position.set(0, 0.09, -length * 0.05);
    car.add(cabin);

    // Wheels
    const wGeo = new THREE.CylinderGeometry(0.025, 0.025, 0.015, 8);
    const w1 = new THREE.Mesh(wGeo, this.mats.road);
    w1.rotation.z = Math.PI / 2;
    w1.position.set(-0.065, 0.01, -length / 4);
    const w2 = w1.clone();
    w2.position.set(0.065, 0.01, -length / 4);
    const w3 = w1.clone();
    w3.position.set(-0.065, 0.01, length / 4);
    const w4 = w1.clone();
    w4.position.set(0.065, 0.01, length / 4);
    car.add(w1, w2, w3, w4);

    return car;
  }
}

// ─── Export to global namespace ────────────────────────────────
GS.IslandRenderer = IslandRenderer;
GS.CANVAS_W = CANVAS_W;
GS.CANVAS_H = CANVAS_H;
