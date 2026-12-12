import { useFrame } from '@react-three/fiber'
import { useBassSimulation } from '../../hooks/useBassSimulation.js'

/**
 * Drives the bass engine from the render loop. Negative priority → the engine
 * updates before any visual component reads it in the same frame.
 */
export default function BassDriver() {
  const engine = useBassSimulation()
  useFrame((_, delta) => engine.update(delta), -10)
  return null
}
