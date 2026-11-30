import './MovingGrid.css'

/**
 * Scanner-style background for red areas: a fine grid of small squares with brighter guide
 * lines every 4 squares, drifting slowly, and a glowing scan line sweeping down. Decorative
 * only; always animates. Put it as the first child of a container with the `has-grid` class.
 */
export default function MovingGrid() {
  return (
    <div className="moving-grid" aria-hidden="true">
      <span className="moving-grid__lines" />
      <span className="moving-grid__scan" />
    </div>
  )
}
