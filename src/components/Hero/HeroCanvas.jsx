import { useCallback, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import * as THREE from 'three'
import AudioScene from './AudioScene.jsx'

/**
 * WebGL canvas with adaptive resolution: the pixel ratio starts at the tier's
 * maximum and steps down (and expensive reflections switch off) when the
 * PerformanceMonitor detects sustained frame drops.
 */
export default function HeroCanvas({ engine, tier, quality, pointer, scroll, reducedMotion, active, onReady, onContextLost }) {
  const [minDpr, maxDpr] = quality.dpr
  const deviceDpr = typeof window !== 'undefined' ? window.devicePixelRatio : 1
  const [dpr, setDpr] = useState(Math.min(maxDpr, deviceDpr))
  const [degraded, setDegraded] = useState(false)

  const onDecline = useCallback(() => {
    setDegraded(true)
    setDpr((d) => Math.max(minDpr, d - 0.25))
  }, [minDpr])
  const onIncline = useCallback(() => {
    setDpr((d) => Math.min(maxDpr, deviceDpr, d + 0.25))
  }, [maxDpr, deviceDpr])

  const onCreated = useCallback(
    ({ gl }) => {
      gl.domElement.addEventListener('webglcontextlost', (e) => {
        e.preventDefault()
        onContextLost?.()
      })
    },
    [onContextLost],
  )

  return (
    <Canvas
      className="se-hero__canvas"
      dpr={dpr}
      frameloop={active ? 'always' : 'never'}
      camera={{ fov: 32, near: 0.1, far: 80, position: [0, 0.5, 13] }}
      gl={{
        antialias: quality.antialias,
        powerPreference: 'high-performance',
        alpha: false,
        stencil: false,
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.05,
      }}
      onCreated={onCreated}
    >
      <AudioScene
        engine={engine}
        quality={quality}
        tier={tier}
        pointer={pointer}
        scroll={scroll}
        reducedMotion={reducedMotion}
        degraded={degraded}
        onDecline={onDecline}
        onIncline={onIncline}
        onReady={onReady}
      />
    </Canvas>
  )
}
