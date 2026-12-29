import { drawerCount, shelfLevels } from './model'
import { useId, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { applyEdit, fillings, resizeLimits, type Section, type Wardrobe } from './model'
import type { Commit } from './Controls'

type Props = {
  readOnly?: boolean
  wardrobe: Wardrobe
  selected: string
  onSelect: (id: string) => void
  onEdit: Commit
  onPreview: (wardrobe?: Wardrobe) => void
}

type Drag = {
  pointer: number
  startX: number
  left: Section
  right: Section
  original: Wardrobe
  width: number
}

function Interior({ section, x, y, width, height }: {
  section: Section
  x: number
  y: number
  width: number
  height: number
}) {
  const edge = 7
  const lines = section.filling === 'shelves' ? shelfLevels(section) : [.19]
  const inset = x + edge
  const innerWidth = width - edge * 2

  return (
    <g>
      <rect x={x} y={y} width={width} height={height} fill={section.material === 'oak' ? '#e5cbaa' : '#f5f1e8'} />
      <rect x={inset} y={y + 6} width={innerWidth} height={height - 12} fill="#17130d" opacity=".045" />
      {lines.map(line => (
        <path key={line} d={`M${inset} ${y + height * line} h${innerWidth}`}
          stroke="#6d6253" strokeWidth="4" opacity=".69" />
      ))}
      {section.filling === 'rail' && <>
        <path d={`M${inset + 6} ${y + height * .28} h${innerWidth - 12}`} stroke="#746d61" strokeWidth="4" strokeLinecap="round" />
        {[.33, .64].map(position => {
          const center = x + width * position
          const level = y + height * .34
          const spread = Math.min(20, width * .13)
          return <path key={position} d={`M${center} ${level - 16} q12 -8 6 -14 q-6 -4 -9 3 M${center} ${level - 15} L${center - spread} ${level} h${spread * 2} Z`}
            fill="none" stroke="#847763" strokeWidth="1.7" />
        })}
      </>}
      {section.filling === 'drawers' && Array.from({ length: drawerCount }, (_, index) => index).map(index => {
        const drawerY = y + height * (.54 + index * .139)
        return <g key={index}>
          <rect x={inset} y={drawerY} width={innerWidth} height={height * .125} rx="1" fill={section.material === 'oak' ? '#cfab80' : '#fffdf8'} stroke="#6d6253" strokeWidth="1.3" />
          <path d={`M${x + width * .41} ${drawerY + height * .046} h${width * .18}`} stroke="#625c55" strokeWidth="2.4" strokeLinecap="round" />
        </g>
      })}
    </g>
  )
}

export function Elevation({ wardrobe, selected, onSelect, onEdit, onPreview, readOnly = false }: Props) {
  const [doors, setDoors] = useState(true)
  const [notice, setNotice] = useState('')
  const svg = useRef<SVGSVGElement>(null)
  const drag = useRef<Drag>(null)
  const patternId = useId()
  const scale = Math.min(666 / wardrobe.width, 447 / wardrobe.height)
  const height = wardrobe.height * scale
  const width = wardrobe.width * scale
  const x = (850 - width) / 2
  const y = 81 + (447 - height) / 2
  const bottom = y + height
  const positions: number[] = [x]
  for (const section of wardrobe.sections) positions.push(positions[positions.length - 1] + section.width * scale)

  function svgX(event: PointerEvent<SVGElement>) {
    const matrix = svg.current?.getScreenCTM()
    return matrix ? new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse()).x : undefined
  }

  function start(event: PointerEvent<SVGGElement>, left: Section, right: Section) {
    if (readOnly || event.button !== 0 || drag.current) return
    const cursor = svgX(event)
    if (cursor === undefined) return
    event.preventDefault()
    event.currentTarget.focus()
    event.currentTarget.setPointerCapture(event.pointerId)
    drag.current = { pointer: event.pointerId, startX: cursor, left, right, original: wardrobe, width: left.width }
    onSelect(left.id)
    setNotice('')
  }

  function move(event: PointerEvent<SVGSVGElement>) {
    const active = drag.current
    if (!active || active.pointer !== event.pointerId) return
    const cursor = svgX(event)
    if (cursor === undefined) return

    const raw = active.left.width + Math.round((cursor - active.startX) / scale)
    const { min, max } = resizeLimits(active.left, active.right)
    const next = Math.max(min, Math.min(max, raw))
    if (next !== active.width) {
      const result = applyEdit(active.original, {
        type: 'resize', id: active.left.id, neighbor: active.right.id, width: next,
      })
      if (result.ok) {
        active.width = next
        onPreview(result.value)
      }
    }

    if (raw < min) setNotice(`Левая секция достигла минимальной ширины ${min} мм.`)
    else if (raw > max) setNotice(`Правая секция достигла минимальной ширины ${active.left.width + active.right.width - max} мм.`)
    else setNotice('')
  }

  function finish(pointer: number, save: boolean) {
    const active = drag.current
    if (!active || active.pointer !== pointer) return
    drag.current = null
    if (save && active.width !== active.left.width) {
      const error = onEdit({ type: 'resize', id: active.left.id, neighbor: active.right.id, width: active.width })
      if (error) setNotice(error)
    }
    onPreview()
    if (!save) setNotice('')
  }

  function onDividerKey(event: KeyboardEvent<SVGGElement>, left: Section, right: Section) {
    if (event.key === 'Escape' && drag.current) {
      finish(drag.current.pointer, false)
      return
    }
    const { min, max } = resizeLimits(left, right)
    let target: number
    if (event.key === 'Home') target = min
    else if (event.key === 'End') target = max
    else if (event.key === 'ArrowLeft') target = left.width - 10
    else if (event.key === 'ArrowRight') target = left.width + 10
    else return
    event.preventDefault()
    if (readOnly || drag.current) return
    const next = Math.max(min, Math.min(max, target))
    const error = onEdit({ type: 'resize', id: left.id, neighbor: right.id, width: next })
    onSelect(left.id)
    setNotice(error ?? (next !== target ? 'Достигнута минимальная ширина одной из секций.' : ''))
  }

  return (
    <section className="elevation panel" aria-labelledby="elevation-title">
      <div className="elevation-header">
        <h2 id="elevation-title">Вид спереди</h2>
        <div className="view-switch" role="group" aria-label="Вид шкафа">
          <button type="button" aria-pressed={doors} onClick={() => setDoors(true)}>С дверцами</button>
          <button type="button" aria-pressed={!doors} onClick={() => setDoors(false)}>Без дверец</button>
        </div>
      </div>
      <svg ref={svg} className="wardrobe-plan" viewBox="0 0 850 610" aria-label="Интерактивная схема шкафа"
        onPointerMove={move}
        onPointerUp={event => finish(event.pointerId, true)}
        onPointerCancel={event => finish(event.pointerId, false)}
        onLostPointerCapture={event => finish(event.pointerId, false)}>
        <defs>
          <pattern id={patternId} width="29" height="120" patternUnits="userSpaceOnUse">
            <rect width="29" height="120" fill="#d3ae80" />
            <path d="M4 0 Q7 30 4 60 T4 120 M13 0 Q10 26 13 54 T13 120 M24 0 Q18 28 24 61 T24 120"
              fill="none" stroke="#a57c54" opacity=".32" />
            <path d="M7 0 Q10 35 7 70 T7 120 M20 0 Q25 35 20 70 T20 120"
              fill="none" stroke="#f0d7b4" opacity=".45" />
          </pattern>
        </defs>

        <g className="dimension-lines" aria-hidden="true">
          <path d={`M${x} ${y - 11} V${y - 41} M${x + width} ${y - 11} V${y - 41} M${x} ${y - 33} H${x + width}`} />
          <text x={x + width / 2} y={y - 41} textAnchor="middle">{wardrobe.width} мм</text>
          <path d={`M${x - 11} ${y} H${x - 42} M${x - 11} ${bottom} H${x - 42} M${x - 34} ${y} V${bottom}`} />
          <text transform={`translate(${x - 44} ${y + height / 2}) rotate(-90)`} textAnchor="middle">{wardrobe.height} мм</text>
        </g>

        <rect x={x - 5} y={y - 4} width={width + 10} height={height + 12} rx="2" fill="#625448" />
        {wardrobe.sections.map((section, index) => {
          const sectionX = positions[index]
          const span = section.width * scale
          const active = section.id === selected
          return (
            <g key={section.id} className="elevation-section" role="button" tabIndex={0} aria-pressed={active}
              aria-label={`На схеме: секция ${index + 1}, ${section.width} мм, ${fillings[section.filling]}`}
              onClick={() => onSelect(section.id)}
              onKeyDown={event => {
                if (event.key !== 'Enter' && event.key !== ' ') return
                event.preventDefault()
                onSelect(section.id)
              }}>
              <Interior section={section} x={sectionX} y={y} width={span} height={height} />
              {section.door && <g className="door-face" data-visible={doors}>
                <rect x={sectionX + 2} y={y + 2} width={span - 4} height={height - 4} rx="1"
                  fill={section.material === 'oak' ? `url(#${patternId})` : '#f8f6f0'} stroke="#918575" strokeWidth="1" />
                <rect x={sectionX + span - 16} y={y + height * .52} width="3.5" height={Math.min(49, height * .12)} rx="2" fill="#4a4943" />
              </g>}
              <rect className="selection-outline" x={sectionX + 1.5} y={y + 1.5} width={span - 3} height={height - 3}
                fill="none" stroke={active ? '#225d99' : '#65594c'} strokeWidth={active ? 3 : 1.3} />
              <g className="dimension-lines" aria-hidden="true">
                <path d={`M${sectionX} ${bottom + 15} v14 M${sectionX + span} ${bottom + 15} v14 M${sectionX} ${bottom + 22} h${span}`} />
                <text x={sectionX + span / 2} y={bottom + 48} textAnchor="middle" data-active={active}>{section.width} мм</text>
              </g>
            </g>
          )
        })}

        {wardrobe.sections.slice(0, -1).map((left, index) => {
          const right = wardrobe.sections[index + 1]
          const boundary = positions[index + 1]
          const { min, max } = resizeLimits(left, right)
          return (
            <g key={left.id + ':' + right.id} className="divider" tabIndex={readOnly ? -1 : 0} role="slider" aria-disabled={readOnly} aria-orientation="horizontal"
              aria-valuenow={left.width} aria-valuemin={min} aria-valuemax={max}
              aria-valuetext={`Секция ${index + 1}: ${left.width} мм, секция ${index + 2}: ${right.width} мм`}
              aria-label={`Перегородка между секциями ${index + 1} и ${index + 2}`}
              onPointerDown={event => start(event, left, right)}
              onKeyDown={event => onDividerKey(event, left, right)}>
              <rect x={boundary - 15} y={y} width="30" height={height} fill="transparent" />
              <path className="divider-line" d={`M${boundary} ${y} V${bottom}`} />
              <rect className="divider-handle" x={boundary - 12} y={y + height / 2 - 16} width="24" height="32" rx="4" />
              <path className="divider-arrows" d={`M${boundary - 4} ${y + height / 2 - 4} l-4 4 4 4 M${boundary + 4} ${y + height / 2 - 4} l4 4 -4 4`} />
            </g>
          )
        })}
      </svg>
      <div className="elevation-footer">
        <small>Потяните перегородку или выберите её и используйте стрелки.</small>
        <small>Глубина {wardrobe.depth} мм</small>
      </div>
      <p className="drag-notice" role="status">{notice}</p>
    </section>
  )
}
