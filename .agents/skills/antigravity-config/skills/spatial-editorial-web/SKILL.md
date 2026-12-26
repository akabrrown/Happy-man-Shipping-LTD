---
name: spatial-editorial-web
description: Cinematic editorial layouts, multi-plane depth stacking, runway lookbooks, 3D WebGL integration, and scroll-linked spatial sequences. Use for fashion lookbooks, luxury e-commerce, agency portfolios, and immersive product launch pages.
---

# Spatial & Editorial Web Interactions

Guide for implementing high-end editorial experiences inspired by runway fashion, luxury brands, and award-winning spatial websites.

---

## 1. Multi-Plane Depth Stacking (Runway / Lookbook Architecture)

As seen in premier fashion platforms (e.g., TJ'S Fashion), models and products are arranged along a simulated Z-axis:

```
[Layer 0: Background] Ambient gradient + Subtle collection watermark (e.g. "2027")
       ▲
[Layer 1: Background Models] Scaled down (0.75x), Opacity 0.4, Filter: blur(4px)
       ▲
[Layer 2: Active Focused Model] Scaled (1.0x), 100% Sharp, Shadow plane underneath
       ▲
[Layer 3: Interactive UI HUD] "LOOK 7", Floating Action Bar, Bottom SKU Carousel
```

### CSS Stacking Architecture
```tsx
export function RunwayStage({ activeLook, looks }) {
  return (
    <div className="relative w-full h-[520px] overflow-hidden flex items-center justify-center">
      {looks.map((look, i) => {
        const offset = i - activeLook;
        const isCurrent = offset === 0;

        return (
          <div
            key={look.id}
            className="absolute transition-all duration-700 ease-out pointer-events-none"
            style={{
              transform: `translate3d(${offset * 120}px, 0, 0) scale(${isCurrent ? 1 : 0.8})`,
              opacity: isCurrent ? 1 : 0.4,
              filter: isCurrent ? 'none' : 'blur(4px)',
              zIndex: isCurrent ? 20 : 10 - Math.abs(offset),
            }}
          >
            {/* Transparent Alpha Cutout Model Asset */}
            <img
              src={look.image}
              alt={look.title}
              className="h-[440px] object-contain drop-shadow-2xl"
            />
          </div>
        );
      })}
    </div>
  );
}
```

---

## 2. Bidirectional Sync: Runway Model $\leftrightarrow$ Product SKU

In interactive lookbooks:
1. **Scrubbing/Dragging the Mannequins** auto-scrolls the horizontal bottom product card row and highlights the exact outfit pieces.
2. **Tapping any bottom product card** smoothly translates the stage to bring that specific look to center stage.

---

## 3. High-End Editorial Typography Rules
- **Display Headlines:** Editorial sans-serif or wide serif with generous letter-spacing (`tracking-wide` or `tracking-tight` depending on brand aura).
- **Sub-Counters:** Small uppercase sub-headers with mono indices: `LOOK 07 // AUTUMN WINTER`.
- **Button-in-Button:** Primary capsule CTA containing an inner circular trailing icon button that expands on hover.

---

## 4. 3D & Spline / Three.js Asset Optimization
- Use WebP/AVIF cutouts with drop-shadow layers whenever 3D can be simulated without WebGL overhead.
- When full 3D is required (Spline / React Three Fiber):
  - Lazy load canvas with `next/dynamic` and `ssr: false`.
  - Pause render loop when canvas leaves viewport using `IntersectionObserver`.
