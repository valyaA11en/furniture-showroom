import { useState } from 'react'
import { SectionControls, WardrobeControls, type Commit } from './wardrobe/Controls'
import { Elevation } from './wardrobe/Elevation'
import type { Wardrobe } from './wardrobe/model'
import { loadWardrobe, saveWardrobe } from './wardrobe/persistence'
import { estimate, rubles } from './wardrobe/pricing'
import { applyWardrobeEdit, initialLoad, replace, undo, useWardrobe, useWardrobeDispatch } from './wardrobe/store'

export function App() {
  const { present: wardrobe, history } = useWardrobe(state => state.wardrobe)
  const dispatch = useWardrobeDispatch()
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [selectedId, setSelectedId] = useState('center')
  const [preview, setPreview] = useState<Wardrobe>()
  const [feedback, setFeedback] = useState(() => initialLoad.kind === 'error' ? initialLoad.message : '')
  const displayed = preview ?? wardrobe
  const selected = displayed.sections.find(section => section.id === selectedId) ?? displayed.sections[0]
  const price = estimate(displayed)

  const commit: Commit = action => {
    setFeedback('')
    return dispatch(applyWardrobeEdit(action))
  }

  function save() {
    setFeedback(saveWardrobe(wardrobe) ?? 'Проект сохранён в этом браузере.')
  }

  function restore() {
    const result = loadWardrobe()
    if (result.kind === 'loaded') {
      dispatch(replace(result.wardrobe))
      setFeedback('Сохранённый проект открыт.')
    } else {
      setFeedback(result.kind === 'empty' ? 'Сохранённых проектов пока нет.' : result.message)
    }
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
        <button type="button" className="secondary mobile-settings-toggle"
          aria-expanded={settingsOpen} aria-controls="section-settings"
          onClick={() => setSettingsOpen(open => !open)}>Настройки секции</button>
        <section className="panel section-settings" id="section-settings"
          data-open={settingsOpen} aria-label="Выбранная секция">
          <button type="button" className="secondary mobile-settings-close"
            onClick={() => {
              setSettingsOpen(false)
              document.querySelector<HTMLButtonElement>('.mobile-settings-toggle')?.focus()
            }}>Закрыть настройки</button>
          <SectionControls key={selected.id} wardrobe={displayed} section={selected} onEdit={commit} />
        </section>
      </div>
      <footer className="panel estimate">
        <div><h2>Стоимость</h2><output aria-label="Итоговая стоимость">{rubles(price.total)}</output></div>
        <details>
          <summary>Разбивка стоимости</summary>
          <dl>{price.items.map(item => <div key={item.label}><dt>{item.label}</dt><dd>{rubles(item.amount)}</dd></div>)}</dl>
        </details>
        <div className="estimate-actions">
          <button type="button" className="primary" disabled={Boolean(preview)} onClick={save}>Сохранить</button>
          <button type="button" className="secondary" disabled={Boolean(preview)} onClick={restore}>Открыть сохранённое</button>
          <button type="button" className="secondary" disabled={Boolean(preview) || history.length === 0} onClick={() => {
            dispatch(undo())
            setFeedback('Последнее изменение отменено.')
          }}>Отменить последнее изменение</button>
          {feedback && <p className="save-feedback" role="status">{feedback}</p>}
        </div>
      </footer>
    </main>
  )
}
