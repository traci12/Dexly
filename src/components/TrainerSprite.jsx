// A Trainer's picture: its class's sprite (src/assets/trainers/<class>.png). `size`: its height in px.
const files = import.meta.glob('../assets/trainers/*.png', { eager: true, import: 'default' })
const SPRITES = Object.fromEntries(Object.entries(files).map(([path, url]) => [path.match(/([a-z]+)\.png$/)[1], url]))

export default function TrainerSprite({ cls, size = 80, className = '' }) {
  return (
    <img
      className={`trainer-sprite ${className}`}
      src={SPRITES[cls] ?? SPRITES.youngster}
      alt=""
      style={{ height: size, width: 'auto' }}
      draggable="false"
    />
  )
}
