import { useMemo, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { ContactShadows, MeshReflectorMaterial, PerformanceMonitor } from '@react-three/drei'
import { BassContext } from '../../hooks/useBassSimulation.js'
import BassDriver from './BassDriver.jsx'
import { brandConfig } from '../../config/brandConfig.js'
import { getLayout, getSubOrigin } from '../../config/sceneConfig.js'
import SpeakerSystem from './SpeakerSystem.jsx'
import ParticleField from './ParticleField.jsx'
import SoundWaves from './SoundWaves.jsx'
import Lighting from './Lighting.jsx'
import Atmosphere from './Atmosphere.jsx'
import CameraController from './CameraController.jsx'
import StageRig from './StageRig.jsx'
import LandingDust from './LandingDust.jsx'
import { sceneConfig } from '../../config/sceneConfig.js'

/** Fires once the first frames have rendered (shaders compiled), then starts the engine. */
function ReadySignal({ engine, onReady }) {
  const frames = useRef(0)
  const done = useRef(false)
  useFrame(() => {
    if (done.current) return
    frames.current++
    if (frames.current >= 2) {
      done.current = true
      engine.start()
      onReady?.()
    }
  })
  return null
}

/**
 * Contact shadows are baked once (frames=1) — so wait until the rig has landed.
 */
function LateShadows({ engine, floorY, reducedMotion }) {
  const d = sceneConfig.intro.drops
  const settle = reducedMotion ? 0 : d.sub + d.subFall + 0.5
  const [show, setShow] = useState(false)
  useFrame(() => {
    if (!show && engine.running && engine.time >= settle) setShow(true)
  })
  if (!show) return null
  return (
    <ContactShadows
      position={[0, floorY + 0.005, 0]}
      scale={16}
      blur={2.4}
      far={3}
      opacity={0.75}
      resolution={512}
      frames={1}
      color="#000000"
    />
  )
}

function Floor({ y, reflections }) {
  return (
    <mesh rotation-x={-Math.PI / 2} position={[0, y, 0]}>
      <planeGeometry args={[70, 70]} />
      {reflections ? (
        <MeshReflectorMaterial
          resolution={512}
          blur={[420, 120]}
          mixBlur={1}
          mixStrength={5}
          mixContrast={1}
          roughness={0.9}
          depthScale={1.1}
          minDepthThreshold={0.4}
          maxDepthThreshold={1.4}
          color="#07090d"
          metalness={0.55}
          mirror={0}
        />
      ) : (
        <meshStandardMaterial color="#07090d" roughness={0.82} metalness={0.4} />
      )}
    </mesh>
  )
}

/**
 * The complete 3D hero scene. Lives inside <Canvas>; receives the engine from
 * <Hero /> and provides it to every animated component.
 */
export default function AudioScene({ engine, quality, tier, pointer, scroll, reducedMotion, degraded, onDecline, onIncline, onReady }) {
  const size = useThree((s) => s.size)
  const aspect = size.width / Math.max(1, size.height)
  const layoutKey = getLayout(aspect).key
  // only rebuild the composition when crossing a breakpoint
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const layout = useMemo(() => getLayout(aspect), [layoutKey])
  const origin = useMemo(() => getSubOrigin(layout), [layout])
  const focus = useMemo(() => {
    const la = layout.lineArrays[0]
    return [la.position[0], la.position[1] - la.cabinets * 0.52 * la.scale * 0.55, la.position[2]]
  }, [layout])
  const bg = brandConfig.colors.background
  const reflections = quality.reflections && tier === 'high' && !degraded

  return (
    <BassContext.Provider value={engine}>
      <color attach="background" args={[bg]} />
      <fogExp2 attach="fog" args={[bg, layout.key === 'tall' ? 0.04 : 0.047]} />
      <PerformanceMonitor onDecline={onDecline} onIncline={onIncline} flipflops={3} />

      <BassDriver />
      <ReadySignal engine={engine} onReady={onReady} />
      <CameraController layout={layout} pointer={pointer} parallax={quality.parallax} scroll={scroll} reducedMotion={reducedMotion} />

      <Lighting origin={origin} focus={focus} scroll={scroll} reducedMotion={reducedMotion} />
      <Atmosphere showStreaks={tier !== 'low'} scroll={scroll} reducedMotion={reducedMotion} />

      <StageRig layout={layout} tier={tier} scroll={scroll} reducedMotion={reducedMotion} />
      <SpeakerSystem layout={layout} quality={quality} pointer={pointer} reducedMotion={reducedMotion} />
      <Floor y={layout.floorY} reflections={reflections} />
      {tier !== 'low' && <LateShadows engine={engine} floorY={layout.floorY} reducedMotion={reducedMotion} />}
      <LandingDust count={tier === 'low' ? 400 : 900} />

      <SoundWaves origin={origin} floorY={layout.floorY} subScale={layout.sub.scale} reducedMotion={reducedMotion} />
      <ParticleField layout={layout} origin={origin} quality={quality} pointer={pointer} reducedMotion={reducedMotion} />
    </BassContext.Provider>
  )
}
