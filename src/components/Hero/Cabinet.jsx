import { forwardRef } from 'react'
import SpeakerCone from './SpeakerCone.jsx'
import { useSpeakerKit } from './speakerKit.js'

/**
 * Generic rigid enclosure built from a kit blueprint: rounded body, merged
 * static metalwork / baffle, optional horn and status LED, plus independently
 * animated drivers.
 */
const Cabinet = forwardRef(function Cabinet(
  { type, excursion = 1, vibration = 0, logo = false, warmLed = false, children, ...props },
  ref,
) {
  const kit = useSpeakerKit()
  const cab = kit.cabinets[type]
  const m = kit.materials
  return (
    <group ref={ref} {...props}>
      <mesh geometry={cab.body} material={m.cabinet} />
      <mesh geometry={cab.dark} material={m.baffle} />
      <mesh geometry={cab.metal} material={m.metal} />
      {cab.horn && <mesh geometry={cab.horn} material={m.horn} />}
      {cab.led && <mesh geometry={cab.led} material={warmLed ? m.ledWarm : m.led} />}
      {cab.drivers.map((d, i) => (
        <SpeakerCone
          key={i}
          position={[d.x, d.y, d.z]}
          radius={d.r}
          excursion={excursion}
          vibration={vibration}
          logo={logo && d.hero}
        />
      ))}
      {children}
    </group>
  )
})

export default Cabinet
