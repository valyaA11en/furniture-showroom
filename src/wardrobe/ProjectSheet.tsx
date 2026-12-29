import { fillings, materials, type Wardrobe } from './model'
import { clearance, type Niche } from './niche'
import { estimate, rubles } from './pricing'

export function ProjectSheet({ wardrobe, niche }: { wardrobe: Wardrobe; niche?: Niche }) {
  const result = niche && clearance(wardrobe, niche)
  return <section className="project-sheet panel" aria-label="Лист проекта">
    <h2>Лист проекта</h2>
    <p>{wardrobe.width} × {wardrobe.height} × {wardrobe.depth} мм · {rubles(estimate(wardrobe).total)}</p>
    <svg viewBox={`0 0 ${wardrobe.width} ${wardrobe.height}`} aria-label="Фасад шкафа" role="img">
      {wardrobe.sections.map((section, index) => {
        const x = wardrobe.sections.slice(0, index).reduce((sum, item) => sum + item.width, 0)
        return <g key={section.id}>
          <rect x={x} y={0} width={section.width} height={wardrobe.height} fill={section.material === 'oak' ? '#d4ae83' : '#f6f2ec'} stroke="#524535" strokeWidth={8} />
          {section.door && section.leaves === 2 && <path d={`M${x + section.width / 2} 0v${wardrobe.height}`} stroke="#524535" strokeWidth={6} />}
        </g>
      })}
    </svg>
    <ol>{wardrobe.sections.map(section => <li key={section.id}>{section.width} мм · {fillings[section.filling]} · {materials[section.material]} · {section.door ? (section.leaves === 2 ? 'две створки' : 'одна створка') : 'без дверцы'}</li>)}</ol>
    {result && <p>Зазоры, мм. С каждой стороны {result.side}, сверху {result.top}, по глубине {result.back}, перед фасадом {result.front}.</p>}
    <small>Демонстрационная стоимость. Размеры и монтажные зазоры требуют проверки перед заказом.</small>
    <button className="secondary" type="button" onClick={() => window.print()}>Печать или PDF</button>
  </section>
}
