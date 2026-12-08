import { artFlipped } from '../lib/leaderArt.js'

/**
 * The VS scene before a Gym Leader, the Elite Four or a Champion — in the Strong / Agile Style
 * cut-in's old-film, ink-brush look. Your side whips in first (Agile: blue, speed lines, an
 * afterimage of your partner), then theirs slams down (Strong: red, impact lines, the leader's
 * picture), and a big VS stamp hits between them as the screen shakes. (≈2.6 s; sfxVersus.)
 */
export default function VersusScene({ trainerName, partnerArt, partnerFallback, partnerName, leader }) {
  return (
    <div className="versus" aria-hidden="true">
      <div className="versus__shake">
        <div className="versus__band versus__band--me">
          <div className="versus__lines" />
          <div className="versus__face">
            <img className="versus__ghost" src={partnerArt} alt="" />
            <img
              src={partnerArt}
              alt=""
              onError={(event) => {
                if (partnerFallback && event.currentTarget.src !== partnerFallback)
                  event.currentTarget.src = partnerFallback
              }}
            />
          </div>
          <div className="versus__text">
            <small>{trainerName || 'You'}</small>
            <b>{partnerName}</b>
          </div>
        </div>
        <div className="versus__band versus__band--them">
          <div className="versus__lines" />
          <div className="versus__text versus__text--them">
            <small>{leader.title}</small>
            <b>{leader.name}</b>
          </div>
          {leader.art && (
            <div className={`versus__leader${leader.pokemon ? ' is-pokemon' : ''}`}>
              <img
                src={leader.art}
                alt=""
                className={artFlipped(leader.art) ? 'is-flipped' : undefined}
                onLoad={(event) => {
                  // a wide pose (running, crouching…) doesn't crop well from the waist up: show it whole
                  const img = event.currentTarget
                  if (img.naturalWidth / img.naturalHeight > 0.72) img.parentElement.classList.add('is-wide')
                }}
              />
            </div>
          )}
        </div>
        <div className="versus__vs">
          <span>VS</span>
        </div>
      </div>
      <div className="style-cutin__film" />
    </div>
  )
}
