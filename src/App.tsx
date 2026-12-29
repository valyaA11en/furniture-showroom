import { useState } from 'react'
import { SectionControls, WardrobeControls, type Commit } from './wardrobe/Controls'
import { applyEdit } from './wardrobe/model'
import { estimate, rubles } from './wardrobe/pricing'
import { edit, useWardrobe, useWardrobeDispatch } from './wardrobe/store'

export function App() {
  const wardrobe = useWardrobe(state => state.wardrobe)
  const dispatch = useWardrobeDispatch()
  const [selectedId, setSelectedId] = useState('center')
  const selected = wardrobe.sections.find(section => section.id === selectedId) ?? wardrobe.sections[0]
  const price = estimate(wardrobe)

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
        <WardrobeControls wardrobe={wardrobe} active={selected.id} onSelect={setSelectedId} onEdit={commit} />
        <section className="panel section-settings" aria-label="Выбранная секция">
          <SectionControls key={selected.id} wardrobe={wardrobe} section={selected} onEdit={commit} />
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
