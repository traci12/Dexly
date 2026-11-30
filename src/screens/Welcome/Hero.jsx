/** The device's display: boot log, glowing wordmark and a "press start" prompt. */
export default function Hero() {
  return (
    <div className="lcd">
      <div className="lcd__boot" aria-hidden="true">
        <p className="lcd__line" style={{ '--delay': '0.1s' }}>DEXLY OS v1.0</p>
        <p className="lcd__line" style={{ '--delay': '0.5s' }}>&gt; CALIBRATING SENSORS.... OK</p>
        <p className="lcd__line" style={{ '--delay': '0.9s' }}>&gt; DATABASE ONLINE</p>
      </div>

      <div className="lcd__center">
        <h1 className="lcd__logo">
          <span aria-hidden="true">DEXLY</span>
          <span className="sr-only">Welcome to Dexly</span>
        </h1>
        <p className="lcd__tagline">Scan. Collect. Catalog.</p>
      </div>

      <p className="lcd__prompt" aria-hidden="true">
        PRESS START<span className="lcd__cursor">_</span>
      </p>

      <span className="lcd__sweep" aria-hidden="true" />
      <span className="lcd__scanlines" aria-hidden="true" />
    </div>
  )
}
