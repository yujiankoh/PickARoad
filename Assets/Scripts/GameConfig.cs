using System.Collections.Generic;

namespace PickARoad
{
    /// <summary>
    /// Holds the name and flavor text for a single sector level.
    /// e.g. LevelName="Manufacturing", Body="Factories and assembly..."
    /// </summary>
    public class LevelInfo
    {
        public string LevelName;
        public string Body;
        public LevelInfo(string levelName, string body)
        {
            LevelName = levelName;
            Body = body;
        }
    }

    /// <summary>
    /// Resource feedback for one sector: which pool it pays into, the level
    /// it must reach before paying anything (Threshold), and how much it
    /// drips per level (Drip[level] = amount paid when it climbs TO that level).
    /// </summary>
    public class FeedbackInfo
    {
        public int Threshold;
        public string Resource;
        public Dictionary<int, int> Drip;
        public FeedbackInfo(int threshold, string resource, Dictionary<int, int> drip)
        {
            Threshold = threshold;
            Resource = resource;
            Drip = drip;
        }
    }

    /// <summary>
    /// All tunable game constants and descriptive text.
    /// </summary>
    public static class GameConfig
    {
        public static readonly string[] Sectors = new[]
        {
            "Economy", "Engineering", "Environment",
            "Inclusivity", "Network", "Streetscape"
        };

        public static readonly Dictionary<string, int> PoolsStart = new Dictionary<string, int>
        {
            { "Funds",      100 },
            { "Land",       100 },
            { "Acceptance", 100 }
        };

        public static readonly Dictionary<string, Dictionary<string, int>> SectorCost =
            new Dictionary<string, Dictionary<string, int>>
        {
            { "Economy",     new Dictionary<string, int> { { "Funds", 55 }, { "Land", 20 }, { "Acceptance",  5 } } },
            { "Engineering", new Dictionary<string, int> { { "Funds", 60 }, { "Land",  5 }, { "Acceptance",  5 } } },
            { "Environment", new Dictionary<string, int> { { "Funds", 15 }, { "Land", 55 }, { "Acceptance",  5 } } },
            { "Inclusivity", new Dictionary<string, int> { { "Funds", 30 }, { "Land",  5 }, { "Acceptance", 45 } } },
            { "Network",     new Dictionary<string, int> { { "Funds", 20 }, { "Land", 40 }, { "Acceptance", 40 } } },
            { "Streetscape", new Dictionary<string, int> { { "Funds", 15 }, { "Land", 35 }, { "Acceptance", 35 } } }
        };

        // Resource feedback: each sector pays back as it climbs past its threshold.
        public static readonly Dictionary<string, FeedbackInfo> SectorFeedback =
            new Dictionary<string, FeedbackInfo>
        {
            { "Economy",     new FeedbackInfo(3, "Funds",      new Dictionary<int,int> { {3,12}, {4,20}, {5,30} }) },
            { "Engineering", new FeedbackInfo(4, "Funds",      new Dictionary<int,int> {         {4,12}, {5,20} }) },
            { "Environment", new FeedbackInfo(4, "Acceptance", new Dictionary<int,int> {         {4, 8}, {5,14} }) },
            { "Inclusivity", new FeedbackInfo(3, "Acceptance", new Dictionary<int,int> { {3,10}, {4,16}, {5,24} }) },
            { "Network",     new FeedbackInfo(4, "Acceptance", new Dictionary<int,int> {         {4, 8}, {5,14} }) },
            { "Streetscape", new FeedbackInfo(4, "Acceptance", new Dictionary<int,int> {         {4, 6}, {5,12} }) }
        };

        // Pools cannot exceed this (prevents runaway feedback spirals).
        public const int PoolCap = 150;

        // Shown on hover BEFORE a sector is clicked (the "not yet built" state).
        public static readonly Dictionary<string, string> SectorUnbuilt =
            new Dictionary<string, string>
        {
            { "Economy",     "Economy (Not yet built)\nFunding and jobs that pay for transport.\nGrows from local trade to a global hub.\nCosts: Funds, Land." },
            { "Engineering", "Engineering (Not yet built)\nThe level of transport technology.\nGrows from basic engineering to autonomous systems.\nCosts: Funds." },
            { "Environment", "Environment (Not yet built)\nGreenery and sustainability.\nGrows from simple greenery to a green-energy grid.\nCosts: Land." },
            { "Inclusivity", "Inclusivity (Not yet built)\nAccess for every commuter.\nGrows from basic access to universal design.\nCosts: Funds, Acceptance." },
            { "Network",     "Network (Not yet built)\nThe modes that move people.\nGrows from roads to Walk-Cycle-Ride.\nCosts: Land, Acceptance." },
            { "Streetscape", "Streetscape (Not yet built)\nShared public spaces and paths.\nGrows from shared paths to seamless first/last-mile links.\nCosts: Land, Acceptance." }
        };

        // Per-level name + body for each sector. Index 0 = Level 1, ... index 4 = Level 5.
        // Grounded in the LTA-based level ladder from the design.
        public static readonly Dictionary<string, LevelInfo[]> SectorLevels =
            new Dictionary<string, LevelInfo[]>
        {
            { "Economy", new[] {
                new LevelInfo("Local Trade",   "Small local markets and shophouses. Goods move short distances; the transport network only needs to serve neighbourhood trade."),
                new LevelInfo("Manufacturing", "Factories and assembly plants appear. Freight and worker commutes grow, putting the first real load on roads and rail."),
                new LevelInfo("Port Hub",      "A busy seaport handles regional cargo. Heavy goods traffic demands strong road and rail links to the waterfront."),
                new LevelInfo("Regional MNC",  "Multinational firms set up regional HQs. White-collar commuting surges and the city draws talent from across the region."),
                new LevelInfo("Global Node",   "A world-class economic hub. Constant flows of people and goods make seamless, high-capacity transport essential.")
            }},
            { "Engineering", new[] {
                new LevelInfo("Basic",       "Simple roads and manual systems. Transport relies on basic civil engineering and human operation."),
                new LevelInfo("Steam / Rail","Early rail and steam power arrive. Mechanised transport moves more people over longer distances."),
                new LevelInfo("MRT Tech",    "Modern metro engineering: signalling, tunnelling, electrified rail. High-capacity mass transit becomes possible."),
                new LevelInfo("Automated",   "Automated trains and smart controls. Systems run with minimal human input and tighter, safer headways."),
                new LevelInfo("Autonomous",  "Fully autonomous mobility. Self-driving fleets and intelligent networks coordinate the whole system.")
            }},
            { "Environment", new[] {
                new LevelInfo("Greenery",       "Roadside trees and basic planting. A first layer of green softens the built environment."),
                new LevelInfo("Nature Parks",   "Dedicated parks and green corridors. Residents gain real green space, but it competes with land for transport."),
                new LevelInfo("Garden City",    "Greenery woven throughout the city. The classic Garden City vision: lush streets and connected parks."),
                new LevelInfo("City in Nature", "Nature reclaims the city fabric. Buildings and transport are designed around ecology, not the reverse."),
                new LevelInfo("Green Grid",     "A green-energy grid powers transport sustainably. Clean energy and nature are fully integrated (needs strong Engineering).")
            }},
            { "Inclusivity", new[] {
                new LevelInfo("Basic Access",     "Step-free entry at a few key points. The bare minimum for getting around."),
                new LevelInfo("Barrier-Free",     "Ramps and lifts across stations. Wheelchair users and parents with prams can move more freely."),
                new LevelInfo("Tactile / Braille","Tactile paving and Braille wayfinding. Visually impaired commuters can navigate independently."),
                new LevelInfo("Priority Spaces",  "Wheelchair bays, priority seating, and reserved areas built into every vehicle and platform."),
                new LevelInfo("Universal Design",  "Transport for All: every journey works for every body, by default, with no special arrangements needed.")
            }},
            { "Network", new[] {
                new LevelInfo("Roads",         "Cars and basic roads. Flexible but the least space-efficient way to move people."),
                new LevelInfo("Buses",         "Public bus services. Many more people move per lane than by car alone."),
                new LevelInfo("MRT Lines",     "High-capacity rail. Mass rapid transit carries the bulk of commuters quickly across the island."),
                new LevelInfo("Cycling / Active","Dedicated cycling and active-mobility lanes. Short trips shift off motor vehicles (costs Acceptance — space from cars)."),
                new LevelInfo("Walk-Cycle-Ride","A seamless Walk-Cycle-Ride network. Walking, cycling and transit combine into one integrated system.")
            }},
            { "Streetscape", new[] {
                new LevelInfo("Shared Paths",        "Pedestrians and cyclists share the same paths. Simple, but conflicts arise as numbers grow."),
                new LevelInfo("Separated Paths",     "Dedicated lanes separate walkers and cyclists. Safer, but it eats into road width (costs Acceptance)."),
                new LevelInfo("Pedestrian-Priority", "Streets designed around people first. Slower traffic, wider footpaths, calmer neighbourhoods."),
                new LevelInfo("Station-as-PLACE",    "Stations become destinations: shops, greenery, and gathering spaces, not just transit points."),
                new LevelInfo("Seamless First/Last", "A seamless first-and-last-mile network. Every journey connects smoothly from door to destination.")
            }}
        };

        public const int MaxLevel = 5;
        public const int FloorLevel = 1;   // every sector starts at Lv1
        public const int High = 4;
        public const int Mid = 3;

        // End-bonus: rescue stranded last picks using leftover resources.
        public const int BonusTo2 = 8;     // primary resource >= this -> climb +1 (to Lv2)
        public const int BonusTo3 = 30;    // primary resource >= this -> climb +2 (to Lv3)
        public const int BonusCost = 10;   // primary resource spent per level bumped

        /// <summary>
        /// Build the hover text for a sector given its current displayed level.
        /// level == 0 (or not yet built) returns the "not yet built" text.
        /// </summary>
        public static string BuildHoverText(string sector, int displayedLevel)
        {
            if (displayedLevel < 1)
                return SectorUnbuilt.TryGetValue(sector, out var u) ? u : sector;

            if (!SectorLevels.TryGetValue(sector, out var levels))
                return sector;

            int idx = displayedLevel - 1;
            if (idx < 0) idx = 0;
            if (idx >= levels.Length) idx = levels.Length - 1;

            LevelInfo info = levels[idx];
            return $"{sector} ({info.LevelName}) - Lvl {displayedLevel}\n{info.Body}";
        }
    }
}