# INTERACTIVE DESIGN & MOTION GUARDRAILS (60fps, Battery & Accessibility Standards)

> **Scope:** Enforced on EVERY web, mobile, SaaS, fintech, dashboard, landing page, and e-commerce project. Motion and interactivity must bring delight and clarity without draining battery, thrashing layouts, or blocking user tasks.

---

## 1. The 4 Non-Negotiable Laws of Web Motion

### Law I: The 60 FPS Hardware-Acceleration Law
- **BANNED FROM DIRECT ANIMATION:** Never animate CSS properties that trigger browser reflow or layout recalculation:
  - ❌ `width`, `height`, `margin`, `padding`, `top`, `left`, `bottom`, `right`, `border-width`.
- **ALLOWED (COMPOSITOR ONLY):** Animate ONLY hardware-accelerated GPU properties:
  - ✅ `transform` (`translate3d(x, y, z)`, `scale(n)`, `rotate(deg)`).
  - ✅ `opacity`.
  - ✅ Hardware-accelerated CSS variables linked to transforms.
- **Will-Change Discipline:** Apply `will-change: transform, opacity` ONLY during active animation lifecycle and remove it on complete. Never leave static elements with permanent `will-change` (leaks GPU VRAM).

### Law II: The Zero-Blocker / Optimistic Law
- An animation must **NEVER delay user utility or critical actions**:
  - Buttons, checkouts, and navigation links must fire their click handlers, API mutations, and route changes **immediately** on `pointerdown` / `click`.
  - The visual animation (spring scale, ripple, checkmark morph) plays in parallel as visual feedback.
  - Never introduce artificial delays (`setTimeout(..., 500)`) before executing an operation solely to wait for a motion effect to finish.

### Law III: The Accessibility (Reduced Motion) Law
- Every single animation, bounce, parallax, and ticker MUST respect user OS preferences:
  ```css
  @media (prefers-reduced-motion: reduce) {
    *, ::before, ::after {
      animation-duration: 0.01ms !important;
      animation-iteration-count: 1 !important;
      transition-duration: 0.01ms !important;
      scroll-behavior: auto !important;
    }
  }
  ```
- In Framer Motion / Motion.dev:
  ```tsx
  import { useReducedMotion } from 'framer-motion';
  const shouldReduceMotion = useReducedMotion();
  const transition = shouldReduceMotion ? { duration: 0 } : { type: 'spring', stiffness: 400, damping: 25 };
  ```

### Law IV: The Mobile & Battery Adaptation Law
- **Mobile Fallback:** On touch devices (`@media (hover: none)`), disable continuous mouse-following spotlights, heavy magnetic cursor physics, and multi-plane 3D WebGL tilts.
- **Scroll Throttling:** Never attach unthrottled or un-raf'd scroll listeners. Use `requestAnimationFrame` or library-managed tickers (GSAP `ScrollTrigger`, Lenis).

---

## 2. Spring Physics Parameter Standards

Avoid mechanical linear transitions (`ease-in-out`). Use calibrated physics:

| Interaction Type | Stiffness | Damping | Mass | Visual Feeling |
| :--- | :--- | :--- | :--- | :--- |
| **Tactile Buttons / Press** | `500` | `30` | `0.8` | Snappy, crisp, zero over-bounce |
| **Drawer / Modal Entrance** | `350` | `32` | `1.0` | Natural Apple-grade momentum |
| **Card Hover / Tilt** | `300` | `25` | `1.0` | Fluid, premium, weighted |
| **Badge / Toast Pop** | `450` | `20` | `1.0` | Playful, mild overshoot |
| **Sliding Tabs / Indicators** | `400` | `30` | `1.0` | Magnetic track glide |

---

## 3. Pre-Ship Verification Checklist

- [ ] All animations run at 60fps on throttling test (Chrome DevTools 4x CPU Slowdown).
- [ ] No layout reflows reported in Performance tab (zero green layout spikes).
- [ ] `@media (prefers-reduced-motion)` verified and tested.
- [ ] Form submit, cart add, and links trigger actions immediately without waiting for animations.
- [ ] Mobile viewports (320px–414px) do not suffer horizontal scroll or touch target lag.
