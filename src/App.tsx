import { lazy, Suspense, useEffect, useState } from 'react'
import { BrowserRouter, Link, Route, Routes, useLocation, useSearchParams } from 'react-router-dom'
import { FurnitureCatalog, FurnitureDetail } from './FurnitureCatalog'
import { ShowroomIntro } from './ShowroomIntro'
import { MaterialsGallery } from './MaterialsGallery'
import { SectionControls, WardrobeControls, type Commit } from './wardrobe/Controls'
import { Elevation } from './wardrobe/Elevation'
import type { Wardrobe } from './wardrobe/model'
import { ShowroomGuide, ShowroomFooter } from './ShowroomGuide'
import { fitOptions, projects, projectWardrobe } from './wardrobe/projects'
import { ProjectGallery, ProjectVariants } from './wardrobe/ProjectVariants'
import { ProjectSheet } from './wardrobe/ProjectSheet'
import { NicheControls } from './wardrobe/NicheControls'
import { sampleNiche } from './wardrobe/niche'
import { loadWardrobe, saveWardrobe } from './wardrobe/persistence'
import { estimate, rubles } from './wardrobe/pricing'
import { applyWardrobeEdit, initialLoad, replace, undo, useWardrobe, useWardrobeDispatch } from './wardrobe/store'

const Model3D = lazy(() => import('./wardrobe/Model3D').then(module => ({ default: module.Model3D })))

export function App() {
  return <BrowserRouter><PageRoutes /></BrowserRouter>
}

function PageRoutes() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    const anchor = hash && document.getElementById(hash.slice(1))
    if (anchor) anchor.scrollIntoView()
    else window.scrollTo({ top: 0, behavior: 'instant' })
    document.title = pathname === '/configurator' ? 'Конфигуратор шкафа · Furniture Showroom' : 'Furniture Showroom'
  }, [pathname, hash])
  return <Routes>
    <Route path="/configurator" element={<Configurator />} />
    <Route path="/furniture/:productId" element={<FurnitureDetail />} />
    <Route path="*" element={<main id="top" className="showroom-home"><ShowroomIntro /><ProjectGallery /><FurnitureCatalog /><MaterialsGallery /><ShowroomGuide /><ShowroomFooter /></main>} />
  </Routes>
}

function Configurator() {
  const { search } = useLocation()
  const [view, setView] = useState<'3d' | 'plan'>('3d')
  const [checking, setChecking] = useState(() => new URLSearchParams(search).get('mode') === 'niche')
  const [niche, setNiche] = useState(sampleNiche)
  const { present: wardrobe, history } = useWardrobe(state => state.wardrobe)
  const dispatch = useWardrobeDispatch()
  const [params, setParams] = useSearchParams()
  const projectId = params.get('project')
  useEffect(() => {
    const project = projects.find(item => item.id === projectId)
    if (!project) return
    dispatch(replace(projectWardrobe(project)))
    const next = new URLSearchParams(params)
    next.delete('project')
    setParams(next, { replace: true })
  }, [dispatch, params, projectId, setParams])
  const [trial, setTrial] = useState<Wardrobe>()
  const [baseline, setBaseline] = useState<Wardrobe>()
  const [sheet, setSheet] = useState(false)
  const [panel, setPanel] = useState<'sizes' | 'section' | 'niche'>(() => checking ? 'niche' : 'section')
  const [settingsOpen, setSettingsOpen] = useState(checking)
  const [selectedId, setSelectedId] = useState('center')
  const [preview, setPreview] = useState<Wardrobe>()
  const [feedback, setFeedback] = useState(() => initialLoad.kind === 'error' ? initialLoad.message : '')
  const displayed = trial ?? preview ?? wardrobe
  const options = checking ? fitOptions(wardrobe, niche) : []
  const selected = displayed.sections.find(section => section.id === selectedId) ?? displayed.sections[0]
  const price = estimate(displayed)

  const commit: Commit = action => {
    if (trial) return 'Сначала примените или отмените примерку.'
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
    <main id="top" className="studio-page">
      <section className="showroom" id="configurator" aria-labelledby="configurator-title">
      <header className="showroom-header">
        <div><Link className="studio-home" to="/">← В шоурум</Link>
          <h1 id="configurator-title">Конфигуратор шкафа</h1></div>

      </header>
      <div className="workspace">
        <div className="stage-column">
          <div className="stage-switch">
            <div className="view-switch" role="group" aria-label="Режим предпросмотра">
              <button type="button" aria-pressed={view === '3d'} onClick={() => setView('3d')}>3D</button>
              <button type="button" aria-pressed={view === 'plan'} onClick={() => setView('plan')}>Схема</button>
            </div>
            <button type="button" className="secondary" aria-pressed={checking}
              onClick={() => { setTrial(undefined); setChecking(active => !active); setPanel(checking ? 'section' : 'niche'); setSettingsOpen(true); setView('3d') }}>Проверить в нише</button>
          </div>
          {view === 'plan' ?
          <Elevation readOnly={!!trial} wardrobe={displayed} selected={selected.id} onSelect={setSelectedId} onEdit={commit} onPreview={setPreview} /> :
          <Suspense fallback={<section className="panel elevation" role="status">Загружаем 3D-модель…</section>}>
            <Model3D niche={checking ? niche : undefined} wardrobe={displayed} selected={selected.id} select={setSelectedId} openPlan={() => setView('plan')} />
          </Suspense>}
        </div>
        <button type="button" className="secondary mobile-settings-toggle"
          aria-expanded={settingsOpen} aria-controls="section-settings"
          onClick={() => setSettingsOpen(open => !open)}>{panel === 'niche' ? 'Настройки ниши' : 'Настройки секции'}</button>
        <section className="panel section-settings" id="section-settings"
          data-open={settingsOpen} aria-label="Выбранная секция">
          <button type="button" className="secondary mobile-settings-close"
            onClick={() => {
              setSettingsOpen(false)
              document.querySelector<HTMLButtonElement>('.mobile-settings-toggle')?.focus()
            }}>Закрыть настройки</button>
          <div className="studio-tabs" role="group" aria-label="Панель редактора">
            <button type="button" aria-pressed={panel === 'sizes'} onClick={() => setPanel('sizes')}>Размеры</button>
            <button type="button" aria-pressed={panel === 'section'} onClick={() => setPanel('section')}>Секции</button>
            <button type="button" aria-pressed={panel === 'niche'} onClick={() => {
              setPanel('niche')
              setChecking(true)
            }}>Ниша</button>
          </div>
          {panel === 'sizes' && <div inert={!!trial}><WardrobeControls wardrobe={displayed} active={selected.id}
            onSelect={id => { setSelectedId(id); setPanel('section') }} onEdit={commit} /></div>}
          {panel === 'section' && <div inert={!!trial}><SectionControls key={selected.id} wardrobe={displayed} section={selected} onEdit={commit} /></div>}
          {panel === 'niche' && <div className="studio-niche">
      {checking && <NicheControls wardrobe={displayed} niche={niche} update={value => { setTrial(undefined); setNiche(value) }} />}
      {checking && options.length > 0 && <div className="variant-actions">
        {options.map(option => <button key={option.label} className="secondary" type="button" disabled={!!preview}
          onClick={() => { setTrial(option.wardrobe); setView('3d') }}>{option.label} · примерить</button>)}
      </div>}
      {trial && <div className="variant-actions">
        <button className="primary" type="button" onClick={() => {
          dispatch(replace(trial))
          setTrial(undefined)
        }}>Применить вариант</button>
        <button className="secondary" type="button" onClick={() => setTrial(undefined)}>Отменить предпросмотр</button>
      </div>}
          </div>}
        </section>
      </div>
      <footer className="panel estimate">
        <div><h2>Стоимость</h2><output aria-label="Итоговая стоимость">{rubles(price.total)}</output></div>
        <details>
          <summary>Разбивка стоимости</summary>
          <dl>{price.items.map(item => <div key={item.label}><dt>{item.label}</dt><dd>{rubles(item.amount)}</dd></div>)}</dl>
        </details>
        <div className="estimate-actions">
          <button type="button" className="primary" disabled={Boolean(preview || trial)} onClick={save}>Сохранить</button>
          <button type="button" className="secondary" disabled={Boolean(preview || trial)} onClick={restore}>Открыть сохранённое</button>
          <button type="button" className="secondary" disabled={Boolean(preview || trial) || history.length === 0} onClick={() => {
            dispatch(undo())
            setFeedback('Последнее изменение отменено.')
          }}>Отменить последнее изменение</button>
          {feedback && <p className="save-feedback" role="status">{feedback}</p>}
        </div>
      </footer>
      <div className="variant-actions">
        <button className="secondary" type="button" disabled={!!trial} onClick={() => setBaseline(baseline ? undefined : wardrobe)}>
          {baseline ? 'Закрыть сравнение' : 'Зафиксировать вариант для сравнения'}
        </button>
        <button className="secondary" type="button" aria-expanded={sheet} onClick={() => setSheet(value => !value)}>Лист проекта</button>
      </div>
      {(trial || baseline) && <ProjectVariants original={baseline ?? wardrobe} alternative={displayed} niche={checking ? niche : undefined} />}
      {sheet && <ProjectSheet wardrobe={displayed} niche={checking ? niche : undefined} />}
      </section>
    </main>
  )
}
