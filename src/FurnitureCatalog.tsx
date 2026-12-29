import { optionSurcharge, sofaFootprint, tabletopOptions, type FurnitureOptions } from './furniture-options'
import { loadVariants, saveVariants, type Preferences } from './furniture-preferences'
import { lazy, Suspense, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { rubles } from './wardrobe/pricing'
import './furniture.css'

const FurnitureModel = lazy(() => import('./FurnitureModel').then(module => ({ default: module.FurnitureModel })))

const finishes = [
  ['Светлый дуб', '#cba17a', 1], ['Орех', '#74513e', 1.18],
  ['Молочный', '#eae2d2', .95], ['Графит', '#50504c', 1.08],
  ['Олива', '#78806b', 1.12], ['Песочный', '#cbb89b', 1.04],
] as const

const products = [
  { id: 'cabinet', name: 'Тумба', kind: 'Хранение', width: 450, height: 520, depth: 420, price: 10900, details: 'Два ящика для прихожей или спальни.', rows: 2 },
  { id: 'dresser', name: 'Комод', kind: 'Хранение', width: 800, height: 790, depth: 470, price: 24900, details: 'Три широких ящика для одежды и белья.', rows: 3 },
  { id: 'sofa', name: 'Диван', kind: 'Мягкая мебель', width: 1800, height: 850, depth: 930, price: 52900, details: 'Прямой диван с двумя подушками и низкими подлокотниками.', rows: 0 },
  { id: 'table', name: 'Обеденный стол', kind: 'Столы', width: 1200, height: 750, depth: 800, price: 21900, details: 'Прямоугольная столешница на четырёх опорах.', rows: 0 },
  { id: 'shelving', name: 'Стеллаж', kind: 'Хранение', width: 650, height: 1800, depth: 340, price: 16900, details: 'Открытые полки для книг и коробок.', rows: 5 },
] as const

type Product = typeof products[number]

function Sketch({ product, width, color, detail }: { product: Product; width: number; color: string; detail: number }) {
  const scale = 155 / Math.max(width, product.height)
  const w = width * scale
  const h = product.height * scale
  return <svg className="furniture-sketch" viewBox="-100 -170 200 203" role="img" aria-label={product.name + ', вид спереди'}>
    <g stroke="currentColor" strokeWidth="1.2" fill={color}>
      {product.id === 'sofa' ? <>
        <rect x={-w * .44} y={-h} width={w * .88} height={h * .72} rx="4" />
        {Array.from({ length: detail - 1 }, (_, index) => <path key={index} d={`M${w * .88 * ((index + 1) / detail - .5)} ${-h}v${h * .48}`} />)}
        <rect x={-w / 2} y={-h * .54} width={w} height={h * .44} rx="4" />
        <path d={`M${-w * .37} ${-h * .54}v${h * .25}h${w * .74}v${-h * .25}`} fill="none" />
      </> : product.id === 'table' ? <>
        <rect x={-w / 2} y={-h} width={w} height={8} />
        {[-1, 1].map(side => <rect key={side} x={side * w * .41 - 4} y={-h + 8} width={8} height={h - 8} />)}
      </> : <>
        <rect x={-w / 2} y={-h} width={w} height={h - 8} />
        {Array.from({ length: detail }, (_, index) => {
          const y = -h + (h - 8) * index / detail
          return <g key={index}><path d={`M${-w / 2} ${y}h${w}`} />
            {product.id !== 'shelving' && <path d={`M-8 ${y + 10}h16`} />}
          </g>
        })}
      </>}
      {product.id !== 'table' && <path d={`M${-w * .4} ${-h * .1}V0 M${w * .4} ${-h * .1}V0`} />}
      <path d={`M${-w / 2} 7v9h${w}V7`} fill="none" />
    </g>
    <text x="0" y="29" textAnchor="middle" fill="currentColor" fontSize="10">{width} мм</text>
  </svg>
}

function FurniturePhoto({ product, thumbnail = false }: { product: Product; thumbnail?: boolean }) {
  const path = '/furniture/' + product.id
  const sizes = thumbnail
    ? '(max-width: 470px) calc(100vw - 32px), (max-width: 800px) 48vw, 46vw'
    : '(max-width: 800px) calc(100vw - 32px), 60vw'
  return <img className="catalog-photo" src={path + '.jpg'}
    srcSet={path + '-480.jpg 480w, ' + path + '-960.jpg 960w, ' + path + '.jpg 1536w'}
    sizes={sizes} alt={thumbnail ? '' : product.name + ' в интерьере, базовый вариант'}
    width="1536" height="1024" loading={thumbnail ? 'lazy' : 'eager'} />
}

export function FurnitureCatalog() {
  const [filter, setFilter] = useState('Все')
  const categories = ['Все', ...new Set(products.map(product => product.kind))]
  return <section className="furniture-catalog" id="furniture" aria-labelledby="furniture-title">
    <h2 id="furniture-title">Мебель для дома</h2>
    <div className="view-switch catalog-filters" role="group" aria-label="Категории мебели">
      {categories.map(category => <button key={category} type="button" aria-pressed={filter === category}
        onClick={() => setFilter(category)}>{category}</button>)}
    </div>
    <div className="catalog-grid">
      {products.filter(product => filter === 'Все' || product.kind === filter).map(product => (
        <Link key={product.id} className="catalog-item" to={'/furniture/' + product.id}>
          <FurniturePhoto product={product} thumbnail />
          <div><h3>{product.name}</h3><p>{product.details}</p><small>От {rubles(Math.round(product.price * .95))}</small></div>
        </Link>
      ))}
    </div>
  </section>
}

function FurnitureEditor({ product }: { product: Product }) {
  const defaultCount = product.id === 'sofa' ? 2 : product.rows
  const choices = product.id === 'sofa' ? [2, 3] : product.id === 'table' ? [0] :
    product.id === 'shelving' ? [3, 4, 5, 6, 7] : [2, 3, 4]
  const increment = product.id === 'sofa' || product.id === 'table' ? 300 : 150
  const widths = [product.width, product.width + increment, product.width + increment * 2]
  const [library, setLibrary] = useState(() => loadVariants(product.id, { widths, count: choices, finishes: finishes.length }))
  const initial = library.variants.find(item => item.id === library.activeId)
  const [draft, setDraft] = useState<Preferences>(() => initial?.preferences ?? {
    width: product.width, finish: 0, count: defaultCount, tabletop: 'rectangular', chaise: 'straight',
  })
  const { width, finish: finishIndex, chaise, tabletop, count } = draft
  const [title, setTitle] = useState(initial?.name ?? 'Вариант 1')
  const [compareId, setCompareId] = useState('')
  const [feedback, setFeedback] = useState('')
  const [show3D, setShow3D] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)

  function update(change: Partial<Preferences>) {
    setDraft(current => ({ ...current, ...change }))
    setFeedback('')
  }

  function storeVariant(copy: boolean) {
    const name = title.trim()
    if (!name) {
      setFeedback('Введите название варианта.')
      return
    }
    const active = library.variants.find(item => item.id === library.activeId)
    const creating = copy || !active
    if (creating && library.variants.length >= 30) {
      setFeedback('Можно сохранить до 30 вариантов на изделие.')
      return
    }
    const id = creating ? crypto.randomUUID() : active.id
    const item = { id, name, preferences: draft }
    const next = {
      activeId: id,
      variants: creating ? [...library.variants, item] : library.variants.map(row => row.id === id ? item : row),
    }
    if (!saveVariants(product.id, next)) {
      setFeedback('Не удалось сохранить вариант.')
      return
    }
    setLibrary(next)
    setFeedback('Вариант сохранён в этом браузере.')
  }

  function openVariant(id: string) {
    const variant = library.variants.find(item => item.id === id)
    if (!variant) return
    const next = { ...library, activeId: id }
    if (!saveVariants(product.id, next)) {
      setFeedback('Не удалось открыть сохранённый вариант.')
      return
    }
    setLibrary(next)
    setDraft(variant.preferences)
    setTitle(variant.name)
    setFeedback('')
  }
  const [name, color] = finishes[finishIndex]
  function getOptions(value: Preferences): FurnitureOptions {
    if (product.id === 'sofa') return { kind: 'sofa', cushions: value.count, chaise: value.chaise }
    if (product.id === 'table') return { kind: 'table', tabletop: value.tabletop }
    if (product.id === 'shelving') return { kind: 'shelving', shelves: value.count }
    return { kind: 'storage', drawers: value.count }
  }
  function dimensionsOf(value: Preferences) {
    const depth = product.id === 'sofa' ? sofaFootprint(product.depth, value.chaise) : product.depth
    return { depth, label: value.width + ' × ' + product.height + ' × ' + depth + ' мм' }
  }
  function priceOf(value: Preferences) {
    return Math.round(product.price * value.width / product.width * finishes[value.finish][2] +
      optionSurcharge(getOptions(value), defaultCount))
  }
  const options = getOptions(draft)
  const { depth } = dimensionsOf(draft)
  const detailLabel = product.id === 'sofa' ? 'Подушки' : product.id === 'table' ? 'Столешница' :
    product.id === 'shelving' ? 'Полки' : 'Ящики'
  const price = priceOf(draft)
  const comparison = library.variants.find(item => item.id === compareId)

  return <main className="furniture-detail">
    <Link to="/#furniture">← В каталог</Link>
    <h1>{product.name}</h1>
    <div className="furniture-detail-grid">
      <figure>
        <div className="furniture-mode">
          <button type="button" className={show3D ? 'secondary' : 'primary'} onClick={() => setShow3D(value => !value)}>
            {show3D ? 'Вернуться к фото' : 'Открыть в 3D'}
          </button>
        </div>
        {show3D ? <Suspense fallback={<p role="status">Загружаем 3D…</p>}>
          <FurnitureModel shape={product.id} width={width} height={product.height} depth={depth} color={color} options={options} />
        </Suspense> : <FurniturePhoto product={product} />}
        <details><summary>Эскиз с размером</summary><Sketch product={product} width={width} color={color} detail={count} /></details>
        <figcaption>{options.kind === 'table' && options.tabletop === 'gaming' ? 'Игровая столешница · ' : ''}{width} × {product.height} × {depth} мм · {name}</figcaption></figure>
      <div className="furniture-mobile-bar">
        <strong>{rubles(price)}</strong>
        <button type="button" className="primary" aria-expanded={settingsOpen} aria-controls="furniture-settings"
          onClick={() => { setSettingsOpen(true); requestAnimationFrame(() => document.querySelector<HTMLButtonElement>('.furniture-settings-close')?.focus()) }}>Настроить</button>
      </div>
      <section className="furniture-settings" id="furniture-settings" data-open={settingsOpen} aria-label="Настройки изделия"
        onKeyDown={event => {
          if (event.key === 'Escape' && settingsOpen) {
            setSettingsOpen(false)
            document.querySelector<HTMLButtonElement>('.furniture-mobile-bar button')?.focus()
          }
        }}>
        <button className="secondary furniture-settings-close" type="button" onClick={() => {
          setSettingsOpen(false)
          document.querySelector<HTMLButtonElement>('.furniture-mobile-bar button')?.focus()
        }}>Закрыть настройки</button>
        <p>{product.details}</p>
        <fieldset><legend>Ширина</legend>
          <div className="view-switch">{widths.map(value => {
            return <button key={value} type="button" aria-pressed={width === value}
              onClick={() => update({ width: value })}>{value} мм</button>
          })}</div>
        </fieldset>
        <fieldset><legend>{product.id === 'sofa' ? 'Цвет обивки' : 'Отделка'}</legend>
          <div className="finish-list">{finishes.map(([label, sample], index) => <label key={label} className="choice">
            <input type="radio" name="finish" checked={index === finishIndex} onChange={() => update({ finish: index })} />
            <span className="finish-chip" style={{ backgroundColor: sample }} aria-hidden="true" />
            {label}
          </label>)}</div>
        </fieldset>
        {product.id === 'sofa' && <fieldset><legend>Компоновка дивана</legend>
          <div className="view-switch">
            {([['straight', 'Прямой'], ['left', 'Угол слева'], ['right', 'Угол справа']] as const).map(([value, label]) =>
              <button key={value} type="button" aria-pressed={chaise === value} onClick={() => update({ chaise: value })}>{label}</button>)}
          </div>
          <small>Сторона угла определяется при взгляде спереди.</small>
        </fieldset>}
        <fieldset><legend>{detailLabel}</legend>
          <div className="view-switch">
            {options.kind === 'table' ? (['rectangular', 'oval', 'gaming'] as const).map(value =>
              <button key={value} type="button" aria-pressed={tabletop === value}
                onClick={() => update({ tabletop: value })}>{tabletopOptions[value].label}</button>) :
              choices.map(value => <button key={value} type="button"
                aria-pressed={count === value} onClick={() => update({ count: value })}>{value}</button>)}
          </div>
        </fieldset>
        <output aria-label="Стоимость изделия">{rubles(price)}</output>
        <p><small>Демонстрационная стоимость</small></p>
        <fieldset className="variant-library"><legend>Варианты изделия</legend>
          {!!library.variants.length && <label>Открыть вариант
            <select value={library.activeId} onChange={event => openVariant(event.target.value)}>
              {library.variants.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
          </label>}
          <label>Название варианта <input value={title} maxLength={60} onChange={event => setTitle(event.target.value)} /></label>
          <div className="view-switch">
            <button className="primary" type="button" onClick={() => storeVariant(false)}>Сохранить вариант</button>
            <button className="secondary" type="button" onClick={() => storeVariant(true)}>Сохранить как копию</button>
          </div>
          {!!library.variants.length && <label>Сравнить с сохранённым
            <select value={compareId} onChange={event => setCompareId(event.target.value)}>
              <option value="">Не сравнивать</option>
              {library.variants.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
          </label>}
        </fieldset>
        {feedback && <p role="status">{feedback}</p>}
      </section>
    </div>
    {comparison && <section className="variant-panel" aria-label="Сравнение вариантов мебели">
      <h2>Сравнение вариантов</h2>
      <div className="variant-grid">
        {([[title || 'Текущий вариант', draft], [comparison.name, comparison.preferences]] as const).map(([label, value], index) =>
          <article key={index}>
            <h3>{label}</h3>
            <p>{dimensionsOf(value).label} · {finishes[value.finish][0]}</p>
            <p>{detailLabel}: {product.id === 'table' ? tabletopOptions[value.tabletop].label : value.count}</p>
            {product.id === 'sofa' && <p>{value.chaise === 'straight' ? 'Прямой' : value.chaise === 'left' ? 'Угол слева' : 'Угол справа'}</p>}
            <p>{rubles(priceOf(value))}</p>
          </article>)}
      </div>
      <p>Разница в цене: {rubles(price - priceOf(comparison.preferences))}</p>
    </section>}
  </main>
}

export function FurnitureDetail() {
  const { productId } = useParams()
  const product = products.find(item => item.id === productId)
  return product ? <FurnitureEditor key={product.id} product={product} /> :
    <main className="furniture-detail"><h1>Изделие не найдено</h1><Link to="/#furniture">В каталог</Link></main>
}
