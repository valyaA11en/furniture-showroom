import { Link } from 'react-router-dom'
import { projects } from './projects'
import { estimate, rubles } from './pricing'
import { clearance, type Niche } from './niche'
import type { Wardrobe } from './model'

export function ProjectGallery() {
  return <section className="project-gallery" id="projects">
    <h2>Готовые проекты</h2>
    <div className="project-grid">{projects.map(project => <Link className="project-card" key={project.id}
      to={'/configurator?project=' + project.id + '&mode=niche'}>
      <div className="project-facade" aria-hidden="true"><span /><span /><span /></div>
      <strong>{project.title} ↗</strong><small>{project.width} × 2200 × {project.depth} мм</small>
    </Link>)}</div>
  </section>
}

export function ProjectVariants({ original, alternative, niche }: {
  original: Wardrobe; alternative: Wardrobe; niche?: Niche
}) {
  const delta = estimate(alternative).total - estimate(original).total
  const height = Math.max(original.height, alternative.height)
  const width = Math.max(original.width, alternative.width)
  return <section className="panel variant-panel" aria-label="Сравнение вариантов">
    <h2>Сравнение вариантов</h2>
    <div className="variant-grid">
      {([[original, 'Исходный шкаф'], [alternative, 'Второй вариант']] as const).map(([model, title]) => {
        const space = niche && clearance(model, niche)
        return <article key={title}>
          <h3>{title}</h3>
          <svg viewBox={`-10 -10 ${width + 20} ${height + 20}`} role="img" aria-label={'Фасад · ' + title}>
            {model.sections.flatMap((section, index) => {
              const x = model.sections.slice(0, index).reduce((sum, item) => sum + item.width, 0)
              const leaves = section.door ? section.leaves ?? 1 : 1
              return Array.from({ length: leaves }, (_, leaf) => <rect key={section.id + '-' + leaf}
                x={x + leaf * section.width / leaves} y={height - model.height}
                width={section.width / leaves} height={model.height} strokeWidth={10} stroke="#796b87"
                fill={section.material === 'oak' ? '#d2ab82' : '#f5f0f7'} />)
            })}
          </svg>
          <p>{model.width} × {model.height} × {model.depth} мм</p>
          <p>{rubles(estimate(model).total)}</p>
          {space && <p>Перед фасадом: {space.front} мм · по бокам: {space.side} мм с каждой стороны</p>}
        </article>
      })}
    </div>
    <p>Разница в цене: {delta > 0 ? '+' : ''}{rubles(delta)}</p>
  </section>
}
