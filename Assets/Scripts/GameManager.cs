using System;
using System.Collections.Generic;
using System.Linq;

namespace PickARoad
{
    /// <summary>
    /// Result of a single click: what was placed, and which sectors rose.
    /// </summary>
    public class ClickOutcome
    {
        public string PlacedSector;                 // the sector just clicked
        public int PlacedDestined;                  // its final destined level
        // sector name -> new displayed level, for every sector that ROSE this turn
        public Dictionary<string, int> RoseTo = new Dictionary<string, int>();
        public bool Valid = true;                   // false if click was ignored
    }

    /// <summary>
    /// Holds game state and the click-drain-level logic.
    ///
    /// Two level concepts now:
    ///  - DESTINED level: the final value the drain math produces. Used by
    ///    the classifier. This is the verified 720-order logic, untouched.
    ///  - DISPLAYED level: starts at 1 when a sector is placed, climbs +1
    ///    per later click, capped at its destined level. Purely visual.
    /// </summary>
    public class GameManager
    {
        // Internal float pools — match the simulator's float arithmetic exactly.
        private Dictionary<string, float> poolsF;

        // Public int view of the pools, for UI display (rounded down).
        public Dictionary<string, int> Pools
        {
            get
            {
                var view = new Dictionary<string, int>();
                foreach (var kv in poolsF) view[kv.Key] = (int)Math.Floor(kv.Value);
                return view;
            }
        }

        // Final destined level for each placed sector (drives the classifier).
        public Dictionary<string, int> Destined { get; private set; }

        // Current displayed level for each placed sector (drives the UI).
        public Dictionary<string, int> Displayed { get; private set; }

        public List<string> Order { get; private set; }
        public HashSet<string> Remaining { get; private set; }
        public bool IsFinished => Order.Count == GameConfig.Sectors.Length;

        public GameManager() { ResetGame(); }

        public void ResetGame()
        {
            poolsF = new Dictionary<string, float>();
            foreach (var kv in GameConfig.PoolsStart) poolsF[kv.Key] = kv.Value;
            Destined = new Dictionary<string, int>();
            Displayed = new Dictionary<string, int>();
            Order = new List<string>();
            Remaining = new HashSet<string>(GameConfig.Sectors);
        }

        /// <summary>
        /// Process a click. Places the sector at displayed level 1, computes
        /// its destined level via the drain math, then bumps every
        /// already-placed sector +1 toward its own destined cap.
        /// Returns a ClickOutcome describing what changed.
        /// </summary>
        public ClickOutcome ClickSector(string sector)
        {
            var outcome = new ClickOutcome { PlacedSector = sector };

            if (IsFinished || !Remaining.Contains(sector))
            {
                outcome.Valid = false;
                return outcome;
            }

            // --- Bump existing placed sectors FIRST (before adding the new one).
            //     Each qualifying climb drips resources back into the pools. ---
            foreach (var s in Order)
            {
                if (Displayed[s] < Destined[s])
                {
                    Displayed[s] += 1;
                    Pay(s, Displayed[s]);          // drip if this level >= threshold
                    outcome.RoseTo[s] = Displayed[s];
                }
            }

            // --- Compute the destined level for the newly clicked sector ---
            var want = GameConfig.SectorCost[sector];
            float fill = 1f;
            foreach (var kv in want)
            {
                if (kv.Value <= 0) continue;
                float ratio = Math.Min(1f, poolsF[kv.Key] / kv.Value);
                if (ratio < fill) fill = ratio;
            }
            foreach (var kv in want)
            {
                float take = Math.Min(poolsF[kv.Key], kv.Value * fill);
                poolsF[kv.Key] -= take;
            }
            int range = GameConfig.MaxLevel - GameConfig.FloorLevel;
            int destined = GameConfig.FloorLevel + (int)Math.Round(fill * range);
            destined = Math.Max(GameConfig.FloorLevel, Math.Min(GameConfig.MaxLevel, destined));

            // --- Place the new sector at the floor level (no popup for it) ---
            Destined[sector] = destined;
            Displayed[sector] = GameConfig.FloorLevel;
            Pay(sector, GameConfig.FloorLevel);     // floor may already meet a threshold
            Order.Add(sector);
            Remaining.Remove(sector);

            outcome.PlacedDestined = destined;

            // If this was the final pick, run the end-bonus rescue and fold
            // any resulting climbs into this click's outcome so the UI animates them.
            if (IsFinished)
            {
                var bonusRises = ApplyEndBonus();
                foreach (var kv in bonusRises)
                    outcome.RoseTo[kv.Key] = kv.Value;
            }

            return outcome;
        }

        /// <summary>
        /// After all six picks, rescue stranded last picks. The last-clicked
        /// sector (then the 2nd-last, if resources remain) can climb up to +2
        /// if its PRIMARY resource still has enough left. Mirrors the simulator.
        /// Returns sector -> new displayed level for any sector that rose.
        /// </summary>
        private Dictionary<string, int> ApplyEndBonus()
        {
            var rises = new Dictionary<string, int>();
            if (Order.Count < 2) return rises;

            string[] candidates = { Order[Order.Count - 1], Order[Order.Count - 2] };
            foreach (var sec in candidates)
            {
                int cur = Destined[sec];
                if (cur >= 3) continue;   // already decent, skip

                string res = PrimaryResource(sec);
                float avail = poolsF[res];

                int target = cur;
                if (avail >= GameConfig.BonusTo3) target = Math.Min(cur + 2, GameConfig.MaxLevel);
                else if (avail >= GameConfig.BonusTo2) target = Math.Min(cur + 1, GameConfig.MaxLevel);

                int bumps = target - cur;
                if (bumps > 0)
                {
                    poolsF[res] -= GameConfig.BonusCost * bumps;
                    Destined[sec] = target;
                    // The sector's displayed level should now climb to its new destined.
                    // We record the new displayed target; GameController animates the rise.
                    Displayed[sec] = target;
                    rises[sec] = target;
                }
            }
            return rises;
        }

        /// <summary>The resource a sector costs the most of.</summary>
        private string PrimaryResource(string sector)
        {
            var cost = GameConfig.SectorCost[sector];
            string best = null; int bestAmt = -1;
            foreach (var kv in cost)
                if (kv.Value > bestAmt) { bestAmt = kv.Value; best = kv.Key; }
            return best;
        }

        /// <summary>
        /// If a sector has reached (or passed) its feedback threshold, add the
        /// drip for the level it just climbed to. Capped at PoolCap.
        /// </summary>
        private void Pay(string sector, int climbedTo)
        {
            if (!GameConfig.SectorFeedback.TryGetValue(sector, out var fb)) return;
            if (climbedTo < fb.Threshold) return;
            if (!fb.Drip.TryGetValue(climbedTo, out int amount)) return;

            poolsF[fb.Resource] = Math.Min(GameConfig.PoolCap, poolsF[fb.Resource] + amount);
        }

        // Classifier uses DESTINED levels — the verified logic is unchanged.
        public string GetFinalFuture()
        {
            if (!IsFinished) return null;
            return FutureClassifier.Classify(Destined, Order);
        }

        public string GetTrendingFuture()
        {
            if (Order.Count == 0) return null;
            var projected = new Dictionary<string, int>(Destined);
            var projOrder = new List<string>(Order);
            foreach (var s in GameConfig.Sectors)
            {
                if (!projected.ContainsKey(s))
                {
                    projected[s] = GameConfig.FloorLevel;
                    projOrder.Add(s);
                }
            }
            return FutureClassifier.Classify(projected, projOrder);
        }
    }
}