import { CompanionId, OutfitId } from '../../types';
import { buildPixelSpriteSvg } from '../outfits';

const POSES = ['idle0', 'idle1', 'walk0', 'walk1', 'sleep', 'happy'] as const;
export type Pose = (typeof POSES)[number];

/** A companion's pixel art. Every pose is drawn once and stacked; animating only changes which one shows. */
export class Sprite {
  private pose?: Pose;
  private outfit?: OutfitId;

  constructor(private host: HTMLElement, private id: CompanionId, private size: number) {
    this.draw('idle0');
  }

  private draw(pose: Pose): void {
    this.host.innerHTML = POSES.map((p) => buildPixelSpriteSvg(this.id, p, this.size, this.outfit)).join('');
    this.pose = undefined;
    this.show(pose);
  }

  dress(outfit: OutfitId | undefined): void {
    if (outfit === this.outfit) return;
    this.outfit = outfit;
    this.draw(this.pose ?? 'idle0');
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
