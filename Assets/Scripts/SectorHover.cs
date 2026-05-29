using UnityEngine;
using UnityEngine.EventSystems;
using TMPro;
using PickARoad;

/// <summary>
/// Put this on each sector Button. On hover, it builds a description that
/// reflects the sector's CURRENT displayed level (or its "not yet built"
/// text if it hasn't been clicked), and writes it into the shared panel.
/// </summary>
public class SectorHover : MonoBehaviour, IPointerEnterHandler, IPointerExitHandler
{
    [Tooltip("Must match a key in GameConfig.Sectors exactly, e.g. 'Economy'.")]
    public string sectorName;

    [Tooltip("The shared TMP label that displays the description.")]
    public TMP_Text descriptionPanel;

    [Tooltip("The GameController, so hover can read the live level.")]
    public GameController gameController;

    public void OnPointerEnter(PointerEventData eventData)
    {
        if (descriptionPanel == null) return;

        // Ask the controller for this sector's current displayed level.
        // 0 means "not yet built".
        int level = (gameController != null)
            ? gameController.GetDisplayedLevel(sectorName)
            : 0;

        descriptionPanel.text = GameConfig.BuildHoverText(sectorName, level);
    }

    public void OnPointerExit(PointerEventData eventData)
    {
        if (descriptionPanel != null)
            descriptionPanel.text = "";
    }
}