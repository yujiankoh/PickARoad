using UnityEngine;
using UnityEngine.SceneManagement;
using TMPro;
using System.Text;
using PickARoad;

/// <summary>
/// Lives in the Ending scene. Reads the stashed GameResult and shows it.
/// Attach to an empty GameObject named "EndingController" in the Ending scene.
/// </summary>
public class EndingController : MonoBehaviour
{
    [Header("UI references")]
    public TMP_Text futureNameLabel;     // big title: the future's name
    public TMP_Text descriptionLabel;    // the one-paragraph description
    public TMP_Text detailsLabel;        // final sector levels + click order

    void Start()
    {
        string future = GameResult.Future;

        if (futureNameLabel != null)
            futureNameLabel.text = future;

        if (descriptionLabel != null)
            descriptionLabel.text = GetDescription(future);

        if (detailsLabel != null)
            detailsLabel.text = BuildDetails();
    }

    /// <summary>
    /// Placeholder descriptions. Phase 5 is where you write the real
    /// persona-driven text for all nine. For now, the two "real" endings
    /// (Tech Metropolis, Car Kingdom) have copy so you can see the screen
    /// working; the rest just echo the name.
    /// </summary>
    private string GetDescription(string future)
    {
        switch (future)
        {
            case "Tech Metropolis":
                return "THE TECH METROPOLIS\n\n" +
                       "You built a high-tech, high-growth city. Engineering and Economy " +
                       "soared — autonomous transit, world-class infrastructure, a global " +
                       "business hub. But the funds went to tech and money first, so " +
                       "Inclusivity and the environment were left starved.\n\n" +
                       "Left behind: the elderly resident who distrusts the driverless " +
                       "system and no longer feels the city was built for her.";

            case "Car Kingdom":
                return "THE CAR KINGDOM\n\n" +
                       "Rich and fast — for those behind the wheel. Economy and the road " +
                       "network grew tall, but they ate all the land. There are no parks, " +
                       "no separated cycling paths, no room left to undo it. Cars carry the " +
                       "fewest people per square metre, and now the city is locked in.\n\n" +
                       "Left behind: the pedestrian, the cyclist, and the senior — three " +
                       "people the city forgot at once.";

            case "Garden City":
                return "THE GARDEN CITY\n\n" +
                       "Green, healthy, and beautiful. You grew the environment to its " +
                       "fullest — parks, nature, city-in-a-garden. But because engineering " +
                       "came too late, the smart green-energy grid never unlocked. The city " +
                       "is lovely, yet its transport capacity is tighter and some journeys " +
                       "got longer.\n\n" +
                       "Left behind: the shift-worker in a far-flung estate whose commute " +
                       "grew, because capacity was traded for green space.";

            case "Resilient City":
                return "THE RESILIENT CITY\n\n" +
                       "The rare green-tech future. By building engineering first and " +
                       "environment right after, you unlocked the green-energy grid — clean, " +
                       "sustainable, and technologically strong. But committing to the two " +
                       "most demanding sectors first left the network and inclusivity " +
                       "starved at the end.\n\n" +
                       "Left behind: the wheelchair user who still has no priority boarding " +
                       "space.";

            case "Inclusive City":
                return "THE INCLUSIVE CITY\n\n" +
                       "A city built for everyone. Inclusivity and the streetscape grew " +
                       "strong — step-free access, tactile paths, priority spaces, streets " +
                       "designed around people. The most welcoming Singapore on offer. The " +
                       "cost was raw economic and engineering muscle: this is a kinder city, " +
                       "not the wealthiest or most advanced one.\n\n" +
                       "Left behind: the freight operator and the commuter who wanted faster, " +
                       "higher-capacity links above all else.";

            case "People's Network":
                return "THE PEOPLE'S NETWORK\n\n" +
                       "The Walk-Cycle-Ride ideal. The transport network reached its peak — " +
                       "buses, rail, cycling, all woven together — by spending public " +
                       "goodwill to restrict cars early. But with the economy left for last, " +
                       "the funds ran dry: a people-friendly city that stayed economically " +
                       "modest.\n\n" +
                       "Left behind: the delivery driver and the family who relied on their " +
                       "car, now boxed out of the city.";

            case "Divided City":
                return "THE DIVIDED CITY\n\n" +
                       "Prosperity that left people behind. Economy and engineering were " +
                       "rushed to the front while inclusivity was saved for dead last. The " +
                       "city is wealthy and efficient — but it grew unevenly, and the gap " +
                       "between who it serves and who it doesn't is the story of this future.\n\n" +
                       "Left behind: everyone who needed the city to wait for them — and it " +
                       "didn't.";

            case "Balanced Town":
                return "THE BALANCED TOWN\n\n" +
                       "The hardest future to reach. You never let any single sector crash " +
                       "or any one dominate — every part of the city grew together. This is " +
                       "the 20-minute-town, 45-minute-city vision: no spectacular peaks, but " +
                       "nobody left far behind. It takes genuine juggling of every trade-off " +
                       "to land here.\n\n" +
                       "Left behind: almost no one — which is exactly why it's so rare.";

            case "Stagnant Town":
                return "THE STAGNANT TOWN\n\n" +
                       "No clear vision emerged. Your choices pulled in different directions " +
                       "and never cohered into a recognisable future — not a tech city, not " +
                       "a green one, not a people's network. The city is functional but " +
                       "directionless: it developed without ever deciding what it wanted to be.\n\n" +
                       "Left behind: a city that could have been something, if it had chosen.";

            default:
                return $"You reached: {future}.";
        }
    }

    private string BuildDetails()
    {
        var sb = new StringBuilder();
        sb.AppendLine("Final sector levels:");
        foreach (var s in GameConfig.Sectors)
        {
            int lvl = GameResult.Levels.ContainsKey(s) ? GameResult.Levels[s] : 0;
            sb.AppendLine($"  {s}: Lv {lvl}");
        }
        sb.AppendLine();
        sb.AppendLine("Your order: " + string.Join(" > ", GameResult.Order));
        return sb.ToString();
    }

    /// <summary>Wire this to a "Try Again" button. Reloads the Main scene.</summary>
    public void OnTryAgainClicked()
    {
        SceneManager.LoadScene("Main");
    }
}
