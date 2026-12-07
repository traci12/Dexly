import { useState } from 'react'

import useMysteryGifts from '../../hooks/useMysteryGifts.js'
import useTypewriter from '../../hooks/useTypewriter.js'
import { ITEMS, itemSprite } from '../../lib/bag.js'
import { buzzPhone } from '../../lib/buzz.js'
import { playCry } from '../../lib/cry.js'
import { fetchGifts, findCodeGift, isReceived, receiveGift } from '../../lib/mysteryGift.js'
import { SPRITES } from '../../lib/pokeapi.js'
import { sfxCaught, sfxGrumble, sfxRadar } from '../../lib/sfx.js'

const art = (id, shiny) => `${SPRITES}/other/official-artwork/${shiny ? 'shiny/' : ''}${id}.png`
const gifSprite = (p) => `${SPRITES}/other/showdown/${p.shiny ? 'shiny/' : ''}${p.form ?? p.id}.gif`

/** Mystery Gift (PC tab): connect via the internet and receive special gifts. */
export default function MysteryGift() {
  useMysteryGifts() // re-render when a gift is received
  const [status, setStatus] = useState('idle') // idle | connecting | ready | error
  const [gifts, setGifts] = useState([])
  const [opened, setOpened] = useState(null) // the gift being opened
  const [line, setLine] = useState('Bzzt! Mystery Gift! Connect to the internet to see if there’s a special gift for you. Zzt!')
  const rotom = useTypewriter(line, { voice: true })
  const [code, setCode] = useState('')
  const [checking, setChecking] = useState(false)

  // Get with Code: some gifts are only for those who have their code
  const redeem = async (event) => {
    event.preventDefault()
    if (!code.trim() || checking) return
    setChecking(true)
    setLine('Checking your code via the internet… Bzzt… bzzt…')
    sfxRadar(0)
    try {
      const [gift] = await Promise.all([findCodeGift(code), new Promise((resolve) => setTimeout(resolve, 1400))])
      if (!gift) {
        sfxGrumble()
        setLine('Zzt… that code isn’t right, or its gift isn’t out right now. Check the code and try again!')
      } else if (isReceived(gift)) {
        sfxGrumble()
        setLine(`You already received ${gift.title}! Each gift can only be received once. Zzt.`)
      } else {
        setCode('')
        receive(gift)
      }
    } catch {
      sfxGrumble()
      setLine('Zzt… I couldn’t connect. Check your internet connection and try again!')
    }
    setChecking(false)
  }

  const connect = async () => {
    setStatus('connecting')
    setLine('Connecting via the internet… Bzzt… bzzt…')
    sfxRadar(0)
    setTimeout(() => sfxRadar(1), 700)
    try {
      const [list] = await Promise.all([fetchGifts(), new Promise((resolve) => setTimeout(resolve, 1800))])
      setGifts(list)
      setStatus('ready')
      const waiting = list.filter((g) => !isReceived(g)).length
      setLine(
        waiting
          ? `Kzzt! I found ${waiting === 1 ? 'a gift' : `${waiting} gifts`} for you! Tap Receive!`
          : 'No new gifts right now. Check again another time! Zzt.',
      )
    } catch {
      setStatus('error')
      sfxGrumble()
      setLine('Zzt… I couldn’t connect. Check your internet connection and try again!')
    }
  }

  const receive = (gift) => {
    if (!receiveGift(gift)) return
    setOpened(gift)
    buzzPhone([50, 60, 50, 60, 200])
    setTimeout(() => {
      sfxCaught()
      if (gift.pokemon) playCry(gift.pokemon.id)
    }, 1300)
    setLine(
      `You received ${gift.title}!${gift.pokemon ? ` ${gift.pokemon.species} was sent to your PC Box.` : ''}${gift.items ? ' The items are in your Bag.' : ''} Bzzt-bzzt!`,
    )
  }

  return (
    <section className="mystery" aria-label="Mystery Gift">
      <div className="mystery__banner">
        <span className="mystery__icon" aria-hidden="true">
          🎁
        </span>
        <span>
          <b>Mystery Gift</b>
          <small>Special gifts, delivered via the internet</small>
        </span>
      </div>

      <p className="adventure__line" aria-live="polite">
        {rotom.shown}
      </p>

      {status !== 'ready' && (
        <button type="button" className="adventure__go" onClick={connect} disabled={status === 'connecting'} data-sfx="off">
          {status === 'connecting' ? 'Connecting…' : status === 'error' ? 'Try again' : 'Get via Internet'}
        </button>
      )}
      {status === 'connecting' && <span className="mystery__signal" aria-hidden="true" />}

      <form className="mystery-code" onSubmit={redeem}>
        <label htmlFor="mystery-code">Get with Code</label>
        <span className="mystery-code__row">
          <input
            id="mystery-code"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="Enter a Mystery Gift code"
            maxLength={24}
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck="false"
          />
          <button type="submit" disabled={!code.trim() || checking} data-sfx="off">
            {checking ? '…' : 'Redeem'}
          </button>
        </span>
      </form>

      {status === 'ready' && (
        <ul className="mystery__list">
          {gifts.map((gift) => {
            const done = isReceived(gift)
            return (
              <li key={gift.id} className={`mystery-card${done ? ' is-done' : ''}`}>
                <div className="mystery-card__art">
                  {gift.pokemon && (
                    <img src={art(gift.pokemon.form ?? gift.pokemon.id, gift.pokemon.shiny)} alt="" width="120" height="120" loading="lazy" />
                  )}
                  <span className="mystery-card__items">
                    {[...(gift.pokemon?.held ? [gift.pokemon.held] : []), ...Object.keys(gift.items ?? {})].map((id) => (
                      <img key={id} src={itemSprite(id)} alt={ITEMS[id]?.name ?? id} title={ITEMS[id]?.name} width="30" height="30" />
                    ))}
                  </span>
                </div>
                <b>{gift.title}</b>
                {gift.pokemon && (
                  <span className="mystery-card__lv">
                    Lv. {gift.pokemon.level}
                    {gift.pokemon.shiny ? ' · ✨ Shiny' : ''}
                  </span>
                )}
                <p>{gift.message}</p>
                <button type="button" className="adventure__go" onClick={() => receive(gift)} disabled={done} data-sfx="off">
                  {done ? 'Received ✓' : 'Receive'}
                </button>
              </li>
            )
          })}
          {!gifts.length && <li className="mystery__none">No gifts right now.</li>}
        </ul>
      )}

      {opened && (
        <div className="mystery-open" role="dialog" aria-label="Gift received" onClick={() => setOpened(null)}>
          <div className="mystery-open__box" aria-hidden="true">
            🎁
          </div>
          <div className="mystery-open__reveal">
            {opened.pokemon && <img src={gifSprite(opened.pokemon)} alt="" className={opened.pokemon.shiny ? 'is-shiny' : undefined} />}
            <span>
              {[...(opened.pokemon?.held ? [opened.pokemon.held] : []), ...Object.keys(opened.items ?? {})].map((id) => (
                <img key={id} src={itemSprite(id)} alt="" width="30" height="30" />
              ))}
            </span>
            <b>{opened.title}</b>
            <small>Tap to continue</small>
          </div>
        </div>
      )}
    </section>
  )
}
