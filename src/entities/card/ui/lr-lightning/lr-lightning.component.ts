import { ChangeDetectionStrategy, Component } from '@angular/core';

/** A zigzag bolt along the frame, as an SVG path in a 100x100 box */
interface Bolt {
  d: string;
  // Delay of its flicker (s), so the sparks don't all appear together
  delay: number;
}

// Small deterministic random generator: the bolts are drawn once and look the
// same on every load, only their appearance is animated
function createRandom(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Point on the frame perimeter, 0..400 (top, right, bottom, left edges) */
function pointOnFrame(position: number, inset: number): [number, number, number, number] {
  const p = ((position % 400) + 400) % 400;
  const near = inset;
  const far = 100 - inset;
  // Returns the point and the outward normal of its edge
  if (p < 100) return [near + (p / 100) * (far - near), near, 0, -1];
  if (p < 200) return [far, near + ((p - 100) / 100) * (far - near), 1, 0];
  if (p < 300) return [far - ((p - 200) / 100) * (far - near), far, 0, 1];
  return [near, far - ((p - 300) / 100) * (far - near), -1, 0];
}

function createBolts(
  count: number,
  seed: number,
  { length, amplitude, inset }: { length: number; amplitude: number; inset: number },
): Bolt[] {
  const random = createRandom(seed);
  return Array.from({ length: count }, (_, index) => {
    // Spread along the whole frame, with some randomness
    const start = (index / count) * 400 + random() * 20;
    const steps = 6;
    const points = Array.from({ length: steps + 1 }, (_, step) => {
      const [x, y, nx, ny] = pointOnFrame(start + (step / steps) * length, inset);
      // Zigzag across the edge (mostly outward, like the bolts of the game)
      const offset = (step === 0 || step === steps ? 0 : random() * 2 - 0.6) * amplitude;
      return `${(x + nx * offset).toFixed(1)} ${(y + ny * offset).toFixed(1)}`;
    });
    return { d: `M${points.join(' L')}`, delay: Number((random() * 1.6).toFixed(2)) };
  });
}

// Faint red sparks shown all the time, and the bright discharge that flashes
const SPARKS = createBolts(12, 7, { length: 16, amplitude: 4, inset: 4 });
const BURST = createBolts(18, 42, { length: 28, amplitude: 7, inset: 4 });

/**
 * Animated lightning around the frame of an LR card, inspired by the game:
 * faint red sparks, then a bright yellow discharge every few seconds.
 * Pure CSS animation on an SVG drawn once. Place it in a positioned element:
 * it covers it entirely and ignores the pointer. Hidden when the user asks
 * for reduced motion.
 * The stroke widths follow --lr-scale (1 by default), e.g. 0.5 on a thumbnail.
 */
@Component({
  selector: 'app-lr-lightning',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <g class="lr-sparks">
        @for (bolt of sparks; track $index) {
          <path [attr.d]="bolt.d" [style.animation-delay.s]="bolt.delay" />
        }
      </g>
      <g class="lr-burst">
        @for (bolt of burst; track $index) {
          <path class="lr-burst__glow" [attr.d]="bolt.d" />
          <path class="lr-burst__core" [attr.d]="bolt.d" />
        }
      </g>
    </svg>
  `,
  styles: `
    :host {
      --lr-scale: 1;
      position: absolute;
      inset: 0;
      pointer-events: none;
      z-index: 20;
    }

    svg {
      width: 100%;
      height: 100%;
      overflow: visible;
    }

    path {
      fill: none;
      stroke-linejoin: miter;
      stroke-linecap: round;
      /* Same stroke width whatever the size of the card (thumbnail or full card) */
      vector-effect: non-scaling-stroke;
    }

    .lr-sparks path {
      stroke: #ff3d7f;
      stroke-width: calc(2px * var(--lr-scale));
      opacity: 0;
      filter: drop-shadow(0 0 2px #ff1f5a);
      animation: lr-spark 1.6s steps(1) infinite;
    }

    .lr-burst {
      opacity: 0;
      animation: lr-burst 3.2s linear infinite;
    }

    .lr-burst__glow {
      stroke: #ff9a1f;
      stroke-width: calc(9px * var(--lr-scale));
      opacity: 0.75;
      filter: blur(calc(3px * var(--lr-scale)));
    }

    .lr-burst__core {
      stroke: #fff6b0;
      stroke-width: calc(3px * var(--lr-scale));
      filter: drop-shadow(0 0 calc(4px * var(--lr-scale)) #ffd84d);
    }

    /* A short flicker once per cycle */
    @keyframes lr-spark {
      0% { opacity: 0; }
      6% { opacity: 0.9; }
      10% { opacity: 0.2; }
      14% { opacity: 0.8; }
      20% { opacity: 0; }
    }

    /* Calm, then a bright double flash */
    @keyframes lr-burst {
      0%, 68% { opacity: 0; }
      71% { opacity: 1; }
      75% { opacity: 0.25; }
      78% { opacity: 1; }
      86%, 100% { opacity: 0; }
    }

    @media (prefers-reduced-motion: reduce) {
      :host {
        display: none;
      }
    }
  `,
})
export class LrLightningComponent {
  protected readonly sparks = SPARKS;
  protected readonly burst = BURST;
}
