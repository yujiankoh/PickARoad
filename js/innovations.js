/**
 * innovations.js — Data definitions for all 8 transport innovations
 * Grow Singapore 2050
 * 
 * Each innovation has 4 evolution levels. The level achieved depends on
 * which innovations were placed BEFORE it (the interaction matrix).
 */
window.GS = window.GS || {};

// ─── Innovation IDs ────────────────────────────────────────────
const IDS = {
  WALKWAYS: 'walkways',
  CYCLING: 'cycling',
  MRT: 'mrt',
  BUS: 'bus',
  AV: 'av',
  GREEN: 'green',
  SMART: 'smart',
  CARLITE: 'carlite'
};

// ─── Innovation Definitions ────────────────────────────────────
const INNOVATIONS = [
  {
    id: IDS.WALKWAYS,
    name: 'Sheltered Walkways',
    icon: '🚶',
    shortName: 'Walk',
    color: '#FF9800',
    colorLight: '#FFE0B2',
    colorDark: '#E65100',
    description: 'Covered walkways connecting HDB blocks, malls, and MRT stations with vertical gardens.',
    ltaTheme: 'Walk',
    levels: [
      { name: 'Dirt Paths', desc: 'Basic unpaved footpaths between buildings.' },
      { name: 'Paved Walkways', desc: 'Concrete paths with basic shelter at bus stops.' },
      { name: 'Covered Links', desc: 'Sheltered walkways connecting key locations.' },
      { name: 'Sky Gardens', desc: 'Elevated green corridors with gardens, shade, and cooling mist.' }
    ],
    // Position on the isometric island (grid coords)
    gridX: 2,
    gridY: 6,
    zoneRadius: 2
  },
  {
    id: IDS.CYCLING,
    name: 'Cycling Network',
    icon: '🚲',
    shortName: 'Cycle',
    color: '#F44336',
    colorLight: '#FFCDD2',
    colorDark: '#B71C1C',
    description: '1,300km of cycling paths with bike-sharing docks and separated lanes.',
    ltaTheme: 'Cycle',
    levels: [
      { name: 'Shared Sidewalks', desc: 'Cyclists share paths with pedestrians.' },
      { name: 'Painted Lanes', desc: 'Red-marked cycling lanes on roads.' },
      { name: 'Protected Network', desc: 'Separated cycling paths with dedicated bridges.' },
      { name: 'Cycling Superhighway', desc: 'Grade-separated cycling expressways with smart docks at every block.' }
    ],
    gridX: 3,
    gridY: 4,
    zoneRadius: 2
  },
  {
    id: IDS.MRT,
    name: 'MRT Expansion',
    icon: '🚇',
    shortName: 'MRT',
    color: '#9C27B0',
    colorLight: '#E1BEE7',
    colorDark: '#4A148C',
    description: 'Cross Island Line, Jurong Region Line — the backbone of public transport.',
    ltaTheme: 'Ride',
    levels: [
      { name: 'Bus-Only Routes', desc: 'Express bus services along planned corridors.' },
      { name: 'Under Construction', desc: 'TBMs boring tunnels, stations being excavated.' },
      { name: 'Basic Rail', desc: 'New MRT lines operational with basic stations.' },
      { name: 'Integrated Hub', desc: 'Seamless multi-modal stations with underground malls and direct connections.' }
    ],
    gridX: 7,
    gridY: 5,
    zoneRadius: 2.5
  },
  {
    id: IDS.BUS,
    name: 'Smart Bus Network',
    icon: '🚌',
    shortName: 'Bus',
    color: '#4CAF50',
    colorLight: '#C8E6C9',
    colorDark: '#1B5E20',
    description: 'Electric autonomous buses with dynamic routing and smart shelters.',
    ltaTheme: 'Ride',
    levels: [
      { name: 'Diesel Fleet', desc: 'Old diesel buses with fixed schedules.' },
      { name: 'Electric Buses', desc: 'Clean electric fleet with USB charging.' },
      { name: 'Smart Routing', desc: 'AI-optimized routes that adapt to demand.' },
      { name: 'Autonomous Fleet', desc: 'Self-driving electric buses with on-demand micro-routes.' }
    ],
    gridX: 7,
    gridY: 2,
    zoneRadius: 2
  },
  {
    id: IDS.AV,
    name: 'Autonomous Vehicles',
    icon: '🤖',
    shortName: 'AV',
    color: '#00BCD4',
    colorLight: '#B2EBF2',
    colorDark: '#006064',
    description: 'Self-driving pods, robo-taxis, and AV shuttles for last-mile connectivity.',
    ltaTheme: 'Innovation',
    levels: [
      { name: 'Test Zone', desc: 'Coned-off test area with a single slow-moving AV.' },
      { name: 'Pilot Routes', desc: 'AVs on fixed routes in controlled zones.' },
      { name: 'Mixed Traffic', desc: 'AVs sharing roads with regular vehicles.' },
      { name: 'AV Everywhere', desc: 'Seamless robo-taxi network, shared AV pods replacing private cars.' }
    ],
    gridX: 6,
    gridY: 0,
    zoneRadius: 2
  },
  {
    id: IDS.GREEN,
    name: 'Green Corridors',
    icon: '🌿',
    shortName: 'Green',
    color: '#8BC34A',
    colorLight: '#DCEDC8',
    colorDark: '#33691E',
    description: 'Park connectors as transport arteries — Rail Corridor, elevated nature bridges.',
    ltaTheme: 'Sustainability',
    levels: [
      { name: 'Vacant Land', desc: 'Abandoned rail lines and empty grass patches.' },
      { name: 'Park Connector', desc: 'Basic gravel paths with some trees.' },
      { name: 'Green Artery', desc: 'Lush park connectors with rest stops and biodiversity.' },
      { name: 'Living Network', desc: 'Elevated eco-bridges, wildlife corridors doubling as walking/cycling routes.' }
    ],
    gridX: 1,
    gridY: 3,
    zoneRadius: 2
  },
  {
    id: IDS.SMART,
    name: 'Smart Infrastructure',
    icon: '🏗️',
    shortName: 'Smart',
    color: '#3F51B5',
    colorLight: '#C5CAE9',
    colorDark: '#1A237E',
    description: 'Sensors, cameras, AI traffic management, and ERP 2.0 — the nervous system.',
    ltaTheme: 'Smart Nation',
    levels: [
      { name: 'Manual Traffic', desc: 'Traffic policemen and analog signals.' },
      { name: 'Basic Sensors', desc: 'Traffic cameras and loop detectors.' },
      { name: 'Connected Grid', desc: 'IoT sensors, real-time traffic management AI.' },
      { name: 'Digital Twin', desc: 'Full city digital twin, predictive AI, dynamic pricing, zero congestion.' }
    ],
    gridX: 4,
    gridY: 1,
    zoneRadius: 2
  },
  {
    id: IDS.CARLITE,
    name: 'Car-Lite Districts',
    icon: '🏘️',
    shortName: 'Car-Lite',
    color: '#795548',
    colorLight: '#D7CCC8',
    colorDark: '#3E2723',
    description: 'Tengah-style car-free town centres with underground parking and people-first spaces.',
    ltaTheme: 'Car-Lite',
    levels: [
      { name: 'Car-Dominated', desc: 'Wide roads, surface car parks, little pedestrian space.' },
      { name: 'Parking Reform', desc: 'Surface lots converted to parks, underground parking built.' },
      { name: 'Car-Free Zones', desc: 'Town centre streets closed to cars, replaced with plazas.' },
      { name: 'People Paradise', desc: 'Fully car-free district with underground logistics, rooftop gardens, community spaces.' }
    ],
    gridX: 5,
    gridY: 7,
    zoneRadius: 2
  }
];

// ─── Interaction Matrix ────────────────────────────────────────
// How placing innovation B is affected by innovation A already being placed.
// Key: `${A_id}->${B_id}` = modifier to B's level when A was placed before B
// Also includes reverse effect: how B being placed affects already-placed A
//
// Positive = synergy (boost), Negative = conflict (penalty)
const INTERACTIONS = {
  // Walkways interactions
  'walkways->cycling':    { modB: +1, modA: +1, desc: 'Walkways provide safe routes that cyclists can share!' },
  'walkways->mrt':        { modB: +1, modA: 0,  desc: 'Walkways connect neighborhoods to MRT stations.' },
  'walkways->green':      { modB: +1, modA: +1, desc: 'Walkways merge with green corridors beautifully!' },
  'walkways->carlite':    { modB: +1, modA: 0,  desc: 'Walkways make car-lite living practical.' },

  // Cycling interactions  
  'cycling->mrt':         { modB: +1, modA: 0,  desc: 'Cycling paths feed into MRT stations — perfect first/last mile!' },
  'cycling->bus':         { modB: 0,  modA: 0,  desc: 'Cycling and buses coexist on separate lanes.' },
  'cycling->green':       { modB: +1, modA: +1, desc: 'Green corridors become cycling highways!' },
  'cycling->carlite':     { modB: +1, modA: 0,  desc: 'Cycling makes car-lite districts viable.' },

  // MRT interactions
  'mrt->bus':             { modB: +1, modA: 0,  desc: 'Buses become feeder services to MRT — efficient integration!' },
  'mrt->av':              { modB: +1, modA: 0,  desc: 'AVs provide last-mile connection from MRT stations.' },
  'mrt->carlite':         { modB: +1, modA: +1, desc: 'MRT makes car-lite living easy — no need for cars!' },

  // Bus interactions
  'bus->mrt':             { modB: 0,  modA: +1, desc: 'Bus network supports MRT feeder routes.' },
  'bus->av':              { modB: +1, modA: 0,  desc: 'Bus infrastructure provides routes for AVs.' },
  'bus->carlite':         { modB: +1, modA: 0,  desc: 'Bus network enables car-lite living.' },

  // AV interactions
  'av->smart':            { modB: -1, modA: 0,  desc: 'AVs without smart infrastructure struggle to navigate safely!' },
  'av->carlite':          { modB: +1, modA: 0,  desc: 'AVs replace private cars in car-lite districts.' },

  // Green interactions
  'green->walkways':      { modB: +1, modA: +1, desc: 'Green corridors enhance walkway networks!' },
  'green->cycling':       { modB: +1, modA: +1, desc: 'Green corridors are perfect for cycling!' },
  'green->carlite':       { modB: +1, modA: 0,  desc: 'Green spaces make car-lite districts liveable.' },

  // Smart Infrastructure interactions
  'smart->mrt':           { modB: +1, modA: 0,  desc: 'Smart sensors enable predictive train scheduling.' },
  'smart->bus':           { modB: +1, modA: 0,  desc: 'AI optimizes bus routes dynamically!' },
  'smart->av':            { modB: +2, modA: 0,  desc: 'Smart infrastructure is essential — AVs can navigate perfectly!' },
  'smart->cycling':       { modB: +1, modA: 0,  desc: 'Smart traffic lights give cyclists priority!' },
  'smart->carlite':       { modB: +1, modA: 0,  desc: 'Smart systems manage car-lite districts efficiently.' },

  // Car-Lite interactions (placed early = more space for everything)
  'carlite->walkways':    { modB: +1, modA: +1, desc: 'Car-free streets become walking boulevards!' },
  'carlite->cycling':     { modB: +1, modA: +1, desc: 'Road space reclaimed for cycling!' },
  'carlite->green':       { modB: +1, modA: +1, desc: 'Car parks become parks and gardens!' },
};

// ─── Optimal Order (Secret Solution) ──────────────────────────
// This order maximizes total levels across all innovations
const OPTIMAL_ORDER = [
  IDS.WALKWAYS,   // 1st: Foundation — make walking pleasant
  IDS.GREEN,      // 2nd: Green corridors enhance walkways
  IDS.CYCLING,    // 3rd: Cycling builds on walkable, green paths
  IDS.SMART,      // 4th: Smart sensors prepare for vehicles
  IDS.MRT,        // 5th: Rail backbone with smart scheduling
  IDS.BUS,        // 6th: Buses as feeder services with AI routing
  IDS.AV,         // 7th: AVs leverage the full smart network
  IDS.CARLITE     // 8th: Everything's ready — go car-free!
];

// ─── Ending Thresholds ────────────────────────────────────────
// Max possible score: each innovation level 4 = 32 total
const ENDINGS = {
  PERFECT: { minScore: 30, title: 'Walk-Cycle-Ride Utopia! 🌟', 
    message: 'Singapore 2050 is a sustainable transport paradise! Every system works in harmony. People walk through sky gardens, cycle on green highways, and ride seamless MRT-AV networks. Cars are a distant memory.' },
  GREAT: { minScore: 25, title: 'Almost Perfect! 🌤️',
    message: 'Singapore 2050 has an excellent transport network! A few systems could work better together, but overall, the city is well-connected and sustainable.' },
  GOOD: { minScore: 20, title: 'Good Progress 👍',
    message: 'Singapore 2050 has made good progress, but some transport systems don\'t connect well. There\'s room for improvement in how different modes integrate.' },
  POOR: { minScore: 15, title: 'Needs Improvement ⚠️',
    message: 'Singapore 2050\'s transport network has some serious gaps. Systems were built without considering how they interact. Some areas are well-served, others are not.' },
  BAD: { minScore: 0, title: 'Transport Chaos! 🚨',
    message: 'Without proper planning, Singapore 2050\'s transport is fragmented. Congestion is back, AVs crash without smart infrastructure, and people are stuck in traffic. Try a different order!' }
};

// ─── Helper Functions ──────────────────────────────────────────

/**
 * Calculate the level an innovation reaches when placed, given what's already been placed.
 * @param {string} innovationId - The innovation being placed
 * @param {string[]} alreadyPlaced - Array of innovation IDs already on the island
 * @returns {{ level: number, interactions: Array<{with: string, mod: number, desc: string}>, retroBoosts: Array<{target: string, mod: number, desc: string}> }}
 */
function calculatePlacement(innovationId, alreadyPlaced) {
  let level = 1; // Base level
  const interactions = [];
  const retroBoosts = [];

  // Check interactions with each already-placed innovation
  for (const placedId of alreadyPlaced) {
    const key = `${placedId}->${innovationId}`;
    if (INTERACTIONS[key]) {
      const interaction = INTERACTIONS[key];
      if (interaction.modB !== 0) {
        level += interaction.modB;
        interactions.push({
          with: placedId,
          mod: interaction.modB,
          desc: interaction.desc
        });
      }
      // Retro-boost: placing this innovation boosts the already-placed one
      if (interaction.modA !== 0) {
        retroBoosts.push({
          target: placedId,
          mod: interaction.modA,
          desc: interaction.desc
        });
      }
    }

    // Also check reverse interactions (e.g., if this innovation being placed after X has an effect)
    const reverseKey = `${innovationId}->${placedId}`;
    // Reverse key handled differently — it's about if innovationId was placed BEFORE placedId
    // We don't use this since order is fixed. The matrix is read as "A placed before B"
  }

  // Clamp level between 1 and 4
  level = Math.max(1, Math.min(4, level));

  return { level, interactions, retroBoosts };
}

/**
 * Calculate the total score for a given placement order.
 * @param {string[]} order - Array of 8 innovation IDs in placement order
 * @returns {{ totalScore: number, levels: Object<string, number>, ending: Object }}
 */
function calculateScore(order) {
  const levels = {};
  const placed = [];

  for (const id of order) {
    const result = calculatePlacement(id, placed);
    levels[id] = result.level;

    // Apply retro-boosts
    for (const boost of result.retroBoosts) {
      levels[boost.target] = Math.max(1, Math.min(4, levels[boost.target] + boost.mod));
    }

    placed.push(id);
  }

  const totalScore = Object.values(levels).reduce((sum, l) => sum + l, 0);

  // Determine ending
  let ending = ENDINGS.BAD;
  for (const [key, end] of Object.entries(ENDINGS)) {
    if (totalScore >= end.minScore) {
      ending = end;
      break;
    }
  }

  return { totalScore, levels, ending };
}

/**
 * Get innovation definition by ID.
 */
function getInnovation(id) {
  return INNOVATIONS.find(i => i.id === id);
}

// ─── Export to global namespace ────────────────────────────────
GS.IDS = IDS;
GS.INNOVATIONS = INNOVATIONS;
GS.INTERACTIONS = INTERACTIONS;
GS.OPTIMAL_ORDER = OPTIMAL_ORDER;
GS.ENDINGS = ENDINGS;
GS.calculatePlacement = calculatePlacement;
GS.calculateScore = calculateScore;
GS.getInnovation = getInnovation;
