import './Device.css'

/**
 * The Dexly handheld: shell, display and hardware details.
 * `children` render on the display; `actions` render as the buttons under it.
 * With `fit`, the device is locked to the viewport height so screens can scroll inside the display.
 */
export default function Device({ children, actions, fit = false }) {
  return (
    <main className={`device-page${fit ? ' device-page--fit' : ''}`}>
      <div className="device">
        <div className="device__top">
          <span className="device__power">
            <span className="device__led" aria-hidden="true" />
            PWR
          </span>
          <span className="device__model">DX-01</span>
        </div>

        <div className="device__bezel">
          <div className="lcd">
            <div className="lcd__content">{children}</div>
            <span className="lcd__sweep" aria-hidden="true" />
            <span className="lcd__scanlines" aria-hidden="true" />
          </div>
        </div>

        <div className="device__hardware" aria-hidden="true">
          <span className="device__grille">
            <span />
            <span />
            <span />
            <span />
            <span />
          </span>
          <span className="device__knob" />
        </div>

        {actions && <div className="device__actions">{actions}</div>}

        <p className="device__brand" aria-hidden="true">
          DEXLY <span>FIELD UNIT</span>
        </p>
      </div>
    </main>
  )
}
