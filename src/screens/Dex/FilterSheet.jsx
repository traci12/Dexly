import { ALL_TYPES } from '../../lib/pokeapi.js'
import { typeStyle } from '../../lib/types.js'
import { SORTS } from './sorts.js'

/**
 * Bottom sheet in the Pokédex app: filter the list by type and sort it by number, name or a
 * base stat. Changes apply right away (the list updates behind the sheet).
 */
export default function FilterSheet({ type, sortKey, onType, onSort, onClose }) {
  return (
    <div className="sheet" role="dialog" aria-modal="true" aria-label="Filter and sort" onClick={onClose}>
      <div className="sheet__panel" onClick={(event) => event.stopPropagation()}>
        <span className="sheet__grabber" aria-hidden="true" />
        <div className="sheet__head">
          <h2 className="sheet__title">Filter &amp; sort</h2>
          <button type="button" className="sheet__done" onClick={onClose}>
            Done
          </button>
        </div>

        <h3 className="sheet__section">Type</h3>
        <div className="type-grid" role="group" aria-label="Type">
          <button type="button" className="type-option type-option--all" aria-pressed={type === null} onClick={() => onType(null)}>
            All types
          </button>
          {ALL_TYPES.map((t) => (
            <button
              key={t}
              type="button"
              className="type-option"
              style={typeStyle(t)}
              aria-pressed={type === t}
              onClick={() => onType(type === t ? null : t)}
            >
              {t}
            </button>
          ))}
        </div>

        <h3 className="sheet__section">Sort by</h3>
        <div className="sort-grid" role="radiogroup" aria-label="Sort by">
          {SORTS.map((option) => (
            <button
              key={option.key}
              type="button"
              role="radio"
              className="sort-option"
              aria-checked={sortKey === option.key}
              onClick={() => onSort(option.key)}
            >
              {option.label}
              {option.stat !== undefined || option.key === 'total' ? (
                <span className="sort-option__hint">high → low</span>
              ) : null}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
