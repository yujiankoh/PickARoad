using System.Collections;
using UnityEngine;
using TMPro;

/// <summary>
/// One per sector button. Shows the sector's current displayed level and
/// plays a "Lv Up!" popup + flash when the sector rises.
///
/// In this number-only prototype, "animation" = the level number updates,
/// the popup appears and fades, and the level label does a quick scale
/// pulse. Real sprite art slots in here later (Phase 5) without changing
/// GameManager or GameController.
/// </summary>
public class SectorDisplay : MonoBehaviour
{
    [Tooltip("Must match a sector name in GameConfig, e.g. 'Economy'.")]
    public string sectorName;

    [Tooltip("Label that shows the current level, e.g. 'Lv 3'.")]
    public TMP_Text levelLabel;

    [Tooltip("The 'Lv Up!' popup object. Starts hidden; flashes on rise.")]
    public GameObject levelUpPopup;

    [Tooltip("How long the popup stays visible (seconds).")]
    public float popupDuration = 0.9f;

    private Coroutine activePopup;

    void Awake()
    {
        // Start hidden / blank.
        if (levelUpPopup != null) levelUpPopup.SetActive(false);
        if (levelLabel != null) levelLabel.text = "";
    }

    /// <summary>Called when this sector is first placed (no popup).</summary>
    public void SetPlaced(int level)
    {
        if (levelLabel != null) levelLabel.text = $"Lv {level}";
    }

    /// <summary>Called when this sector RISES a level (shows popup + flash).</summary>
    public void LevelUp(int newLevel)
    {
        if (levelLabel != null) levelLabel.text = $"Lv {newLevel}";

        if (activePopup != null) StopCoroutine(activePopup);
        activePopup = StartCoroutine(PopupRoutine());
    }

    private IEnumerator PopupRoutine()
    {
        // Pulse the level label scale for a quick "pop".
        if (levelLabel != null)
            StartCoroutine(Pulse(levelLabel.transform, 1.4f, 0.18f));

        if (levelUpPopup != null)
        {
            levelUpPopup.SetActive(true);
            StartCoroutine(Pulse(levelUpPopup.transform, 1.25f, 0.18f));
            yield return new WaitForSeconds(popupDuration);
            levelUpPopup.SetActive(false);
        }
        activePopup = null;
    }

    // Scale up then back down — a simple tween with no external plugins.
    private IEnumerator Pulse(Transform t, float peak, float dur)
    {
        Vector3 baseScale = Vector3.one;
        float half = dur * 0.5f;
        float e = 0f;
        while (e < half) { e += Time.deltaTime; t.localScale = Vector3.Lerp(baseScale, baseScale * peak, e / half); yield return null; }
        e = 0f;
        while (e < half) { e += Time.deltaTime; t.localScale = Vector3.Lerp(baseScale * peak, baseScale, e / half); yield return null; }
        t.localScale = baseScale;
    }

    /// <summary>Reset to blank (for Try Again / new game).</summary>
    public void ResetDisplay()
    {
        if (levelLabel != null) levelLabel.text = "";
        if (levelUpPopup != null) levelUpPopup.SetActive(false);
    }
}