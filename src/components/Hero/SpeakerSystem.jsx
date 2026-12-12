import { useEffect, useMemo } from 'react'
import Subwoofer from './Subwoofer.jsx'
import LineArray from './LineArray.jsx'
import Cabinet from './Cabinet.jsx'
import { BG_SUB_CABINET, SUPPORT_CABINET, SpeakerKitContext, createSpeakerKit } from './speakerKit.js'

/**
 * Arranges the full rig in layered depth:
 *  - midground: hero subwoofer, flown line arrays, toed-in support cabinets
 *  - background: sub stacks and distant hangs, swallowed by haze
 */
export default function SpeakerSystem({ layout, quality }) {
  const kit = useMemo(() => createSpeakerKit(quality.driverSegments), [quality.driverSegments])
  useEffect(() => () => kit.dispose(), [kit])

  return (
    <SpeakerKitContext.Provider value={kit}>
      <Subwoofer position={layout.sub.position} scale={layout.sub.scale} />

      {layout.lineArrays.map((a, i) => (
        <LineArray key={`la-${i}`} {...a} />
      ))}

      {quality.supports &&
        layout.supports.map((s, i) => (
          <Cabinet
            key={`sup-${i}`}
            type="support"
            position={[s.position[0], s.position[1] + (SUPPORT_CABINET.height / 2) * s.scale, s.position[2]]}
            rotation={[-0.04, s.rotationY, 0]}
            scale={s.scale}
            excursion={0.6}
            vibration={0.5}
          />
        ))}

      {quality.background && (
        <group>
          {layout.background.stacks.map((s, i) => (
            <group key={`stack-${i}`} position={s.position} rotation={[0, s.rotationY, 0]}>
              {Array.from({ length: s.count }, (_, k) => (
                <Cabinet
                  key={k}
                  type="bgSub"
                  position={[0, BG_SUB_CABINET.height * (k + 0.5) + k * 0.01, 0]}
                  rotation={[0, (k % 2 ? 1 : -1) * 0.025, 0]}
                  excursion={0.8}
                />
              ))}
            </group>
          ))}
          {layout.background.arrays.map((a, i) => (
            <LineArray key={`bga-${i}`} {...a} excursion={0.4} />
          ))}
        </group>
      )}
    </SpeakerKitContext.Provider>
  )
}
