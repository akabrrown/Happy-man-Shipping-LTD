---
name: domain-interaction-recipes
description: Specialized interaction recipes across all web archetypes - SaaS web apps, fintech/banking, dashboards/data density, edtech/gamified community, and marketing landing pages. Use when crafting domain-specific interactions that make systems feel responsive, trustworthy, and engaging.
---

# Domain Interaction Recipes

Specialized interaction designs tailored to each website and application category.

---

## 1. SaaS & Productivity Apps (Linear / Notion / Slack Feel)
* **Goal:** Zero-friction speed, keyboard momentum, feeling like an extension of thought.
* **Key Patterns:**
  * **0ms Optimistic Lists:** Delete, archive, and complete instantly removes the card visually while the API promise flushes in the background. On error, spring it back into place with an alert toast.
  * **Cmd+K Command Palette:** Instant modal popup with keyboard navigation (`ArrowUp`/`ArrowDown`, `Enter`), fuzzy search, and quick action execution.
  * **Inline Edit Reveal:** Clicking a title converts it seamlessly from an `<h2>` to an `<input>` with auto-select text and `Enter`/`Escape` keybinds.

---

## 2. Fintech & Banking (Stripe / Revolut / Cash App Feel)
* **Goal:** Unshakeable trust, precision, satisfying numerical momentum.
* **Key Patterns:**
  * **Rolling Odometer Numbers:** When balances or totals change, animate each digit roll vertically:
    ```tsx
    // Rolling digit component snippet
    <motion.span
      key={digit}
      initial={{ y: 20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: -20, opacity: 0 }}
      transition={{ type: 'spring', stiffness: 500, damping: 30 }}
    >
      {digit}
    </motion.span>
    ```
  * **Credit Card Flip on CVV Focus:** 3D flip card (`rotateY: 180deg`) when user focuses the CVV input field.
  * **Morphing Shield/Checkmark:** On payment success, transform the submit button width into a circular badge that ticks green.

---

## 3. Dashboards & Data Tools (Retool / Grafana / Stripe Metrics)
* **Goal:** High density, clarity, turning dry numbers into readable insights.
* **Key Patterns:**
  * **Hover Sparkline Crosshairs:** Micro-graphs reveal exact values and timestamp pills tracking cursor position along the line without layout jitter.
  * **Bar Chart Morph on Filter:** Switching date ranges (7d $\to$ 30d) smoothly scales bar heights with spring interpolation rather than clearing and reloading.
  * **Slide-over Inspector Drawer:** Clicking any table row opens a focused right-hand inspector panel with backdrop-blur.

---

## 4. EdTech & Gamified Communities (Duolingo / Khan / Discord)
* **Goal:** Reward, accomplishment, dopamine on completion.
* **Key Patterns:**
  * **Canvas Confetti Bursts:** Trigger lightweight 2D canvas confetti on completing a quiz, checkout, or milestone.
  * **Streak Flame Tickers:** Pulsing animated badge counters on daily streaks.
  * **Interactive Flashcard Flips:** 3D card that flips over on spacebar or tap to show question/answer.

---

## 5. Marketing & High-Converting Landing Pages (Vercel / Apple)
* **Goal:** Storytelling, visual authority, friction-free engagement.
* **Key Patterns:**
  * **Bento Grid Cursor Spotlight:** Radial gradient following cursor inside card borders:
    ```css
    background: radial-gradient(400px circle at var(--mouse-x) var(--mouse-y), rgba(99, 102, 241, 0.15), transparent 80%);
    ```
  * **Interactive Feature Playground:** Let visitors toggle real UI controls in the hero section before signing up.
  * **Scroll-Pinned Section Reveals:** Pin the viewport with GSAP ScrollTrigger to showcase product feature breakdowns.
