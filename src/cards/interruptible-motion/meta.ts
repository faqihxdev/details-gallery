import type { CardMeta } from '../types';

export const meta: CardMeta = {
  title: 'Interruptible motion',
  category: 'Motion',
  group: 'Motion',
  colour: { c: '#0fae6b', hi: '#62e2a7', lo: '#067a48', k: '#078552' },
  cardSummary: 'Let a moving panel reverse mid-flight, from its current position and speed.',
  description:
    'People change their minds faster than animations finish. If a panel ignores input until its transition ends, a second click goes missing and the interface feels stuck. If it restarts from one end instead, it jumps. Driving the panel with a spring that keeps its current position and velocity lets it turn around the moment it’s asked: it slows, reverses and settles as one continuous movement.',
  seoDescription:
    'Toggle a sliding panel mid-animation: one locks until its transition ends, the other reverses from its current position and velocity with a spring.',
  keywords: [
    'interruptible animation',
    'spring animation',
    'fluid interfaces',
    'animation reversal',
    'velocity continuity',
    'motion design',
    'UI micro-interactions',
  ],
  doRule:
    'Animate from the element’s current position and velocity toward the newest target, so input is accepted at any moment and the motion never restarts or jumps.',
  dontRule:
    'Block input until a transition finishes, or restart it from one end. Don’t reverse a fixed-duration tween by snapping its velocity to zero either, which shows as a hitch.',
  principles: [
    {
      slug: 'fluid-interfaces',
      how: 'Apple’s designers compare it to walking across a stage: when you remember something you left behind, you turn round where you are, as this panel does.',
    },
  ],
  a11y: {
    keyboard: [
      'Each Toggle is a button: Space or Enter works at any moment, including while the panel is moving.',
      'Speed is a native range input: arrow keys step between 0.25× and 1×, and Home and End jump to the limits.',
    ],
    pointerAndTouch: [
      'The With panel accepts every tap, so a double tap reads as “open, then close” instead of losing the second one.',
      'Toggle buttons are 44 px tall and sit outside the moving panel, so the target never travels away from the pointer.',
    ],
    screenReader: [
      'Each Toggle exposes the panel’s target state through aria-pressed. The panel itself is decorative and hidden from assistive technology.',
      'Ignored clicks and mid-flight reversals are announced through an aria-live="polite" status line.',
    ],
    motion:
      'Under prefers-reduced-motion both panels move to their end position at once and no animation frames run. The status line says so.',
  },
  publishedAt: '2026-12-02',
  updatedAt: '2026-12-02',
};
