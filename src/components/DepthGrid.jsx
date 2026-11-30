import './DepthGrid.css'

/**
 * Animated perspective grid ("matrix" floor + ceiling) for red backgrounds. Decorative only.
 * Put it as the first child of a `position: relative` container; content above it needs
 * `position: relative` (see .has-depth-grid).
 */
export default function DepthGrid() {
  return (
    <div className="depth-grid" aria-hidden="true">
      <div className="depth-grid__plane depth-grid__plane--ceiling" />
      <div className="depth-grid__plane depth-grid__plane--floor" />
      <div className="depth-grid__glow" />
    </div>
  )
}
