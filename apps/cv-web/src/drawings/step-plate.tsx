import { Icon, type IconName } from '@zigordev/ui';
import { lyingAt, type Slab, short, sideOf, topOf, widthOf } from './isometry.ts';
import styles from './open-layer.module.css';

const size = 74;
const thickness = 9;
const scale = 1.45;
const inset = size / 2 - 12 * scale;
const slab: Slab = { x: 0, y: 0, width: size, depth: size, corner: 9, level: 0 };
const width = widthOf(size, size);

export function StepPlate({ icon }: { readonly icon: IconName }) {
  return (
    <svg
      className={styles.plate}
      viewBox={`${short(-width / 2 - 1)} -1 ${short(width + 2)} ${size + thickness + 2}`}
      aria-hidden="true"
    >
      <path className={styles.plateSide} d={sideOf(slab, thickness)} />
      <path className={styles.plateTop} d={topOf(slab)} />
      <g transform={lyingAt(inset, inset, 0, scale)}>
        <Icon name={icon} className={styles.plateIcon} />
      </g>
    </svg>
  );
}
