import { clearance, type Niche } from './niche'
import type { Wardrobe } from './model'

const fields = [
  ['width', 'Ширина ниши'], ['height', 'Высота ниши'],
  ['depth', 'Глубина ниши'], ['front', 'Место перед фасадом'],
] as const

export function NicheControls({ wardrobe, niche, update }: {
  wardrobe: Wardrobe; niche: Niche; update: (niche: Niche) => void
}) {
  const result = clearance(wardrobe, niche)
  const blocked = !result.bodyFits || result.front < 0

  return <section className="panel niche-panel" aria-labelledby="niche-title">
    <div>
      <h2 id="niche-title">Проверка в нише</h2>
      <p className="niche-note">Шкаф стоит по центру ниши. Место перед фасадом измеряется до ближайшего препятствия.</p>
    </div>
    <div className="niche-fields">
      {fields.map(([field, label]) => <label key={field}>
        {label}, мм
        <input type="number" min={0} max={10000} value={niche[field]} onChange={event => {
          const value = Number(event.target.value)
          if (Number.isInteger(value) && value >= 0 && value <= 10000) update({ ...niche, [field]: value })
        }} />
      </label>)}
    </div>
    <div className="niche-verdict" data-blocked={blocked} aria-live="polite">
      <strong>{!result.bodyFits ? 'Корпус не входит в нишу' : result.front < 0 ? 'Дверцам не хватает места' : 'Шкаф помещается'}</strong>
      <p>{result.front < 0 ? 'Добавьте перед фасадом ' + -result.front + ' мм.' : 'Запас перед фасадом: ' + result.front + ' мм.'}</p>
    </div>
    <dl className="niche-measures">
      {([['С каждой стороны', result.side], ['Сверху', result.top], ['По глубине', result.back]] as const).map(([label, amount]) => (
        <div key={label} data-blocked={amount < 0}><dt>{label}</dt><dd>{amount} мм</dd></div>
      ))}
    </dl>
    <small>Предварительная проверка по введённым размерам. Для распашной дверцы учитывается запас 45 мм на фурнитуру.</small>
  </section>
}
