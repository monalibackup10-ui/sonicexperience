import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import Subwoofer from './Subwoofer.jsx'
import LineArray from './LineArray.jsx'
import Cabinet from './Cabinet.jsx'
import DropIn from './DropIn.jsx'
import { BG_SUB_CABINET, SUPPORT_CABINET, SpeakerKitContext, createSpeakerKit } from './speakerKit.js'
import { SUB_DIMENSIONS, sceneConfig } from '../../config/sceneConfig.js'

/**
 * Arranges the full rig in layered depth:
 *  - midground: hero subwoofer, flown line arrays, toed-in support cabinets
 *  - background: sub stacks and distant hangs, swallowed by haze
 *
 * Opening: flown arrays are lowered from the rigging, the stacks and support
 * cabinets drop in one by one, and finally the hero sub slams down.
 * The whole rig turns slightly toward the pointer for a tactile 3D feel.
 */
export default function SpeakerSystem({ layout, quality, pointer, reducedMotion }) {
  const kit = useMemo(() => createSpeakerKit(quality.driverSegments), [quality.driverSegments])
  useEffect(() => () => kit.dispose(), [kit])
  const d = sceneConfig.intro.drops
  const rig = useRef()
  const tall = layout.key === 'tall'
  const fly = tall ? 10 : 7.5 // how far flown arrays travel down
  const drop = tall ? 11 : 9.5 // fall height for ground-stacked boxes

  useFrame((_, delta) => {
    if (!rig.current || !pointer || reducedMotion) return
    const p = pointer.current
    const target = p.active ? p.x * 0.075 : 0
    rig.current.rotation.y = THREE.MathUtils.damp(rig.current.rotation.y, target, 2.4, delta)
  })

  const [sx, sy, sz] = layout.sub.position
  const subScale = layout.sub.scale

  return (
    <SpeakerKitContext.Provider value={kit}>
      <group ref={rig}>
        <DropIn
          delay={d.sub}
          duration={d.subFall}
          height={drop}
          land={1}
          landAt={[sx, layout.floorY, sz]}
          radius={(SUB_DIMENSIONS.width / 2) * subScale}
          reducedMotion={reducedMotion}
        >
          <Subwoofer position={layout.sub.position} scale={subScale} />
        </DropIn>

        {layout.lineArrays.map((a, i) => (
          <DropIn
            key={`la-${i}`}
            mode="lower"
            delay={d.arrays + i * 0.12}
            duration={d.arraysDuration}
            height={fly}
            reducedMotion={reducedMotion}
          >
            <LineArray {...a} />
          </DropIn>
        ))}

        {quality.supports &&
          layout.supports.map((s, i) => (
            <DropIn
              key={`sup-${i}`}
              delay={d.supports + i * d.supportStagger}
              duration={0.5}
              height={drop}
              land={0.42}
              landAt={[s.position[0], layout.floorY, s.position[2]]}
              radius={0.55 * s.scale}
              reducedMotion={reducedMotion}
            >
              <Cabinet
                type="support"
                position={[s.position[0], s.position[1] + (SUPPORT_CABINET.height / 2) * s.scale, s.position[2]]}
                rotation={[-0.04, s.rotationY, 0]}
                scale={s.scale}
                excursion={0.6}
                vibration={0.5}
              />
            </DropIn>
          ))}
      </group>

      {quality.background && (
        <group>
          {layout.background.stacks.map((s, i) => (
            <group key={`stack-${i}`} position={s.position} rotation={[0, s.rotationY, 0]}>
              {Array.from({ length: s.count }, (_, k) => (
                <DropIn
                  key={k}
                  delay={d.bgStacks + (k * 2 + i) * d.bgStackStagger}
                  duration={0.45}
                  height={drop}
                  land={k === 0 ? 0.22 : 0}
                  landAt={[s.position[0], layout.floorY, s.position[2]]}
                  radius={0.9}
                  reducedMotion={reducedMotion}
                >
                  <Cabinet
                    type="bgSub"
                    position={[0, BG_SUB_CABINET.height * (k + 0.5) + k * 0.01, 0]}
                    rotation={[0, (k % 2 ? 1 : -1) * 0.025, 0]}
                    excursion={0.8}
                  />
                </DropIn>
              ))}
            </group>
          ))}
          {layout.background.arrays.map((a, i) => (
            <DropIn key={`bga-${i}`} mode="lower" delay={d.bgArrays} duration={2} height={fly} reducedMotion={reducedMotion}>
              <LineArray {...a} excursion={0.4} />
            </DropIn>
          ))}
        </group>
      )}
    </SpeakerKitContext.Provider>
  )
}
