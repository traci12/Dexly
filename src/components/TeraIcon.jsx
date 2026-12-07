import { TERA_CROWNS } from './teraCrowns.js'

/** The Terastallize mark (the Tera crystal), on the Terastallize button. */
export default function TeraIcon({ size = 30 }) {
  return <img className="tera-crown" src={TERA_CROWNS.stellar} alt="" width={size} height={size} />
}
