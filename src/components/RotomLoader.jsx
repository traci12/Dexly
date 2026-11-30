import rotomPhone from '../assets/icons/rotom-phone.webp'
import './RotomLoader.css'

// Loading indicator: the Rotom Phone buzzing like an incoming call.
export default function RotomLoader({ size = 36, className = '' }) {
  return (
    <span className={`rotom-loader ${className}`.trim()} style={{ width: size, height: size }} aria-hidden="true">
      <img src={rotomPhone} alt="" width={size} height={size} draggable="false" />
    </span>
  )
}
