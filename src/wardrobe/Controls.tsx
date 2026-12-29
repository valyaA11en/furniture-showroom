import { useId, useState } from 'react'
import {
  addSectionReason, dimensions, drawerExpansion, drawerMinimum, fillings, materials,
  neighboringSections, resizeLimits, type Dimension, type Edit, type Section, type Wardrobe,
} from './model'
import { NumberField } from './NumberField'

export type Commit = (edit: Edit) => string | undefined

export function WardrobeControls({ wardrobe, active, onSelect, onEdit }: {
  wardrobe: Wardrobe
  active: string
  onSelect: (id: string) => void
  onEdit: Commit
}) {
  const addReason = addSectionReason(wardrobe)

  return (
    <section className="panel" aria-labelledby="wardrobe-settings">
      <h2 id="wardrobe-settings">Габариты шкафа</h2>
      <div className="dimensions">
        {(['width', 'height', 'depth'] satisfies Dimension[]).map(dimension => (
          <NumberField key={dimension} {...dimensions[dimension]} value={wardrobe[dimension]}
            onCommit={value => onEdit({ type: 'dimension', dimension, value })} />
        ))}
      </div>
      <h3>Секции</h3>
      <ol className="section-list">
        {wardrobe.sections.map((section, index) => (
          <li key={section.id}>
            <button type="button" className="section-button" aria-pressed={section.id === active}
              onClick={() => onSelect(section.id)}>
              <span><strong>Секция {index + 1}</strong><small>{fillings[section.filling]}</small></span>
              <span className="section-size">{section.width} мм</span>
            </button>
          </li>
        ))}
      </ol>
      <button type="button" className="secondary" disabled={Boolean(addReason)} onClick={() => {
        const id = crypto.randomUUID()
        if (!onEdit({ type: 'add', id })) onSelect(id)
      }}>+ Добавить секцию</button>
      {addReason && <p className="hint">{addReason}</p>}
    </section>
  )
}

export function SectionControls({ wardrobe, section, onEdit }: {
  wardrobe: Wardrobe
  section: Section
  onEdit: Commit
}) {
  const index = wardrobe.sections.indexOf(section)
  const neighbor = neighboringSections(wardrobe, index)[0]
  const limits = neighbor ? resizeLimits(section, neighbor) : { min: section.width, max: section.width }
  const expansion = drawerExpansion(wardrobe, section.id)
  const drawersUnavailable = section.width < drawerMinimum
  const [error, setError] = useState('')
  const group = useId()

  function apply(edit: Edit) {
    setError(onEdit(edit) ?? '')
  }

  return <>
    <h2>Секция {index + 1}</h2>
    <NumberField label="Ширина секции" value={section.width} {...limits} disabled={!neighbor}
      onCommit={width => neighbor ? onEdit({ type: 'resize', id: section.id, neighbor: neighbor.id, width }) : undefined} />
    <p className="hint">{neighbor
      ? `Ширина меняется за счёт секции ${wardrobe.sections.indexOf(neighbor) + 1}.`
      : 'Для изменения общей ширины используйте габариты шкафа.'}</p>

    <fieldset>
      <legend>Наполнение</legend>
      {Object.entries(fillings).map(([key, label]) => {
        if (key !== 'shelves' && key !== 'rail' && key !== 'drawers') return null
        const disabled = key === 'drawers' && drawersUnavailable
        return (
          <label className="choice" key={key}>
            <input type="radio" name={group + '-filling'} checked={section.filling === key} disabled={disabled}
              aria-describedby={disabled ? group + '-drawer-hint' : undefined}
              onChange={() => apply({ type: 'filling', id: section.id, filling: key })} />
            {label}
          </label>
        )
      })}
      {drawersUnavailable && <div className="compatibility" id={group + '-drawer-hint'}>
        <p>Для ящиков нужно минимум {drawerMinimum} мм.</p>
        {expansion ? <>
          <p>Секция {expansion.number} станет на {expansion.difference} мм уже ({expansion.neighbor.width - expansion.difference} мм).</p>
          <button type="button" className="secondary" onClick={() => apply({
            type: 'filling', id: section.id, filling: 'drawers', donor: expansion.neighbor.id,
          })}>Расширить до {drawerMinimum} мм</button>
        </> : <p>У соседних секций нет запаса. Увеличьте ширину шкафа.</p>}
      </div>}
    </fieldset>

    <fieldset>
      <legend>Материал</legend>
      {(['oak', 'white'] as const).map(material => (
        <label className="choice" key={material}>
          <input type="radio" name={group + '-material'} checked={section.material === material}
            onChange={() => apply({ type: 'appearance', id: section.id, appearance: { material } })} />
          <span className={`swatch ${material}`} aria-hidden="true" />
          {materials[material]}
        </label>
      ))}
    </fieldset>

    <label className="choice">
      <input type="checkbox" checked={section.door}
        onChange={event => apply({ type: 'appearance', id: section.id, appearance: { door: event.target.checked } })} />
      Дверца
    </label>
    {section.filling === 'shelves' && <NumberField label="Количество полок" min={1} max={7}
      value={section.shelves ?? 4} onCommit={shelves => onEdit({ type: 'appearance', id: section.id, appearance: { shelves } })} />}
    <div className="section-actions">
      <button type="button" className="secondary" aria-label="Переместить секцию влево" disabled={index === 0}
        onClick={() => apply({ type: 'reorder', id: section.id, direction: -1 })}>←</button>
      <button type="button" className="secondary" aria-label="Переместить секцию вправо" disabled={index === wardrobe.sections.length - 1}
        onClick={() => apply({ type: 'reorder', id: section.id, direction: 1 })}>→</button>
      <button type="button" className="quiet" disabled={wardrobe.sections.length < 2}
        onClick={() => apply({ type: 'remove', id: section.id })}>Удалить</button>
    </div>
    {error && <p className="error" role="alert">{error}</p>}
  </>
}
