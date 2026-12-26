---
name: creative-motion-engine
description: Universal physics, spring animations, and micro-interactions for web applications. Use when implementing Framer Motion/Motion, GSAP, spring-driven buttons, cards, drawers, tabs, and interactive UI feedback across React/Next.js projects.
---

# Creative Motion Engine

Universal guide for implementing tactile, physics-based motion in React, Next.js, and modern web applications.

## 1. Core Principles
- **No Mechanical Linear Timing:** Discard `ease-in-out 0.3s`. Physical objects have mass, tension, and velocity. Use physics springs.
- **Touch & Gesture First:** Every interactive element must respond instantly to touch or pointer press (`scale: 0.96` to `0.98`).
- **Shared Element Transitions:** Use `layoutId` (Motion) to smoothly morph cards into modals or expand details without layout flashes.

## 2. Tested Spring Presets (Framer Motion / Motion)

```ts
export const motionSprings = {
  // Snappy for buttons, toggles, icon clicks
  snappy: { type: 'spring', stiffness: 500, damping: 30, mass: 0.8 },
  // Fluid for modals, drawers, bottom sheets
  fluid: { type: 'spring', stiffness: 350, damping: 32, mass: 1 },
  // Playful for badges, toasts, achievement popups
  bouncy: { type: 'spring', stiffness: 450, damping: 20, mass: 1 },
  // Magnetic for sliding tabs, segment pills
  slider: { type: 'spring', stiffness: 400, damping: 30, mass: 1 },
};
```

## 3. High-Impact Micro-Interaction Recipes

### A. Apple-Grade Button Press
```tsx
import { motion } from 'framer-motion';

export function InteractiveButton({ children, onClick, className = '' }) {
  return (
    <motion.button
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.96 }}
      transition={{ type: 'spring', stiffness: 500, damping: 30 }}
      onClick={onClick}
      className={`rounded-xl px-4 py-2.5 font-semibold ${className}`}
    >
      {children}
    </motion.button>
  );
}
```

### B. Magnetic Segmented Tab Bar (Sliding Indicator)
```tsx
import { useState } from 'react';
import { motion } from 'framer-motion';

export function SegmentedTabs({ tabs, activeTab, onSelect }) {
  return (
    <div className="flex rounded-xl bg-neutral-100 p-1">
      {tabs.map((tab) => {
        const isActive = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            onClick={() => onSelect(tab.id)}
            className={`relative flex-1 py-2 text-xs font-semibold transition-colors ${
              isActive ? 'text-neutral-900' : 'text-neutral-500 hover:text-neutral-700'
            }`}
          >
            {isActive && (
              <motion.div
                layoutId="active-tab-pill"
                className="absolute inset-0 rounded-lg bg-white shadow-xs"
                transition={{ type: 'spring', stiffness: 400, damping: 30 }}
              />
            )}
            <span className="relative z-10">{tab.label}</span>
          </button>
        );
      })}
    </div>
  );
}
```

### C. 3D Parallax Card Tilt
```tsx
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';

export function TiltCard({ children, className = '' }) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);

  const mouseX = useSpring(x, { stiffness: 300, damping: 30 });
  const mouseY = useSpring(y, { stiffness: 300, damping: 30 });

  const rotateX = useTransform(mouseY, [-0.5, 0.5], ['7deg', '-7deg']);
  const rotateY = useTransform(mouseX, [-0.5, 0.5], ['-7deg', '7deg']);

  const handleMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const width = rect.width;
    const height = rect.height;
    const mouseXPos = e.clientX - rect.left;
    const mouseYPos = e.clientY - rect.top;
    x.set(mouseXPos / width - 0.5);
    y.set(mouseYPos / height - 0.5);
  };

  const handleMouseLeave = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <motion.div
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{ rotateX, rotateY, transformStyle: 'preserve-3d' }}
      className={`relative will-change-transform ${className}`}
    >
      {children}
    </motion.div>
  );
}
```
