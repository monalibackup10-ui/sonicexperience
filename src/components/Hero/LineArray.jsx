import { useMemo } from 'react'
import Cabinet from './Cabinet.jsx'
import { LINE_ARRAY_CABINET, useSpeakerKit } from './speakerKit.js'

/** Progressive splay angles (degrees) give the classic J-shaped hang. */
const SPLAY = [0.5, 1, 1.5, 2, 3, 4, 5.5, 7, 8.5, 10]
const DEG = Math.PI / 180

/**
 * Flown line-array hang: a rigging fly bar with cables disappearing upward
 * and N cabinets, each pivoting from the bottom-front edge of the one above.
 */
export default function LineArray({ cabinets = 8, position, rotationY = 0, scale = 1, excursion = 0.55, cableLength = 8 }) {
  const kit = useSpeakerKit()
  const { width: W, height: H, depth: D } = LINE_ARRAY_CABINET

  const placements = useMemo(() => {
    const out = []
    let angle = 2 * DEG
    let py = 0
    let pz = 0
    for (let i = 0; i < cabinets; i++) {
      angle += SPLAY[i % SPLAY.length] * DEG
      // pivot at top-front edge; cabinet centre offset (0, -H/2, -D/2) rotated about X
      const cy = py + (-H / 2) * Math.cos(angle) - (-D / 2) * Math.sin(angle)
      const cz = pz + (-H / 2) * Math.sin(angle) + (-D / 2) * Math.cos(angle)
      out.push({ position: [0, cy, cz], rotation: [angle, 0, 0] })
      py += -H * Math.cos(angle)
      pz += -H * Math.sin(angle)
    }
    return out
  }, [cabinets, H, D])

  const m = kit.materials
  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={scale}>
      {/* fly bar + rigging */}
      <mesh geometry={kit.box} material={m.metal} position={[0, 0.06, -D / 2]} scale={[W * 1.08, 0.09, D * 0.95]} />
      {[-1, 1].map((s) => (
        <mesh
          key={s}
          geometry={kit.cable}
          material={m.metal}
          position={[s * W * 0.42, 0.1 + cableLength / 2, -D / 2]}
          scale={[1, cableLength, 1]}
        />
      ))}
      {placements.map((p, i) => (
        <Cabinet
          key={i}
          type="lineArray"
          position={p.position}
          rotation={p.rotation}
          excursion={excursion * (0.85 + (i % 3) * 0.08)}
          vibration={0.9}
          warmLed={i === 0}
        />
      ))}
    </group>
  )
}
