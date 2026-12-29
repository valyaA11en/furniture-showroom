import { applyEdit, demoWardrobe, type Wardrobe } from './model'
import { clearance, hardwareClearance, type Niche } from './niche'

export const projects = [
  { id: 'hall', title: 'Узкая прихожая', width: 1200, depth: 450 },
  { id: 'bedroom', title: 'Шкаф в спальню', width: 1800, depth: 600 },
  { id: 'shared', title: 'Хранение на двоих', width: 2400, depth: 650 },
] as const

export function projectWardrobe(project: typeof projects[number]): Wardrobe {
  const sized = applyEdit(demoWardrobe, { type: 'dimension', dimension: 'width', value: project.width })
  return { ...(sized.ok ? sized.value : demoWardrobe), depth: project.depth }
}

export function fitOptions(wardrobe: Wardrobe, niche: Niche) {
  const options: { label: string; wardrobe: Wardrobe }[] = []
  let fitted = wardrobe
  for (const dimension of ['width', 'height', 'depth'] as const) {
    if (fitted[dimension] <= niche[dimension]) continue
    const result = applyEdit(fitted, { type: 'dimension', dimension, value: niche[dimension] })
    if (!result.ok) break
    fitted = result.value
  }
  if (fitted !== wardrobe && clearance(fitted, niche).bodyFits) {
    options.push({ label: 'Уменьшить корпус', wardrobe: fitted })
  }
  const split = {
    ...wardrobe,
    sections: wardrobe.sections.map(section =>
      section.door && section.width + hardwareClearance > niche.front && section.width >= 600
        ? { ...section, leaves: 2 as const } : section),
  }
  if (clearance(split, niche).front > clearance(wardrobe, niche).front) {
    options.push({ label: 'Разделить широкие дверцы', wardrobe: split })
  }
  return options
}
