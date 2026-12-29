import { gamingTabletopShape } from './furniture-geometry'
import { chaiseCenter, optionCount, type FurnitureOptions } from './furniture-options'
import { SceneViewer } from './SceneViewer'
import { extend, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import { MathUtils, type Group } from 'three'

export type FurnitureShape = 'cabinet' | 'dresser' | 'sofa' | 'table' | 'shelving'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

const RoundedBox = extend(RoundedBoxGeometry)

type Vec = [number, number, number]
type Props = { shape: FurnitureShape; width: number; height: number; depth: number; color: string; options: FurnitureOptions }

function Piece({ size, at, color, soft = false }: { size: Vec; at: Vec; color: string; soft?: boolean }) {
  return <mesh position={at}>{soft ? <RoundedBox args={[...size, 3, .035]} /> : <boxGeometry args={size} />}<meshStandardMaterial color={color} roughness={.76} /></mesh>
}

function ObjectModel({ shape, width, height, depth, color, options, angle, drawersOpen }: Props & { angle: number; drawersOpen: boolean }) {
  const turn = useRef<Group>(null)
  const drawers = useRef<Group>(null)
  const invalidate = useThree(state => state.invalidate)
  const target = MathUtils.degToRad(angle)
  useEffect(() => { invalidate() }, [target, drawersOpen, invalidate])
  useFrame((_, dt) => {
    const group = turn.current
    const bank = drawers.current
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    const step = (from: number, to: number) => reduced || Math.abs(to - from) < .002
      ? to : MathUtils.damp(from, to, 11, Math.min(.05, dt))
    if (group && group.rotation.y !== target) {
      group.rotation.y = step(group.rotation.y, target)
      if (group.rotation.y !== target) invalidate()
    }
    const travel = drawersOpen ? depth * .00055 : 0
    if (bank && bank.position.z !== travel) {
      bank.position.z = step(bank.position.z, travel)
      if (bank.position.z !== travel) invalidate()
    }
  })
  const w = width / 1000
  const h = height / 1000
  const fullDepth = depth / 1000
  const detail = optionCount(options)
  const tabletop = options.kind === 'table' ? options.tabletop : undefined
  const chaise = options.kind === 'sofa' && options.chaise !== 'straight'
    ? chaiseCenter(w, .93, fullDepth, options.chaise) : undefined
  const d = chaise ? .93 : fullDepth
  const extension = chaise?.extension ?? 0
  const gamingTop = useMemo(() => tabletop === 'gaming' ? gamingTabletopShape(w, d) : undefined, [tabletop, w, d])
  const board = .025
  const feet = .085
  const furnitureLegs = (height: number) => [-1, 1].flatMap(x => [-1, 1].map(z => (
    <Piece key={x + ':' + z} size={[.055, height, .055]} at={[x * w * (tabletop === 'oval' ? .29 : .42), height / 2, z * d * (tabletop === 'oval' ? .29 : .38)]} color="#46382e" />
  )))

  return <group ref={turn} position={[0, -h / 2, 0]}>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -.006, 0]} scale={[w * .68, d * .9, 1]}>
      <circleGeometry args={[1, 48]} /><meshBasicMaterial color="#594a3d" transparent opacity={.13} depthWrite={false} />
    </mesh>
    {shape === 'sofa' ? <group position={[0, 0, -extension / 2]}>
      {furnitureLegs(feet)}
      <Piece soft size={[w, h * .22, d * .94]} at={[0, feet + h * .11, 0]} color={color} />
      {[-1, 1].map(side => <Piece soft key={side} size={[.16, h * .5, d]} at={[side * (w / 2 - .08), feet + h * .25, 0]} color={color} />)}
      {Array.from({ length: detail }, (_, index) => {
        const span = (w - .32) / detail
        const x = -w / 2 + .16 + span * (index + .5)
        return <group key={index}>
          <Piece soft size={[span - .014, h * .15, d * .67]} at={[x, feet + h * .29, d * .065]} color={color} />
          <Piece soft size={[span - .014, h * .49, d * .23]} at={[x, h * .755, -d * .36]} color={color} />
        </group>
      })}
      {chaise && <group position={[chaise.x, 0, chaise.z]}>
        <Piece soft size={[.76, h * .22, extension + .035]} at={[0, feet + h * .11, -.012]} color={color} />
        <Piece soft size={[.72, h * .15, extension + .03]} at={[0, feet + h * .29, -.012]} color={color} />
        {[-1, 1].map(side => <Piece key={side} size={[.048, feet, .048]} at={[side * .29, feet / 2, extension * .38]} color="#46382e" />)}
      </group>}
    </group> : shape === 'table' ? <>
      {furnitureLegs(h - .055)}
      {gamingTop ? <mesh position={[0, h, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <extrudeGeometry args={[gamingTop, { depth: .049, bevelEnabled: true, bevelSize: .003, bevelThickness: .003, bevelSegments: 2, curveSegments: 24 }]} />
        <meshStandardMaterial color={color} roughness={.63} />
      </mesh> : tabletop === 'oval' ? <mesh position={[0, h - .0275, 0]} scale={[w, 1, d]}>
        <cylinderGeometry args={[.5, .5, .055, 64]} /><meshStandardMaterial color={color} roughness={.68} />
      </mesh> : <Piece size={[w, .055, d]} at={[0, h - .0275, 0]} color={color} />}
    </> : <>
      {furnitureLegs(feet)}
      {[feet + board / 2, h - board / 2].map(y => <Piece key={y} size={[w, board, d]} at={[0, y, 0]} color={color} />)}
      {[-1, 1].map(side => <Piece key={side} size={[board, h - feet, d]} at={[side * (w - board) / 2, (h + feet) / 2, 0]} color={color} />)}
      <Piece size={[w, h - feet, .014]} at={[0, (h + feet) / 2, -d / 2]} color={color} />
      <group ref={shape === 'shelving' ? undefined : drawers}>
      {Array.from({ length: detail }, (_, index) => {
        const pitch = (h - feet - board * 2) / detail
        if (shape === 'shelving') return <Piece key={index} size={[w - board * 2, board, d - .015]}
          at={[0, feet + (h - feet) * (index + 1) / (detail + 1), 0]} color={color} />
        const y = feet + board + pitch * (index + .5)
        return <group key={index}>
          <Piece size={[w - board * 2, .016, d * .63]} at={[0, y - pitch * .31, d * .16]} color={color} />
          {[-1, 1].map(side => <Piece key={side} size={[.016, pitch * .55, d * .63]}
            at={[side * (w - board * 3) / 2, y - pitch * .04, d * .16]} color={color} />)}
          <Piece size={[w - board * 2, pitch - .009, .028]} at={[0, y, d / 2]} color={color} />
          <Piece size={[w * .22, .012, .032]} at={[0, y, d / 2 + .026]} color="#46382e" />
        </group>
      })}
      </group>
    </>}
  </group>
}

export function FurnitureModel(props: Props) {
  const [drawersOpen, setDrawersOpen] = useState(false)
  const storage = props.options.kind === 'storage'
  const distance = Math.max(props.width, props.height, props.depth) / 1000 * 2.15
  return <section className="furniture-stage" aria-label="3D-модель изделия">
    <SceneViewer distance={distance + (drawersOpen ? props.depth * .00065 : 0)}
      inspecting={drawersOpen} render={angle => <ObjectModel {...props} angle={angle} drawersOpen={drawersOpen} />} />
    {storage && <div className="variant-actions">
      <button className="secondary" type="button" aria-pressed={drawersOpen}
        onClick={() => setDrawersOpen(value => !value)}>{drawersOpen ? 'Закрыть ящики' : 'Выдвинуть ящики'}</button>
      {drawersOpen && <p>Перед фасадом нужно около {Math.ceil(props.depth * .55)} мм для выдвижения.</p>}
    </div>}
  </section>
}