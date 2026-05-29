using System.Collections;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.UI;
using PickARoad;

/// <summary>
/// One per sector. Lives on a slot RectTransform inside the shared "city canvas".
/// Renders the sector's development visual — a small composition of colored UI
/// rectangles — and cross-fades between levels (Tier 2 swap+tween).
///
/// The shape data for all 6 sectors x 5 levels is baked in below.
/// </summary>
public class SectorVisual : MonoBehaviour
{
    [Tooltip("Must match a sector in GameConfig, e.g. 'Economy'.")]
    public string sectorName;

    [Tooltip("The container RectTransform shapes are drawn inside (this sector's slot).")]
    public RectTransform slot;

    [Tooltip("How long the fade between levels takes (seconds).")]
    public float fadeDuration = 0.45f;

    // Holds the currently displayed shapes (so we can fade them out on level-up).
    private List<Image> currentShapes = new List<Image>();
    private int currentLevel = 0;

    void Awake()
    {
        if (slot == null) slot = GetComponent<RectTransform>();
        // Start empty — nothing built yet.
    }

    /// <summary>Called when this sector is placed (Lv 1 typically).</summary>
    public void SetPlaced(int level)
    {
        if (level == currentLevel) return;
        StartCoroutine(SwapToLevel(level));
    }

    /// <summary>Called when this sector rises to a new displayed level.</summary>
    public void LevelUp(int newLevel)
    {
        if (newLevel == currentLevel) return;
        StartCoroutine(SwapToLevel(newLevel));
    }

    /// <summary>Reset to empty (for Try Again / new game).</summary>
    public void ResetVisual()
    {
        StopAllCoroutines();
        foreach (var img in currentShapes) if (img != null) Destroy(img.gameObject);
        currentShapes.Clear();
        currentLevel = 0;
    }

    // Cross-fade: fade out the old shapes while fading in the new ones.
    private IEnumerator SwapToLevel(int level)
    {
        // Build new shapes for the target level, parented to the slot, starting at alpha 0.
        var newShapes = BuildShapesFor(sectorName, level);

        // Snapshot the old shapes (we'll fade them out simultaneously).
        var oldShapes = new List<Image>(currentShapes);

        float t = 0f;
        while (t < fadeDuration)
        {
            t += Time.deltaTime;
            float p = Mathf.Clamp01(t / fadeDuration);
            foreach (var img in oldShapes) if (img != null) SetAlpha(img, 1f - p);
            foreach (var img in newShapes) if (img != null) SetAlpha(img, p);
            yield return null;
        }

        // Destroy the old shapes; the new ones are now the current set.
        foreach (var img in oldShapes) if (img != null) Destroy(img.gameObject);
        currentShapes = newShapes;
        currentLevel = level;
    }

    private void SetAlpha(Image img, float a)
    {
        var c = img.color; c.a = a; img.color = c;
    }

    // ---------------------------------------------------------------
    // Shape data — the per-sector, per-level visual compositions.
    //
    // A Shape is a colored rectangle relative to the slot's center.
    // Coordinates are in slot units: x/y in [-0.5..0.5], w/h in [0..1].
    // So (0,0) is centered and a (w=1,h=1) shape fills the slot.
    // ---------------------------------------------------------------
    private struct Shape
    {
        public float x, y, w, h;
        public Color color;
        public Shape(float x, float y, float w, float h, Color c)
        { this.x = x; this.y = y; this.w = w; this.h = h; this.color = c; }
    }

    private static readonly Color BEIGE      = new Color(0.93f, 0.85f, 0.70f);
    private static readonly Color GOLD       = new Color(0.85f, 0.65f, 0.20f);
    private static readonly Color DEEP_BLUE  = new Color(0.15f, 0.25f, 0.55f);
    private static readonly Color BROWN      = new Color(0.55f, 0.40f, 0.25f);
    private static readonly Color GRAY_M     = new Color(0.55f, 0.55f, 0.58f);
    private static readonly Color GRAY_D     = new Color(0.30f, 0.30f, 0.33f);
    private static readonly Color METAL_BLUE = new Color(0.40f, 0.55f, 0.75f);
    private static readonly Color LIGHT_GRN  = new Color(0.65f, 0.85f, 0.55f);
    private static readonly Color GREEN      = new Color(0.35f, 0.70f, 0.40f);
    private static readonly Color DEEP_GRN   = new Color(0.15f, 0.50f, 0.25f);
    private static readonly Color GRAY_W     = new Color(0.70f, 0.70f, 0.72f);
    private static readonly Color PURPLE     = new Color(0.55f, 0.40f, 0.70f);
    private static readonly Color MAGENTA    = new Color(0.85f, 0.40f, 0.70f);
    private static readonly Color BLUE       = new Color(0.25f, 0.45f, 0.85f);
    private static readonly Color WARM_TAN   = new Color(0.80f, 0.65f, 0.45f);
    private static readonly Color BLACK_W    = new Color(0.20f, 0.20f, 0.20f);

    private List<Shape> ShapeData(string sector, int level)
    {
        // Level is 1..5. Returns the shape list for that level.
        switch (sector)
        {
            // ---------- ECONOMY: beige -> gold -> deep blue, single -> skyline ----------
            case "Economy":
                if (level <= 1) return new List<Shape> {
                    new Shape(0f, -0.15f, 0.22f, 0.22f, BEIGE) };
                if (level == 2) return new List<Shape> {
                    new Shape(-0.25f,-0.15f,0.18f,0.22f,GOLD),
                    new Shape( 0.00f,-0.15f,0.18f,0.22f,GOLD),
                    new Shape( 0.25f,-0.15f,0.18f,0.22f,GOLD) };
                if (level == 3) return new List<Shape> {
                    new Shape(-0.15f,-0.10f,0.20f,0.28f,GOLD),
                    new Shape( 0.15f,-0.10f,0.20f,0.28f,GOLD),
                    new Shape( 0.00f, 0.30f,0.85f,0.08f,BLUE) };       // waterfront strip
                if (level == 4) return new List<Shape> {
                    new Shape(-0.18f,-0.05f,0.18f,0.38f,DEEP_BLUE),
                    new Shape( 0.00f,-0.05f,0.18f,0.38f,DEEP_BLUE),
                    new Shape( 0.18f,-0.05f,0.18f,0.38f,DEEP_BLUE),
                    new Shape(-0.18f,-0.35f,0.18f,0.18f,DEEP_BLUE),
                    new Shape( 0.00f,-0.35f,0.18f,0.18f,DEEP_BLUE),
                    new Shape( 0.18f,-0.35f,0.18f,0.18f,DEEP_BLUE) };
                /* level 5 */ return new List<Shape> {
                    new Shape(-0.32f,-0.10f,0.16f,0.45f,DEEP_BLUE),
                    new Shape(-0.16f,-0.05f,0.16f,0.55f,DEEP_BLUE),
                    new Shape( 0.00f, 0.00f,0.16f,0.65f,DEEP_BLUE),
                    new Shape( 0.16f,-0.05f,0.16f,0.55f,DEEP_BLUE),
                    new Shape( 0.32f,-0.10f,0.16f,0.45f,DEEP_BLUE) };

            // ---------- ENGINEERING: brown -> gray -> metal blue ----------
            case "Engineering":
                if (level <= 1) return new List<Shape> {
                    new Shape(0f, 0f, 0.85f, 0.10f, BROWN) };
                if (level == 2) return new List<Shape> {
                    new Shape(0f, 0.10f, 0.85f, 0.05f, GRAY_M),
                    new Shape(0f,-0.10f, 0.85f, 0.05f, GRAY_M) };
                if (level == 3) return new List<Shape> {
                    new Shape(0f, 0f, 0.70f, 0.30f, GRAY_D),
                    new Shape(-0.20f,-0.05f, 0.10f, 0.10f, GRAY_W),
                    new Shape( 0.00f,-0.05f, 0.10f, 0.10f, GRAY_W),
                    new Shape( 0.20f,-0.05f, 0.10f, 0.10f, GRAY_W) };
                if (level == 4) return new List<Shape> {
                    new Shape(0f, 0f, 0.70f, 0.30f, GRAY_D),
                    new Shape(-0.20f,-0.05f, 0.10f, 0.10f, GRAY_W),
                    new Shape( 0.00f,-0.05f, 0.10f, 0.10f, GRAY_W),
                    new Shape( 0.20f,-0.05f, 0.10f, 0.10f, GRAY_W),
                    new Shape(0f, 0.25f, 0.40f, 0.05f, METAL_BLUE) };  // signal bar
                /* level 5 */ return new List<Shape> {
                    new Shape(-0.25f, 0.20f, 0.30f, 0.18f, METAL_BLUE),
                    new Shape( 0.25f, 0.20f, 0.30f, 0.18f, METAL_BLUE),
                    new Shape(-0.25f,-0.20f, 0.30f, 0.18f, METAL_BLUE),
                    new Shape( 0.25f,-0.20f, 0.30f, 0.18f, METAL_BLUE),
                    new Shape(   0f,    0f, 0.55f, 0.03f, GRAY_W),     // crossing
                    new Shape(   0f,    0f, 0.03f, 0.55f, GRAY_W) };

            // ---------- ENVIRONMENT: light green -> deep green ----------
            case "Environment":
                if (level <= 1) return new List<Shape> {
                    new Shape(0f, -0.1f, 0.18f, 0.18f, LIGHT_GRN) };
                if (level == 2) return new List<Shape> {
                    new Shape(-0.22f,-0.10f, 0.18f, 0.18f, LIGHT_GRN),
                    new Shape( 0.00f,-0.10f, 0.18f, 0.18f, GREEN),
                    new Shape( 0.22f,-0.10f, 0.18f, 0.18f, LIGHT_GRN) };
                if (level == 3) return new List<Shape> {
                    new Shape(-0.30f, 0.10f, 0.18f, 0.18f, GREEN),
                    new Shape(-0.10f, 0.10f, 0.18f, 0.18f, LIGHT_GRN),
                    new Shape( 0.10f, 0.10f, 0.18f, 0.18f, GREEN),
                    new Shape( 0.30f, 0.10f, 0.18f, 0.18f, LIGHT_GRN),
                    new Shape( 0.00f,-0.20f, 0.85f, 0.10f, DEEP_GRN) };   // park belt
                if (level == 4) return new List<Shape> {
                    new Shape(-0.25f, 0.15f, 0.30f, 0.30f, GREEN),
                    new Shape( 0.05f, 0.20f, 0.30f, 0.30f, LIGHT_GRN),
                    new Shape(-0.05f,-0.15f, 0.35f, 0.30f, DEEP_GRN),
                    new Shape( 0.25f,-0.10f, 0.25f, 0.25f, GREEN) };
                /* level 5 */ return new List<Shape> {
                    new Shape(-0.25f, 0.15f, 0.30f, 0.30f, GREEN),
                    new Shape( 0.05f, 0.20f, 0.30f, 0.30f, LIGHT_GRN),
                    new Shape(-0.05f,-0.15f, 0.35f, 0.30f, DEEP_GRN),
                    new Shape( 0.25f,-0.10f, 0.25f, 0.25f, GREEN),
                    new Shape(0f, 0f, 0.85f, 0.03f, GOLD),       // grid lines
                    new Shape(0f, 0f, 0.03f, 0.85f, GOLD) };

            // ---------- INCLUSIVITY: gray -> purple -> magenta ----------
            case "Inclusivity":
                if (level <= 1) return new List<Shape> {
                    new Shape(0f, 0f, 0.22f, 0.30f, GRAY_W) };
                if (level == 2) return new List<Shape> {
                    new Shape(-0.10f, 0f, 0.30f, 0.30f, GRAY_W),
                    new Shape( 0.20f,-0.10f, 0.25f, 0.08f, PURPLE) };  // ramp accent
                if (level == 3) return new List<Shape> {
                    new Shape(-0.20f, 0.10f, 0.08f, 0.08f, PURPLE),
                    new Shape( 0.00f, 0.10f, 0.08f, 0.08f, PURPLE),
                    new Shape( 0.20f, 0.10f, 0.08f, 0.08f, PURPLE),
                    new Shape(-0.20f,-0.10f, 0.08f, 0.08f, PURPLE),
                    new Shape( 0.00f,-0.10f, 0.08f, 0.08f, PURPLE),
                    new Shape( 0.20f,-0.10f, 0.08f, 0.08f, PURPLE) };
                if (level == 4) return new List<Shape> {
                    new Shape(0f, 0f, 0.55f, 0.55f, PURPLE),
                    new Shape(0f, 0f, 0.25f, 0.25f, MAGENTA) };       // priority bay
                /* level 5 */ return new List<Shape> {
                    new Shape(-0.18f, 0.15f, 0.30f, 0.30f, PURPLE),
                    new Shape( 0.18f, 0.15f, 0.30f, 0.30f, MAGENTA),
                    new Shape(-0.18f,-0.15f, 0.30f, 0.30f, GOLD),
                    new Shape( 0.18f,-0.15f, 0.30f, 0.30f, GREEN) };

            // ---------- NETWORK: black -> blue -> multi-modal ----------
            case "Network":
                if (level <= 1) return new List<Shape> {
                    new Shape(0f, 0f, 0.85f, 0.10f, BLACK_W) };
                if (level == 2) return new List<Shape> {
                    new Shape(0f, 0f, 0.85f, 0.20f, BLUE) };
                if (level == 3) return new List<Shape> {
                    new Shape(0f, 0.10f, 0.85f, 0.08f, BLUE),
                    new Shape(0f,-0.10f, 0.85f, 0.08f, BLUE) };
                if (level == 4) return new List<Shape> {
                    new Shape(0f, 0.15f, 0.85f, 0.08f, BLUE),
                    new Shape(0f,-0.05f, 0.85f, 0.08f, BLUE),
                    new Shape(0f,-0.25f, 0.85f, 0.05f, GREEN) };   // cycling stripe
                /* level 5 */ return new List<Shape> {
                    new Shape(   0f,    0f, 0.85f, 0.04f, BLUE),
                    new Shape(   0f,    0f, 0.04f, 0.85f, BLUE),
                    new Shape(   0f,    0f, 0.60f, 0.04f, GREEN),  // X overlay
                    new Shape(   0f,    0f, 0.04f, 0.60f, MAGENTA),
                    new Shape(   0f,    0f, 0.12f, 0.12f, GOLD) }; // central hub

            // ---------- STREETSCAPE: dull gray -> tan with hubs ----------
            case "Streetscape":
                if (level <= 1) return new List<Shape> {
                    new Shape(0f, 0f, 0.85f, 0.20f, GRAY_W) };
                if (level == 2) return new List<Shape> {
                    new Shape(0f, 0.10f, 0.85f, 0.10f, GRAY_W),
                    new Shape(0f,-0.10f, 0.85f, 0.10f, GRAY_M) };
                if (level == 3) return new List<Shape> {
                    new Shape(0f, 0f, 0.85f, 0.35f, WARM_TAN),
                    new Shape(-0.25f, 0f, 0.05f, 0.10f, BROWN),     // tiny figures
                    new Shape( 0.00f, 0f, 0.05f, 0.10f, BROWN),
                    new Shape( 0.25f, 0f, 0.05f, 0.10f, BROWN) };
                if (level == 4) return new List<Shape> {
                    new Shape(0f, 0f, 0.30f, 0.30f, WARM_TAN),       // hub
                    new Shape(-0.30f, 0.20f, 0.10f, 0.10f, GREEN),
                    new Shape( 0.30f, 0.20f, 0.10f, 0.10f, GOLD),
                    new Shape(-0.30f,-0.20f, 0.10f, 0.10f, PURPLE),
                    new Shape( 0.30f,-0.20f, 0.10f, 0.10f, BLUE) };
                /* level 5 */ return new List<Shape> {
                    new Shape(0f, 0f, 0.30f, 0.30f, WARM_TAN),
                    new Shape(-0.30f, 0.20f, 0.10f, 0.10f, GREEN),
                    new Shape( 0.30f, 0.20f, 0.10f, 0.10f, GOLD),
                    new Shape(-0.30f,-0.20f, 0.10f, 0.10f, PURPLE),
                    new Shape( 0.30f,-0.20f, 0.10f, 0.10f, BLUE),
                    new Shape(-0.15f, 0.10f, 0.30f, 0.02f, BROWN),   // connection lines
                    new Shape( 0.15f, 0.10f, 0.30f, 0.02f, BROWN),
                    new Shape(-0.15f,-0.10f, 0.30f, 0.02f, BROWN),
                    new Shape( 0.15f,-0.10f, 0.30f, 0.02f, BROWN) };

            default: return new List<Shape>();
        }
    }

    // Materialize Shape data as real UI Image children, starting at alpha 0.
    private List<Image> BuildShapesFor(string sector, int level)
    {
        var result = new List<Image>();
        if (slot == null) return result;
        var data = ShapeData(sector, level);
        Vector2 slotSize = slot.rect.size;

        foreach (var s in data)
        {
            var go = new GameObject($"{sector}_L{level}_shape", typeof(RectTransform), typeof(Image));
            var rt = (RectTransform)go.transform;
            rt.SetParent(slot, false);
            rt.anchorMin = rt.anchorMax = new Vector2(0.5f, 0.5f);
            rt.pivot = new Vector2(0.5f, 0.5f);
            rt.sizeDelta = new Vector2(s.w * slotSize.x, s.h * slotSize.y);
            rt.anchoredPosition = new Vector2(s.x * slotSize.x, s.y * slotSize.y);

            var img = go.GetComponent<Image>();
            var col = s.color; col.a = 0f;        // start invisible — fade in handles it
            img.color = col;
            img.raycastTarget = false;            // visuals don't block button clicks
            result.Add(img);
        }
        return result;
    }
}
