import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer } from '@react-three/drei'
import { useBassSimulation } from '../../hooks/useBassSimulation.js'
import { brandConfig } from '../../config/brandConfig.js'

const ss = THREE.MathUtils.smoothstep

/**
 * Cinematic studio lighting.
 *  - Locally rendered environment (Lightformers, no HDR download) gives the
 *    metal frames and cone clear-coat their reflections.
 *  - Strong coloured rim lights carve the cabinets out of the dark.
 *  - A narrow key "cone light" controls the highlight on the hero driver.
 *  - The intro reveals silhouettes first (rims), then key/ambient.
 *  - Bass hits briefly lift rim, key and back light intensity.
 */
/** 1 at chapter k, fading to 0 one chapter away */
const weight = (c, k) => Math.max(0, 1 - Math.abs(c - k))

export default function Lighting({ origin, focus, scroll, reducedMotion }) {
  const engine = useBassSimulation()
  const scene = useThree((s) => s.scene)
  const c = brandConfig.colors

  const ambient = useRef()
  const key = useRef()
  const coneLight = useRef()
  const rimL = useRef()
  const rimR = useRef()
  const back = useRef()
  const warm = useRef()
  const fill = useRef()
  const arraySpot = useRef()
  const chapter = useRef(0)

  const target = useMemo(() => {
    const o = new THREE.Object3D()
    o.position.set(...origin)
    return o
  }, [origin])

  const focusTarget = useMemo(() => {
    const o = new THREE.Object3D()
    o.position.set(...focus)
    return o
  }, [focus])

  useFrame((_, delta) => {
    chapter.current = THREE.MathUtils.damp(chapter.current, scroll?.current.chapter ?? 0, 3, delta)
    const wSystems = weight(chapter.current, 2)
    const wEvents = weight(chapter.current, 3)
    const i = engine.intro
    const silhouette = ss(i, 0.02, 0.38)
    const reveal = ss(i, 0.22, 0.75)
    const flashScale = reducedMotion ? 0.3 : 1
    const kick = Math.min(engine.kick, 1.2) * flashScale
    const drop = engine.drop * flashScale

    ambient.current.intensity = 0.08 + reveal * 0.22
    fill.current.intensity = reveal * 0.55
    key.current.intensity = reveal * (3.2 + kick * 1.4 + drop * 1.6)
    coneLight.current.intensity = reveal * (2.2 + kick * 3)
    rimL.current.intensity = silhouette * (7 + kick * 4 + drop * 5)
    rimR.current.intensity = silhouette * (6 + kick * 3.5 + drop * 4.5)
    back.current.intensity = silhouette * (2.2 + kick * 4 + drop * 3)
    warm.current.intensity = reveal * (1.6 + kick * 2)
    arraySpot.current.intensity = reveal * wSystems * (5 + kick * 3)
    rimL.current.intensity *= 1 + wEvents * 0.6
    rimR.current.intensity *= 1 + wEvents * 0.6
    scene.environmentIntensity = 0.25 + reveal * 0.75 + kick * 0.2
  })

  return (
    <>
      <primitive object={target} />
      <primitive object={focusTarget} />
      {/* finds the flown line array during the Systems chapter */}
      <spotLight
        ref={arraySpot}
        position={[focus[0] + 5, focus[1] + 4, focus[2] + 6]}
        angle={0.32}
        penumbra={0.9}
        decay={0}
        color="#dbe8ff"
        target={focusTarget}
        intensity={0}
      />
      <ambientLight ref={ambient} color="#9fb4d6" intensity={0} />
      {/* broad cool top fill to read the cabinet forms */}
      <directionalLight ref={fill} position={[2, 8, 6]} color="#cfdcf5" intensity={0} />

      {/* soft overhead key */}
      <spotLight
        ref={key}
        position={[1.5, 9, 8]}
        angle={0.42}
        penumbra={0.9}
        decay={0}
        color="#e8f1ff"
        target={target}
        intensity={0}
      />
      {/* controlled highlight on the hero cone */}
      <spotLight
        ref={coneLight}
        position={[-3.5, 3.5, 7]}
        angle={0.2}
        penumbra={1}
        decay={0}
        color="#ffffff"
        target={target}
        intensity={0}
      />
      {/* strong coloured rims from behind */}
      <spotLight ref={rimL} position={[-7, 6, -6]} angle={0.75} target={target} penumbra={0.8} decay={0} color={c.accent} intensity={0} />
      <spotLight ref={rimR} position={[7, 5, -6]} angle={0.75} target={target} penumbra={0.8} decay={0} color={c.accentDeep} intensity={0} />
      {/* glow behind the subwoofer */}
      <pointLight ref={back} position={[origin[0], origin[1] + 0.5, origin[2] - 3.4]} distance={10} decay={1} color={c.accent} intensity={0} />
      {/* secondary brand colour (warm logo variant), low and subtle */}
      <pointLight ref={warm} position={[-3.2, 0.6, -3.2]} distance={7} decay={1} color={c.warm} intensity={0} />

      <Environment resolution={128} frames={1}>
        <Lightformer form="rect" intensity={2.2} color="#dfe9ff" position={[0, 6, 2]} rotation-x={Math.PI / 2} scale={[10, 2, 1]} />
        <Lightformer form="rect" intensity={3} color={c.accent} position={[-6, 1, 1]} rotation-y={Math.PI / 2} scale={[0.6, 6, 1]} />
        <Lightformer form="rect" intensity={2.4} color={c.accentDeep} position={[6, 1, 1]} rotation-y={-Math.PI / 2} scale={[0.6, 6, 1]} />
        <Lightformer form="rect" intensity={1} color="#ffffff" position={[0, 1, 8]} scale={[6, 0.4, 1]} />
        <Lightformer form="ring" intensity={0.8} color={c.warm} position={[0, -2, -6]} scale={3} />
      </Environment>
    </>
  )
}
