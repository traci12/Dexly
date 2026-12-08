import { artFlipped } from '../lib/leaderArt.js'

// From the waist up, the picture is centered on the leader's head (the middle of the top third of
// the figure) — so a leader leaning over (Misty) isn't cut off at the edge
function centerOnHead(img, flipped) {
  try {
    const w = 60
    const h = Math.round((w * img.naturalHeight) / img.naturalWidth)
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const g = canvas.getContext('2d')
    g.drawImage(img, 0, 0, w, h)
    const data = g.getImageData(0, 0, w, Math.round(h * 0.3)).data
    let sum = 0
    let count = 0
    for (let i = 3; i < data.length; i += 4)
      if (data[i] > 128) {
        sum += ((i - 3) / 4) % w
        count += 1
      }
    if (!count) return
    let head = sum / count / w
    if (flipped) head = 1 - head
    img.style.translate = `${-head * 100}% 0`
  } catch {
    // (a picture from elsewhere can't be read: it stays centered)
  }
}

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
                  const img = event.currentTarget
                  // a wide pose (running, crouching…) doesn't crop well from the waist up: show it whole
                  if (img.naturalWidth / img.naturalHeight > 0.72) return img.parentElement.classList.add('is-wide')
                  if (!leader.pokemon) centerOnHead(img, artFlipped(leader.art))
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
