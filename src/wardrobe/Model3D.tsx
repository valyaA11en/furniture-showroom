import { SceneViewer } from '../SceneViewer'
import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import { CanvasTexture, MathUtils, SRGBColorSpace, type Texture, type Group } from 'three'
import { drawerCount, materials, shelfLevels, type Wardrobe } from './model'
import { clearance, openingAngle, type Niche } from './niche'

type Vector = [number, number, number]
type Props = { wardrobe: Wardrobe; selected: string; select: (id: string) => void; openPlan: () => void; niche?: Niche }

function Panel({ at, size, color, metal = 0, texture }: { at: Vector; size: Vector; color: string; metal?: number; texture?: Texture }) {
  return <mesh position={at} castShadow receiveShadow>
    <boxGeometry args={size} />
    <meshStandardMaterial color={color} map={texture} metalness={metal} roughness={metal ? .32 : .68} />
  </mesh>
}

function Door({ span, height, face, color, texture, open, toggle }: {
  span: number; height: number; face: number; color: string; texture?: Texture; open: number; toggle: () => void
}) {
  const hinge = useRef<Group>(null)
  const invalidate = useThree(state => state.invalidate)
  useEffect(() => { invalidate() }, [open, invalidate])
  useFrame((_, delta) => {
    const group = hinge.current
    if (!group || Math.abs(group.rotation.y + open) < .001) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const angle = reduced ? -open : MathUtils.damp(group.rotation.y, -open, 10, Math.min(delta, .05))
    group.rotation.y = Math.abs(angle + open) < .004 ? -open : angle
    if (group.rotation.y !== -open) invalidate()
  })
  return <group ref={hinge} position={[-span / 2, 0, face]} onClick={event => {
    event.stopPropagation()
    toggle()
  }}>
    <Panel size={[span - .013, height - .036, .026]} at={[span / 2, height / 2, .012]} color={color} texture={texture} />
    <Panel size={[.016, .24, .035]} at={[span - .056, height * .48, .044]} color="#726779" metal={.55} />
  </group>
}

function NicheGuides({ wardrobe, niche }: { wardrobe: Wardrobe; niche: Niche }) {
  const halfWidth = niche.width / 2000
  const height = niche.height / 1000
  const front = wardrobe.depth / 2000 + niche.front / 1000
  const back = wardrobe.depth / 2000 - niche.depth / 1000
  const color = clearance(wardrobe, niche).bodyFits ? '#8474b8' : '#bd4260'
  const obstacle = clearance(wardrobe, niche).front < 0 ? '#bd4260' : '#428175'
  return <group>
    {[-halfWidth, halfWidth].map((x, index) => <Panel key={index} at={[x, height / 2, back]} size={[.015, height, .015]} color={color} />)}
    <Panel at={[0, height, back]} size={[niche.width / 1000, .015, .015]} color={color} />
    <Panel at={[0, .012, front]} size={[Math.max(niche.width, wardrobe.width) / 1000, .018, .035]} color={obstacle} />
  </group>
}

function Cabinet({ wardrobe, selected, select, doors, angle, niche, demonstrate }: Omit<Props, 'openPlan'> & {
  doors: boolean; angle: number; demonstrate: boolean
}) {
  const width = wardrobe.width / 1000
  const height = wardrobe.height / 1000
  const depth = wardrobe.depth / 1000
  const [opened, setOpened] = useState<string>()
  const cabinet = useRef<Group>(null)
  const invalidate = useThree(state => state.invalidate)
  const target = MathUtils.degToRad(angle)
  useEffect(() => { invalidate() }, [target, invalidate])
  useFrame((_, delta) => {
    const group = cabinet.current
    if (!group) return
    const difference = MathUtils.euclideanModulo(target - group.rotation.y + Math.PI, 2 * Math.PI) - Math.PI
    if (Math.abs(difference) < .002) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    group.rotation.y += reduced ? difference : difference * (1 - Math.exp(-13 * Math.min(delta, .05)))
    if (!reduced) invalidate()
  })
  const board = .025
  // Grayscale grain keeps the wood tint independent of the lighting and geometry.
  const oak = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 192
    canvas.height = 384
    const context = canvas.getContext('2d')
    if (!context) return undefined
    context.fillStyle = '#ececec'
    context.fillRect(0, 0, canvas.width, canvas.height)
    for (let x = 0; x < canvas.width; x += 2) {
      context.strokeStyle = 'rgba(58, 42, 37, ' + (.05 + Math.abs(Math.sin(x * 13.41)) * .2) + ')'
      context.beginPath()
      context.moveTo(x, 0)
      context.bezierCurveTo(x + 5, 95, x - 5, 270, x + 3, 384)
      context.stroke()
    }
    const texture = new CanvasTexture(canvas)
    texture.colorSpace = SRGBColorSpace
    return texture
  }, [])
  useEffect(() => () => oak?.dispose(), [oak])
  const body = '#a28878'

  return <group ref={cabinet} position={[0, -height / 2, 0]}>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -.006, 0]} scale={[width * .75, depth * 1.05, 1]}>
      <circleGeometry args={[1, 48]} />
      <meshBasicMaterial color="#6e6290" transparent opacity={.13} depthWrite={false} />
    </mesh>
    {niche && <NicheGuides wardrobe={wardrobe} niche={niche} />}
    <Panel size={[width, board, depth]} at={[0, board / 2, 0]} color={body} />
    <Panel size={[width, board, depth]} at={[0, height - board / 2, 0]} color={body} />
    <Panel size={[width, height, board]} at={[0, height / 2, -depth / 2]} color="#8f776c" />
    <Panel size={[board, height, depth]} at={[-width / 2, height / 2, 0]} color={body} />
    <Panel size={[board, height, depth]} at={[width / 2, height / 2, 0]} color={body} />
    {wardrobe.sections.map((section, index) => {
      const span = section.width / 1000
      const left = wardrobe.sections.slice(0, index).reduce((sum, item) => sum + item.width / 1000, -width / 2)
      const active = selected === section.id
      const color = section.material === 'oak' ? '#cc9a68' : '#f2eee8'
      const texture = section.material === 'oak' ? oak : undefined
      const door = doors && section.door
      const showInside = !door || !!(niche && demonstrate) || opened === section.id
      const face = depth / 2
      return <group key={section.id} position={[left + span / 2, 0, 0]} onClick={event => {
        event.stopPropagation()
        select(section.id)
      }}>
        {index > 0 && <Panel size={[board, height, depth]} at={[-span / 2, height / 2, 0]} color={body} />}
        {showInside && section.filling === 'shelves' && shelfLevels(section).map(level =>
          <Panel key={level} size={[span - board, board, depth - board]} at={[0, height * level, 0]} color={color} texture={texture} />)}
        {showInside && section.filling === 'rail' && <>
          <Panel size={[span - board, board, depth - board]} at={[0, height * .88, 0]} color={color} texture={texture} />
          <mesh rotation={[0, 0, Math.PI / 2]} position={[0, height * .79, face * .15]}>
            <cylinderGeometry args={[.013, .013, span - board, 20]} />
            <meshStandardMaterial color="#b4b8c5" metalness={.7} roughness={.25} />
          </mesh>
        </>}
        {showInside && section.filling === 'drawers' && Array.from({ length: drawerCount }, (_, index) => .14 + index * .17).map(level =>
          <group key={level} position={[0, height * level, 0]}>
            <Panel size={[span - .036, height * .15, depth - .055]} at={[0, 0, -.01]} color={color} texture={texture} />
            <Panel size={[span * .27, .015, .032]} at={[0, .01, face]} color="#a59bac" metal={.5} />
          </group>)}
        {door && Array.from({ length: section.leaves ?? 1 }, (_, index) => {
          const half = section.leaves === 2
          const leafWidth = half ? span / 2 : span
          const activeDoor = demonstrate && niche || opened === section.id
          const open = activeDoor ? niche ? openingAngle(section, niche) : Math.PI / 2 : 0
          return <group key={index} position={half ? [(index ? 1 : -1) * span / 4, 0, 0] : [0, 0, 0]}
            scale={[index === 1 ? -1 : 1, 1, 1]}>
            <Door span={leafWidth} height={height} face={face} color={color} texture={texture} open={open}
              toggle={() => {
                select(section.id)
                setOpened(value => value === section.id ? undefined : section.id)
              }} />
          </group>
        })}
        {active && <Panel size={[span - .018, .013, .018]} at={[0, .035, face + .04]} color="#8af2ff" />}
        {!door && <mesh position={[0, height / 2, face + .006]}>
          <planeGeometry args={[span - board, height - board]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>}
      </group>
    })}
  </group>
}

export function Model3D({ wardrobe, selected, select, openPlan, niche }: Props) {
  const [doors, setDoors] = useState(true)
  const [demonstrate, setDemonstrate] = useState(false)
  const section = wardrobe.sections.find(item => item.id === selected)
  const distance = Math.max(wardrobe.width, wardrobe.height) / 1000 * (niche ? 2 : 1.75)

  return <section className="panel elevation model-stage" aria-label="Трёхмерная модель шкафа">
    <div className="elevation-header">
      <h2>Вид в объёме</h2>
      <div className="view-switch" role="group" aria-label="Вид шкафа">
        <button type="button" aria-pressed={doors} onClick={() => setDoors(true)}>С дверцами</button>
        <button type="button" aria-pressed={!doors} onClick={() => setDoors(false)}>Без дверец</button>
      </div>
    </div>
    <SceneViewer distance={distance} inspecting={!!niche && demonstrate} openPlan={openPlan}
      render={angle => <Cabinet wardrobe={wardrobe} selected={selected} select={select}
        doors={doors} angle={angle} niche={niche} demonstrate={demonstrate} />} />
    {niche && <div className="stage-switch">
      <button className="secondary" type="button" disabled={!wardrobe.sections.some(item => item.door)}
        aria-pressed={demonstrate} onClick={() => { setDoors(true); setDemonstrate(open => !open) }}>
        {demonstrate ? 'Закрыть дверцы' : 'Показать открывание'}
      </button>
      <small>Линия на полу показывает препятствие перед фасадом</small>
    </div>}
    <p className="model-caption">{wardrobe.width} × {wardrobe.height} × {wardrobe.depth} мм{section && ' · ' + materials[section.material]}</p>
  </section>
}
