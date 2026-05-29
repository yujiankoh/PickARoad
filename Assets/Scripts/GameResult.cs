using System.Collections.Generic;

namespace PickARoad
{
    /// <summary>
    /// Carries the result of a finished game from the Main scene to the
    /// Ending scene.
    ///
    /// Scenes don't share memory — when Main unloads, its objects are
    /// destroyed. But STATIC data lives for the whole run of the program,
    /// independent of any scene. So we stash the result here just before
    /// loading Ending, and read it back once Ending has loaded.
    ///
    /// This is the simplest of several ways to pass data between scenes.
    /// It's perfect for a prototype. (Other approaches: DontDestroyOnLoad
    /// objects, ScriptableObjects, save files — overkill for us right now.)
    /// </summary>
    public static class GameResult
    {
        // The future the player reached, e.g. "Tech Metropolis".
        public static string Future = "";

        // The order sectors were clicked, e.g. ["Economy", "Network", ...].
        public static List<string> Order = new List<string>();

        // The final level each sector reached.
        public static Dictionary<string, int> Levels = new Dictionary<string, int>();

        /// <summary>Store a finished game's result before loading Ending.</summary>
        public static void Store(string future, List<string> order, Dictionary<string, int> levels)
        {
            Future = future;
            Order = new List<string>(order);
            Levels = new Dictionary<string, int>(levels);
        }
    }
}
