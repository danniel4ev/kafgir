import { CompanionId } from '../../types';
import { buildPixelSpriteSvg } from '../companions';

const POSES = ['idle0', 'idle1', 'walk0', 'walk1', 'sleep', 'happy'] as const;
export type Pose = (typeof POSES)[number];

/** A companion's pixel art. Every pose is drawn once and stacked; animating only changes which one shows. */
export class Sprite {
  private pose?: Pose;

  constructor(private host: HTMLElement, id: CompanionId, private size: number) {
    host.innerHTML = POSES.map((pose) => buildPixelSpriteSvg(id, pose, size)).join('');
    this.show('idle0');
  }

  show(pose: Pose): void {
    if (pose === this.pose) return;
    this.pose = pose;
    [...this.host.children].forEach((svg, i) => svg.classList.toggle('is-shown', POSES[i] === pose));
  }

  resize(size: number): void {
    if (size === this.size) return;
    this.size = size;
    for (const svg of this.host.children) {
      svg.setAttribute('width', String(size));
      svg.setAttribute('height', String(size));
    }
  }
}
