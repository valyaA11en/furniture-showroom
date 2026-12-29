import { useState } from 'react'
import { SectionControls, WardrobeControls, type Commit } from './wardrobe/Controls'
import { Elevation } from './wardrobe/Elevation'
import { applyEdit, type Wardrobe } from './wardrobe/model'
import { estimate, rubles } from './wardrobe/pricing'
import { edit, useWardrobe, useWardrobeDispatch } from './wardrobe/store'

export function App() {
  const wardrobe = useWardrobe(state => state.wardrobe)
  const dispatch = useWardrobeDispatch()
  const [selectedId, setSelectedId] = useState('center')
  const [preview, setPreview] = useState<Wardrobe>()
  const displayed = preview ?? wardrobe
  const selected = displayed.sections.find(section => section.id === selectedId) ?? displayed.sections[0]
  const price = estimate(displayed)

  const commit: Commit = action => {
    const result = applyEdit(wardrobe, action)
    if (!result.ok) return result.message
    dispatch(edit(action))
  }

  return (
    <main className="showroom">
      <header className="showroom-header">
        <p>Furniture Showroom</p>
        <h1>Конфигуратор шкафа</h1>
      </header>
      <div className="workspace">
        <WardrobeControls wardrobe={displayed} active={selected.id} onSelect={setSelectedId} onEdit={commit} />
        <Elevation wardrobe={displayed} selected={selected.id} onSelect={setSelectedId} onEdit={commit} onPreview={setPreview} />
        <section className="panel section-settings" aria-label="Выбранная секция">
          <SectionControls key={selected.id} wardrobe={displayed} section={selected} onEdit={commit} />
        </section>
      </div>
      <footer className="panel estimate">
        <div><h2>Стоимость</h2><output aria-label="Итоговая стоимость">{rubles(price.total)}</output></div>
        <details>
          <summary>Разбивка стоимости</summary>
          <dl>{price.items.map(item => <div key={item.label}><dt>{item.label}</dt><dd>{rubles(item.amount)}</dd></div>)}</dl>
        </details>
      </footer>
    </main>
  )
}
