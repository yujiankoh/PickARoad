using System.Collections.Generic;
using UnityEngine;
using UnityEngine.SceneManagement;
using TMPro;
using PickARoad;

/// <summary>
/// Bridge between Unity and the pure-logic GameManager.
/// Attach to a GameObject named "GameController" in Main.
/// </summary>
public class GameController : MonoBehaviour
{
    private GameManager game;

    [Header("Pool labels")]
    public TMP_Text fundsLabel;
    public TMP_Text landLabel;
    public TMP_Text acceptanceLabel;

    [Header("Sector displays (drag all six)")]
    public SectorDisplay[] sectorDisplays;

    [Header("Sector visuals on city canvas (drag all six)")]
    public SectorVisual[] sectorVisuals;

    // Fast lookups from sector name -> display / visual.
    private Dictionary<string, SectorDisplay> displayMap;
    private Dictionary<string, SectorVisual> visualMap;

    void Start()
    {
        game = new GameManager();
        BuildDisplayMap();
        Debug.Log("=== New game started ===");
        RefreshPoolLabels();
    }

    private void BuildDisplayMap()
    {
        displayMap = new Dictionary<string, SectorDisplay>();
        if (sectorDisplays != null)
            foreach (var d in sectorDisplays)
                if (d != null && !string.IsNullOrEmpty(d.sectorName))
                    displayMap[d.sectorName] = d;

        visualMap = new Dictionary<string, SectorVisual>();
        if (sectorVisuals != null)
            foreach (var v in sectorVisuals)
                if (v != null && !string.IsNullOrEmpty(v.sectorName))
                    visualMap[v.sectorName] = v;
    }

    public void OnSectorClicked(string sectorName)
    {
        ClickOutcome outcome = game.ClickSector(sectorName);

        if (!outcome.Valid)
        {
            Debug.Log($"[ignored] '{sectorName}' already clicked or game over.");
            return;
        }

        // 1. Show every sector that ROSE this turn (popup + flash + visual swap).
        foreach (var kv in outcome.RoseTo)
        {
            if (displayMap.TryGetValue(kv.Key, out var disp))
                disp.LevelUp(kv.Value);
            if (visualMap.TryGetValue(kv.Key, out var vis))
                vis.LevelUp(kv.Value);
        }

        // 2. Show the newly placed sector at its starting level (no popup, but visual appears).
        if (displayMap.TryGetValue(outcome.PlacedSector, out var placedDisp))
            placedDisp.SetPlaced(game.Displayed[outcome.PlacedSector]);
        if (visualMap.TryGetValue(outcome.PlacedSector, out var placedVis))
            placedVis.SetPlaced(game.Displayed[outcome.PlacedSector]);

        Debug.Log($"Placed {sectorName} (destined Lv {outcome.PlacedDestined}). " +
                  $"Rose: {string.Join(", ", outcome.RoseTo.Keys)}");
        RefreshPoolLabels();

        if (game.Order.Count == 3)
            Debug.Log($"[trending toward] {game.GetTrendingFuture()}");

        if (game.IsFinished)
        {
            string future = game.GetFinalFuture();
            Debug.Log($"=== GAME OVER === Future: {future}");
            GameResult.Store(future, game.Order, game.Destined);
            SceneManager.LoadScene("Ending");
        }
    }

    public void OnResetClicked()
    {
        game.ResetGame();
        if (sectorDisplays != null)
            foreach (var d in sectorDisplays) if (d != null) d.ResetDisplay();
        if (sectorVisuals != null)
            foreach (var v in sectorVisuals) if (v != null) v.ResetVisual();
        RefreshPoolLabels();
        Debug.Log("=== Game reset ===");
    }

    /// <summary>
    /// Returns the current displayed level for a sector, or 0 if it hasn't
    /// been clicked yet. Used by SectorHover to build level-aware text.
    /// </summary>
    public int GetDisplayedLevel(string sectorName)
    {
        if (game != null && game.Displayed.TryGetValue(sectorName, out int lvl))
            return lvl;
        return 0;
    }

    private void RefreshPoolLabels()
    {
        if (fundsLabel != null) fundsLabel.text = $"Funds: {game.Pools["Funds"]}";
        if (landLabel != null) landLabel.text = $"Land: {game.Pools["Land"]}";
        if (acceptanceLabel != null) acceptanceLabel.text = $"Acceptance: {game.Pools["Acceptance"]}";
    }
}