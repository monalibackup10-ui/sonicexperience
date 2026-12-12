import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useBassSimulation } from '../../hooks/useBassSimulation.js'
import { useSpeakerKit } from './speakerKit.js'

/**
 * The MOVING part of a loudspeaker driver: cone + dust cap travel together,
 * the rubber surround follows at roughly half the excursion (it is anchored
 * to the frame on its outer edge). The cabinet and frame never move.
 *
 * `excursion` scales the bass-driven travel; `vibration` adds extra mid-band
 * motion (smaller drivers ride higher frequencies).
 */
export default function SpeakerCone({ position, radius = 1, excursion = 1, vibration = 0, logo = false }) {
  const kit = useSpeakerKit()
  const engine = useBassSimulation()
  const moving = useRef()
  const surround = useRef()
  const maxTravel = engine.cfg.coneDisplacement

  useFrame(() => {
    const d = (engine.cone * excursion + engine.mid * vibration * engine.gain) * maxTravel
    moving.current.position.z = d
    surround.current.position.z = d * 0.45
  })

  const m = kit.materials
  return (
    <group position={position} scale={radius}>
      <group ref={surround}>
        <mesh geometry={kit.driver.surround} material={m.rubber} />
      </group>
      <group ref={moving}>
        <mesh geometry={kit.driver.cone} material={m.cone} />
        <mesh geometry={kit.driver.dustCap} material={logo ? m.logoCap : m.dustCap} />
      </group>
    </group>
  )
}
