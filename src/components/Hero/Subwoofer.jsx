import Cabinet from './Cabinet.jsx'

/**
 * Hero subwoofer: large 21" class driver with rubber surround, ribbed cone,
 * logo-printed dust cap, heavy metallic mounting flange and slot port.
 */
export default function Subwoofer({ position, scale = 1 }) {
  return <Cabinet type="sub" position={position} scale={scale} excursion={1} vibration={0.25} logo />
}
