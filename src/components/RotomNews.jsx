import useTypewriter from '../hooks/useTypewriter.js'
import RibbonIcon from './RibbonIcon.jsx'
import { SPRITES } from '../lib/pokeapi.js'
import './RotomPick.css'

/**
 * Rotom's legendary news, in the same pop-up as "Ask Rotom": Rotom over the panel, the legendary
 * (a silhouette until you've met it) on red, and the news typed out in Rotom's dialogue box.
 * `news`: { tag, title, sub, art: [{ src, fallback }], silhouette, text, go, ok } — `go`: the button
 * that takes you there (e.g. "Show me on the map!"), or none; `ok`: the closing button's label
 * ("Got it!"). Tap outside / ✕ / that button closes.
 */
export default function RotomNews({ news, onGo, onClose }) {
  const { shown, done, skip } = useTypewriter(news.text)
  return (
    <div className="rotom-pick is-news" role="dialog" aria-modal="true" aria-label={news.title} onClick={onClose}>
      <div
        className="rotom-pick__panel"
        onClick={(event) => {
          event.stopPropagation()
          if (!done) skip()
        }}
      >
        <img
          className="rotom-pick__rotom"
          src={`${SPRITES}/other/showdown/479.gif`}
          alt=""
          crossOrigin="anonymous"
          draggable="false"
        />
        <button type="button" className="rotom-pick__close" aria-label="Close" onClick={onClose}>
          ✕
        </button>

        <div className="rotom-pick__mon is-shown">
          <span className={`rotom-news__arts${(news.art?.length ?? 0) > 1 ? ' is-many' : ''}`}>
            {news.icon && <span className="rotom-pick__art is-icon">{news.icon}</span>}
            {(news.art ?? []).map((a, i) => (
              <span key={i} className={`rotom-pick__art${news.silhouette ? ' is-silhouette' : ''}`}>
                <img
                  src={a.src}
                  alt=""
                  crossOrigin="anonymous"
                  onError={(event) => {
                    if (a.fallback && event.currentTarget.src !== a.fallback) event.currentTarget.src = a.fallback
                  }}
                />
              </span>
            ))}
          </span>
          <span className="rotom-pick__info">
            <span className="rotom-pick__num rotom-news__tag">📡 {news.tag}</span>
            <span className="rotom-pick__name rotom-news__title">{news.title}</span>
            {news.sub && (
              <span className="rotom-news__sub">
                {news.mark && <RibbonIcon id={news.mark} size={26} />}
                <span>{news.sub}</span>
              </span>
            )}
          </span>
        </div>

        <div className="rotom-pick__box">
          <span className="rotom-pick__tag">Rotom</span>
          <p className="rotom-pick__text" aria-live="polite">
            {shown}
          </p>
          {done && (
            <div className="rotom-pick__actions">
              {news.go && (
                <button type="button" className="rotom-pick__go" onClick={onGo}>
                  {news.go}
                </button>
              )}
              <button type="button" className={news.go ? 'rotom-pick__again' : 'rotom-pick__go'} onClick={onClose}>
                {news.ok ?? 'Got it!'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
