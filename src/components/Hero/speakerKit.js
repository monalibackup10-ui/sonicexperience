import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { createContext, useContext } from 'react'
import { brandConfig } from '../../config/brandConfig.js'
import { SUB_DIMENSIONS } from '../../config/sceneConfig.js'
import { emblemSvgString } from './brand/logoGeometry.js'

/**
 * Shared, procedurally built speaker assets.
 *
 * Geometry is authored once per quality tier; every static part of a cabinet
 * (baffle, frames, bolts, rigging, ports…) is merged into a few buffers per
 * material so a whole cabinet costs a handful of draw calls. Only the moving
 * driver parts (surround, cone, dust cap) stay as separate meshes so they can
 * be animated independently of the rigid enclosure.
 */

const HALF_PI = Math.PI / 2

/* ---------------------------------------------------------------------- */
/* Helpers                                                                 */
/* ---------------------------------------------------------------------- */

/** Lathe a (radius, depth) profile around the Z axis so the part faces +Z. */
function latheZ(points, segments) {
  const g = new THREE.LatheGeometry(
    points.map(([r, z]) => new THREE.Vector2(r, z)),
    segments,
  )
  g.rotateX(HALF_PI)
  return g
}

/** Planar UVs (XY) so a printed logo maps cleanly onto a dome. */
function planarUV(g, radius) {
  const pos = g.attributes.position
  const uv = new Float32Array(pos.count * 2)
  for (let i = 0; i < pos.count; i++) {
    uv[i * 2] = pos.getX(i) / (radius * 2) + 0.5
    uv[i * 2 + 1] = pos.getY(i) / (radius * 2) + 0.5
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
  return g
}

const _m = new THREE.Matrix4()
const _q = new THREE.Quaternion()
const _e = new THREE.Euler()

/** Bake transformed copies of geometries into one non-indexed buffer. */
function merge(parts) {
  const prepared = parts.map(({ geo, pos = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1] }) => {
    let g = geo.index ? geo.toNonIndexed() : geo.clone()
    for (const key of Object.keys(g.attributes)) {
      if (!['position', 'normal', 'uv'].includes(key)) g.deleteAttribute(key)
    }
    const s = Array.isArray(scale) ? scale : [scale, scale, scale]
    _q.setFromEuler(_e.set(rot[0], rot[1], rot[2]))
    _m.compose(new THREE.Vector3(...pos), _q, new THREE.Vector3(...s))
    g.applyMatrix4(_m)
    return g
  })
  const merged = mergeGeometries(prepared, false)
  prepared.forEach((g) => g.dispose())
  return merged
}

/* ---------------------------------------------------------------------- */
/* Unit driver (outer frame radius = 1, facing +Z, front lip at z = 0)      */
/* ---------------------------------------------------------------------- */

function buildDriverParts(seg) {
  // Cast basket front lip — stepped profile catches rim light nicely
  const frame = latheZ(
    [
      [0.855, -0.01],
      [0.865, 0.02],
      [0.9, 0.032],
      [0.985, 0.032],
      [1.0, 0.018],
      [1.0, -0.03],
    ],
    seg,
  )

  // Rubber roll surround (half-torus profile)
  const surroundPts = []
  for (let i = 0; i <= 12; i++) {
    const a = Math.PI - (i / 12) * Math.PI
    surroundPts.push([0.79 + Math.cos(a) * 0.068, 0.006 + Math.sin(a) * 0.05])
  }
  const surround = latheZ(surroundPts.reverse(), seg)

  // Paper cone: curved flare with concentric stiffening ribs near the edge
  const conePts = []
  const coneSteps = 28
  for (let i = 0; i <= coneSteps; i++) {
    const t = i / coneSteps // 0 = neck, 1 = outer edge
    const r = 0.27 + t * (0.725 - 0.27)
    let z = -0.33 * Math.pow(1 - t, 1.35)
    if (t > 0.55) z += Math.sin((t - 0.55) * Math.PI * 9) * 0.0045
    conePts.push([r, z])
  }
  const cone = latheZ(conePts, seg)

  // Dust cap dome with planar UVs (logo print on the hero subwoofer)
  const capPts = []
  for (let i = 0; i <= 12; i++) {
    const t = i / 12
    const r = 0.3 * (1 - t) + 0.0001
    capPts.push([r, -0.33 + 0.11 * Math.sqrt(Math.max(0, 1 - Math.pow(r / 0.3, 2)))])
  }
  capPts.unshift([0.305, -0.335])
  const dustCap = planarUV(latheZ(capPts, seg), 0.3)

  // Polished outer trim ring
  const trim = new THREE.TorusGeometry(0.995, 0.014, 8, seg)

  // Mounting bolts
  const boltHead = new THREE.CylinderGeometry(0.022, 0.026, 0.02, 10)
  boltHead.rotateX(HALF_PI)
  const bolts = merge(
    Array.from({ length: 8 }, (_, i) => {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8
      return { geo: boltHead, pos: [Math.cos(a) * 0.94, Math.sin(a) * 0.94, 0.042] }
    }),
  )
  boltHead.dispose()

  // Dark cavity behind the cone
  const cavity = new THREE.CircleGeometry(0.8, Math.max(16, seg / 2))
  cavity.translate(0, 0, -0.36)

  return { frame, surround, cone, dustCap, trim, bolts, cavity }
}

/** Static (non-moving) parts of a driver placed at x,y,z with radius r. */
function driverStatic(parts, x, y, z, r) {
  return {
    metal: [
      { geo: parts.frame, pos: [x, y, z], scale: r },
      { geo: parts.trim, pos: [x, y, z], scale: r },
      { geo: parts.bolts, pos: [x, y, z], scale: r },
    ],
    dark: [{ geo: parts.cavity, pos: [x, y, z], scale: r }],
  }
}

/** Rectangular horn / waveguide (frustum, wide mouth toward +Z). */
function buildHorn() {
  const g = new THREE.CylinderGeometry(Math.SQRT1_2, 0.16, 1, 4, 1, true)
  g.rotateX(HALF_PI)
  g.rotateZ(Math.PI / 4)
  return g
}


/**
 * Front baffle with real cut-outs (drivers, horns, ports) extruded to `depth`,
 * so recessed cones and horns are visible through the panel. Front face at z = 0.
 */
function baffle(W, H, depth, holes, curveSegments = 32) {
  const shape = new THREE.Shape()
  shape.moveTo(-W / 2, -H / 2)
  shape.lineTo(W / 2, -H / 2)
  shape.lineTo(W / 2, H / 2)
  shape.lineTo(-W / 2, H / 2)
  shape.closePath()
  for (const h of holes) {
    const path = new THREE.Path()
    if (h.r) {
      path.absarc(h.x, h.y, h.r, 0, Math.PI * 2, true)
    } else {
      path.moveTo(h.x - h.w / 2, h.y - h.h / 2)
      path.lineTo(h.x - h.w / 2, h.y + h.h / 2)
      path.lineTo(h.x + h.w / 2, h.y + h.h / 2)
      path.lineTo(h.x + h.w / 2, h.y - h.h / 2)
      path.closePath()
    }
    shape.holes.push(path)
  }
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments })
  g.translate(0, 0, -depth)
  return g
}

/** Rounded body shortened by the baffle depth so the baffle forms the front. */
function body(W, H, D, bd, radius, segments = 2) {
  const g = new RoundedBoxGeometry(W, H, D - bd, segments, radius)
  g.translate(0, 0, -bd / 2)
  return g
}

/* ---------------------------------------------------------------------- */
/* Cabinet blueprints                                                      */
/* ---------------------------------------------------------------------- */

export const LINE_ARRAY_CABINET = { width: 2.0, height: 0.52, depth: 1.15 }
export const SUPPORT_CABINET = { width: 1.0, height: 1.55, depth: 0.9 }
export const BG_SUB_CABINET = { width: 1.9, height: 0.95, depth: 1.3 }

function buildCabinets(parts, box, horn) {
  const cabinets = {}

  /* --- Line-array element: woofer | horn | woofer, rigging plates --- */
  {
    const { width: W, height: H, depth: D } = LINE_ARRAY_CABINET
    const fz = D / 2 + 0.012
    const wr = 0.205
    const drivers = [
      { x: -0.58, y: 0, z: fz, r: wr },
      { x: 0.58, y: 0, z: fz, r: wr },
    ]
    const metal = []
    const bd = 0.26
    const panel = baffle(W - 0.03, H - 0.03, bd, [
      ...drivers.map((d) => ({ x: d.x, y: d.y, r: d.r * 0.9 })),
      { x: 0, y: 0, w: 0.48, h: H - 0.11 },
    ])
    const dark = [
      { geo: panel, pos: [0, 0, D / 2] },
      { geo: box, pos: [0, 0, D / 2 - 0.2], scale: [0.04, H - 0.18, 0.02] }, // horn throat slot
    ]
    drivers.forEach((d) => {
      const s = driverStatic(parts, d.x, d.y, d.z, d.r)
      metal.push(...s.metal)
      dark.push(...s.dark)
    })
    for (const side of [-1, 1]) {
      metal.push({ geo: box, pos: [side * (W / 2 + 0.014), 0, -0.08], scale: [0.026, H * 0.86, D * 0.72] })
      for (const pz of [0.2, -0.38]) {
        metal.push({ geo: box, pos: [side * (W / 2 + 0.03), H * 0.3, pz], scale: [0.02, 0.06, 0.06] })
        metal.push({ geo: box, pos: [side * (W / 2 + 0.03), -H * 0.3, pz], scale: [0.02, 0.06, 0.06] })
      }
    }
    // Horn bezel
    metal.push({ geo: box, pos: [0, (H - 0.1) / 2, D / 2 + 0.008], scale: [0.5, 0.012, 0.01] })
    metal.push({ geo: box, pos: [0, -(H - 0.1) / 2, D / 2 + 0.008], scale: [0.5, 0.012, 0.01] })

    panel.dispose()
    cabinets.lineArray = {
      body: body(W, H, D, bd, 0.028),
      metal: merge(metal),
      dark: merge(dark),
      horn: merge([{ geo: horn, pos: [0, 0, D / 2 - 0.1], scale: [0.48, H - 0.11, 0.22] }]),
      led: merge([{ geo: box, pos: [W / 2 - 0.16, -H / 2 + 0.06, D / 2 + 0.012], scale: [0.05, 0.012, 0.004] }]),
      drivers,
    }
  }

  /* --- Hero subwoofer: one large driver, slot port, corner protectors --- */
  {
    const { width: W, height: H, depth: D, driverRadius, driverOffsetY } = SUB_DIMENSIONS
    const fz = D / 2 + 0.02
    const drivers = [{ x: 0, y: driverOffsetY, z: fz, r: driverRadius, hero: true }]
    const s = driverStatic(parts, 0, driverOffsetY, fz, driverRadius)
    const metal = [...s.metal]
    const bd = 0.42
    const panel = baffle(W - 0.04, H - 0.04, bd, [
      { x: 0, y: driverOffsetY, r: driverRadius * 0.9 },
      { x: 0, y: -H / 2 + 0.2, w: W - 0.6, h: 0.11 },
    ], 64)
    const dark = [
      ...s.dark,
      { geo: panel, pos: [0, 0, D / 2] },
      { geo: box, pos: [0, -H / 2 + 0.2, D / 2 - bd + 0.01], scale: [W - 0.6, 0.11, 0.02] }, // port back
    ]
    // Port lip
    metal.push({ geo: box, pos: [0, -H / 2 + 0.265, D / 2 + 0.014], scale: [W - 0.56, 0.012, 0.012] })
    metal.push({ geo: box, pos: [0, -H / 2 + 0.135, D / 2 + 0.014], scale: [W - 0.56, 0.012, 0.012] })
    // Outer mounting ring around the driver (heavy flange)
    metal.push({
      geo: parts.trim,
      pos: [0, driverOffsetY, fz + 0.006],
      scale: [driverRadius * 1.06, driverRadius * 1.06, driverRadius * 1.6],
    })
    // Corner protectors
    for (const sx of [-1, 1]) {
      for (const sy of [-1, 1]) {
        metal.push({ geo: box, pos: [sx * (W / 2 - 0.07), sy * (H / 2 - 0.07), D / 2 + 0.02], scale: [0.17, 0.17, 0.05] })
        metal.push({ geo: box, pos: [sx * (W / 2 + 0.005), sy * (H / 2 - 0.07), D / 2 - 0.07], scale: [0.03, 0.17, 0.17] })
      }
      // side handle
      metal.push({ geo: box, pos: [sx * (W / 2 + 0.02), 0.25, 0], scale: [0.04, 0.08, 0.5] })
    }
    panel.dispose()
    cabinets.sub = {
      body: body(W, H, D, bd, 0.06, 3),
      metal: merge(metal),
      dark: merge(dark),
      led: merge([{ geo: box, pos: [0, -H / 2 + 0.07, D / 2 + 0.016], scale: [W - 0.9, 0.01, 0.004] }]),
      drivers,
    }
  }

  /* --- Supporting 2-way cabinet: 15" woofer + horn --- */
  {
    const { width: W, height: H, depth: D } = SUPPORT_CABINET
    const fz = D / 2 + 0.012
    const drivers = [{ x: 0, y: -H / 2 + 0.56, z: fz, r: 0.41 }]
    const s = driverStatic(parts, 0, -H / 2 + 0.56, fz, 0.41)
    const bd = 0.3
    const panel = baffle(W - 0.03, H - 0.03, bd, [
      { x: 0, y: -H / 2 + 0.56, r: 0.41 * 0.9 },
      { x: 0, y: H / 2 - 0.36, w: 0.64, h: 0.32 },
    ])
    cabinets.support = {
      body: body(W, H, D, bd, 0.04),
      metal: merge([
        ...s.metal,
        { geo: box, pos: [0, H / 2 - 0.36 + 0.17, D / 2 + 0.008], scale: [0.66, 0.012, 0.01] },
        { geo: box, pos: [0, H / 2 - 0.36 - 0.17, D / 2 + 0.008], scale: [0.66, 0.012, 0.01] },
      ]),
      dark: merge([...s.dark, { geo: panel, pos: [0, 0, D / 2] }]),
      horn: merge([{ geo: horn, pos: [0, H / 2 - 0.36, D / 2 - 0.12], scale: [0.64, 0.32, 0.26] }]),
      led: merge([{ geo: box, pos: [0, -H / 2 + 0.07, D / 2 + 0.012], scale: [0.06, 0.012, 0.004] }]),
      drivers,
    }
    panel.dispose()
  }

  /* --- Background double-18 sub --- */
  {
    const { width: W, height: H, depth: D } = BG_SUB_CABINET
    const fz = D / 2 + 0.012
    const drivers = [
      { x: -0.46, y: 0, z: fz, r: 0.38 },
      { x: 0.46, y: 0, z: fz, r: 0.38 },
    ]
    const metal = []
    const bd = 0.16
    const panel = baffle(W - 0.03, H - 0.03, bd, drivers.map((d) => ({ x: d.x, y: d.y, r: d.r * 0.9 })))
    const dark = [{ geo: panel, pos: [0, 0, D / 2] }]
    drivers.forEach((d) => {
      const st = driverStatic(parts, d.x, d.y, d.z, d.r)
      metal.push(...st.metal)
      dark.push(...st.dark)
    })
    panel.dispose()
    cabinets.bgSub = {
      body: body(W, H, D, bd, 0.04),
      metal: merge(metal),
      dark: merge(dark),
      drivers,
    }
  }

  return cabinets
}

/* ---------------------------------------------------------------------- */
/* Materials                                                               */
/* ---------------------------------------------------------------------- */

function buildMaterials() {
  const c = brandConfig.colors
  const logoColors = brandConfig.logo[brandConfig.variant].emblem

  const logoTexture = new THREE.TextureLoader().load(
    `data:image/svg+xml;charset=utf-8,${encodeURIComponent(emblemSvgString(logoColors, 512))}`,
  )
  logoTexture.colorSpace = THREE.SRGBColorSpace
  logoTexture.anisotropy = 4

  return {
    cabinet: new THREE.MeshStandardMaterial({ color: '#0d0f13', roughness: 0.74, metalness: 0.18, envMapIntensity: 0.6 }),
    baffle: new THREE.MeshStandardMaterial({ color: '#050608', roughness: 0.93, metalness: 0.05 }),
    metal: new THREE.MeshStandardMaterial({ color: '#3a3f48', roughness: 0.3, metalness: 0.95, envMapIntensity: 1.1 }),
    rubber: new THREE.MeshStandardMaterial({ color: '#0a0b0d', roughness: 0.5, metalness: 0.05, side: THREE.DoubleSide }),
    cone: new THREE.MeshPhysicalMaterial({
      color: '#15181d',
      roughness: 0.6,
      metalness: 0.15,
      clearcoat: 0.35,
      clearcoatRoughness: 0.45,
      side: THREE.DoubleSide,
    }),
    dustCap: new THREE.MeshPhysicalMaterial({ color: '#20242b', roughness: 0.25, metalness: 0.7, clearcoat: 0.9, clearcoatRoughness: 0.2 }),
    logoCap: new THREE.MeshPhysicalMaterial({
      color: '#ffffff',
      map: logoTexture,
      emissive: '#ffffff',
      emissiveMap: logoTexture,
      emissiveIntensity: 0.25,
      roughness: 0.3,
      metalness: 0.4,
      clearcoat: 1,
      clearcoatRoughness: 0.15,
    }),
    horn: new THREE.MeshStandardMaterial({ color: '#101317', roughness: 0.42, metalness: 0.55, side: THREE.DoubleSide }),
    led: new THREE.MeshBasicMaterial({ color: c.accent, toneMapped: false }),
    ledWarm: new THREE.MeshBasicMaterial({ color: c.warm, toneMapped: false }),
    _textures: [logoTexture],
  }
}

/* ---------------------------------------------------------------------- */
/* Kit factory + React context                                             */
/* ---------------------------------------------------------------------- */

export function createSpeakerKit(segments = 64) {
  const parts = buildDriverParts(segments)
  const box = new THREE.BoxGeometry(1, 1, 1)
  const horn = buildHorn()
  const cabinets = buildCabinets(parts, box, horn)
  const materials = buildMaterials()
  const flyBar = new THREE.BoxGeometry(1, 1, 1)
  const cable = new THREE.CylinderGeometry(0.012, 0.012, 1, 6)

  const kit = {
    driver: { surround: parts.surround, cone: parts.cone, dustCap: parts.dustCap },
    cabinets,
    box: flyBar,
    cable,
    materials,
    dispose() {
      Object.values(parts).forEach((g) => g.dispose())
      box.dispose()
      horn.dispose()
      flyBar.dispose()
      cable.dispose()
      Object.values(cabinets).forEach((cab) =>
        Object.values(cab).forEach((g) => g?.isBufferGeometry && g.dispose()),
      )
      Object.entries(materials).forEach(([k, m]) => {
        if (k === '_textures') m.forEach((t) => t.dispose())
        else m.dispose()
      })
    },
  }
  return kit
}

export const SpeakerKitContext = createContext(null)
export const useSpeakerKit = () => useContext(SpeakerKitContext)
