import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { MathUtils } from 'three'

type Props = {
  distance: number
  inspecting?: boolean
  openPlan?: () => void
  render: (angle: number) => ReactNode
}

function SceneCamera({ distance, inspecting }: { distance: number; inspecting: boolean }) {
  const invalidate = useThree(state => state.invalidate)
  const targetX = inspecting ? distance * .25 : 0
  const targetY = distance * (inspecting ? .28 : .23)
  useEffect(() => { invalidate() }, [invalidate, distance, targetX, targetY])
  useFrame(({ camera }, delta) => {
    const { x, y, z } = camera.position
    if (Math.abs(x - targetX) + Math.abs(y - targetY) + Math.abs(z - distance) < .002) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const move = (from: number, to: number) => reduced ? to : MathUtils.damp(from, to, 7, Math.min(delta, .05))
    camera.position.set(move(x, targetX), move(y, targetY), move(z, distance))
    camera.lookAt(0, 0, 0)
    if (!reduced) invalidate()
  })
  return null
}

export function SceneViewer({ distance, inspecting = false, openPlan, render }: Props) {
  const [angle, setAngle] = useState(-28)
  const [zoom, setZoom] = useState(1)
  const drag = useRef<{ id: number; x: number; angle: number; moved: boolean }>(null)
  const webgl = useMemo(() => {
    try {
      const context = document.createElement('canvas').getContext('webgl2')
      if (!context) return false
      context.getExtension('WEBGL_lose_context')?.loseContext()
      return true
    } catch { return false }
  }, [])
  return <>
    <div className="model-canvas" data-rotatable={webgl}
      onPointerDownCapture={event => {
        if (webgl && event.isPrimary && event.button === 0) {
          drag.current = { id: event.pointerId, x: event.clientX, angle, moved: false }
        }
      }}
      onPointerMoveCapture={event => {
        const active = drag.current
        if (!active || active.id !== event.pointerId || !event.buttons) return
        const shift = event.clientX - active.x
        if (!active.moved && Math.abs(shift) < 6) return
        if (!active.moved) event.currentTarget.setPointerCapture(event.pointerId)
        active.moved = true
        setAngle(MathUtils.euclideanModulo(Math.round(active.angle + shift * .55) + 180, 360) - 180)
      }}
      onPointerCancel={() => { drag.current = null }}
      onClickCapture={event => {
        if (drag.current?.moved) event.stopPropagation()
        drag.current = null
      }}>
      {webgl ? <Canvas frameloop="demand" dpr={[1, 1.5]} camera={{ position: [0, 1, 4], fov: 40 }}
        fallback={<p>3D недоступно в этом браузере.</p>}>
        <SceneCamera distance={distance / zoom} inspecting={inspecting} />
        <hemisphereLight args={['#fff5ed', '#9c8a7b', 2]} />
        <directionalLight position={[3, 5, 6]} color="#fff4e8" intensity={2.8} />
        <directionalLight position={[-3, 2, -3]} intensity={1.1} />
        {render(angle)}
      </Canvas> : <div className="model-fallback"><p>Для объёмного вида нужен WebGL 2.</p>
        {openPlan && <button className="secondary" type="button" onClick={openPlan}>Открыть схему</button>}</div>}
    </div>
    {webgl && <div className="scene-tools">
      <div className="view-switch" role="group" aria-label="Ракурс шкафа">
        <button type="button" aria-pressed={angle === 0} onClick={() => setAngle(0)}>Спереди</button>
        <button type="button" aria-pressed={angle === -28} onClick={() => setAngle(-28)}>Под углом</button>
        <button type="button" aria-pressed={angle === 90} onClick={() => setAngle(90)}>Сбоку</button>
      </div>
      <div className="view-switch" role="group" aria-label="Масштаб">
        <button type="button" aria-label="Отдалить" disabled={zoom <= .85} onClick={() => setZoom(value => Math.max(.85, value - .1))}>−</button>
        <button type="button" aria-label="Приблизить" disabled={zoom >= 1.25} onClick={() => setZoom(value => Math.min(1.25, value + .1))}>+</button>
        <button type="button" onClick={() => { setZoom(1); setAngle(-28) }}>Сбросить вид</button>
      </div>
    </div>}
    <label className="rotation">Поворот <input type="range" min={-180} max={180} value={angle}
      onChange={event => setAngle(Number(event.target.value))} /><output>{angle}°</output></label>
  </>
}
