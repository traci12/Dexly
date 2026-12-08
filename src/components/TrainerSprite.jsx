import { artFlipped } from '../lib/leaderArt.js'

// A Trainer's picture: its class's sprite (src/assets/trainers/<class>.png) — or `art`, its own
// picture (a Gym Leader's, lib/leaderArt.js). `size`: its height in px.
const files = import.meta.glob('../assets/trainers/*.png', { eager: true, import: 'default' })
const SPRITES = Object.fromEntries(Object.entries(files).map(([path, url]) => [path.match(/([a-z]+)\.png$/)[1], url]))

export default function TrainerSprite({ cls, art = null, size = 80, className = '' }) {
  return (
    <img
      className={`trainer-sprite${art ? ' is-art' : ''} ${className}`}
      src={art ?? SPRITES[cls] ?? SPRITES.youngster}
      alt=""
      // (a picture facing right is mirrored, so every leader faces you)
      style={{ height: size, width: 'auto', ...(art && artFlipped(art) ? { transform: 'scaleX(-1)' } : {}) }}
      draggable="false"
    />
  )
}
