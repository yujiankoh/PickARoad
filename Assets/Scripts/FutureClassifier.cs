using System.Collections.Generic;
using System.Linq;

namespace PickARoad
{
    /// <summary>
    /// Determines which of the 9 futures a finished game resolves to.
    ///
    /// Direct port of classify() in pick_a_road_simulator.py. Rules are
    /// checked TOP TO BOTTOM — first match wins. The order matters: the
    /// rarest / most specific futures come first, the catch-all (Stagnant)
    /// comes last.
    ///
    /// If you change a rule here, change the same rule in the Python
    /// classify() and re-run the simulator to verify all 720 orders still
    /// resolve cleanly.
    /// </summary>
    public static class FutureClassifier
    {
        /// <summary>
        /// Classify a finished game into a future name.
        /// </summary>
        /// <param name="levels">Final level (1..5) reached by each sector.</param>
        /// <param name="order">The order sectors were clicked (index 0 = first).</param>
        public static string Classify(Dictionary<string, int> levels, List<string> order)
        {
            // Position of each sector in the click order. 0 = clicked first.
            var pos = new Dictionary<string, int>();
            for (int i = 0; i < order.Count; i++) pos[order[i]] = i;

            int Lvl(string s) => levels.ContainsKey(s) ? levels[s] : GameConfig.FloorLevel;
            bool Early(string s) => pos.ContainsKey(s) && pos[s] <= 1;
            bool Last(string s)  => pos.ContainsKey(s) && pos[s] == 5;

            int minLevel = GameConfig.Sectors.Min(Lvl);
            int maxLevel = GameConfig.Sectors.Max(Lvl);

            // --- 1. Balanced Town: nobody starved, spread reasonably even ---
            if (minLevel >= GameConfig.Mid && (maxLevel - minLevel) <= 2)
                return "Balanced Town";

            // --- 2. Resilient City: Engineering + Environment high, Economy NOT high
            //         (the green-tech grid, not the money city), Engineering built first ---
            if (Lvl("Engineering") >= GameConfig.High
                && Lvl("Environment") >= GameConfig.High
                && Lvl("Economy") < GameConfig.High
                && pos.ContainsKey("Engineering") && pos.ContainsKey("Environment")
                && pos["Engineering"] < pos["Environment"])
                return "Resilient City";

            // --- 3. Divided City: Economy + Engineering early, Inclusivity dead last ---
            if (Early("Economy") && Early("Engineering") && Last("Inclusivity"))
                return "Divided City";

            // --- 4. Tech Metropolis: Engineering + Economy both grew high ---
            if (Lvl("Engineering") >= GameConfig.High && Lvl("Economy") >= GameConfig.High)
                return "Tech Metropolis";

            // --- 5. Car Kingdom: Economy + Network high, Environment starved ---
            if (Lvl("Economy") >= GameConfig.Mid
                && Lvl("Network") >= GameConfig.High
                && Lvl("Environment") <= 2)
                return "Car Kingdom";

            // --- 6. Garden City: Environment MAXED (Lv5) but Engineering NOT high (no grid) ---
            if (Lvl("Environment") >= 5 && Lvl("Engineering") < GameConfig.High)
                return "Garden City";

            // --- 7. Inclusive City: Inclusivity high, Streetscape decent ---
            if (Lvl("Inclusivity") >= GameConfig.High && Lvl("Streetscape") >= GameConfig.Mid)
                return "Inclusive City";

            // --- 8. People's Network: Network high, Economy low ---
            if (Lvl("Network") >= GameConfig.High && Lvl("Economy") <= 2)
                return "People's Network";

            // --- 9. Stagnant Town: catch-all. No coherent vision emerged. ---
            return "Stagnant Town";
        }
    }
}