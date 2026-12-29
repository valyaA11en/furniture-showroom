import { drawerCount, type Wardrobe } from './model'

const number = new Intl.NumberFormat('ru-RU')
export const rubles = (value: number) => number.format(value) + ' ₽'

export function estimate(wardrobe: Wardrobe) {
  const width = wardrobe.width / 1000
  const height = wardrobe.height / 1000
  const depth = wardrobe.depth / 1000
  const caseArea = 2 * width * depth + (wardrobe.sections.length + 1) * height * depth + width * height
  const carcass = Math.round(caseArea * 1350)
  let filling = 0
  let doors = 0
  let hardware = 0

  for (const section of wardrobe.sections) {
    const span = section.width / 1000
    const boardRate = section.material === 'oak' ? 2150 : 1550
    if (section.filling === 'shelves') filling += Math.round((section.shelves ?? 4) * span * depth * boardRate)
    if (section.filling === 'rail') {
      filling += Math.round(850 + span * depth * boardRate)
      hardware += 650
    }
    if (section.filling === 'drawers') {
      filling += Math.round(drawerCount * (1150 + span * depth * boardRate))
      hardware += drawerCount * 720
    }
    if (section.door) {
      doors += Math.round(span * height * boardRate)
      hardware += 1200 * (section.leaves ?? 1)
    }
  }

  return {
    items: [
      { label: 'Корпус', amount: carcass },
      { label: 'Наполнение', amount: filling },
      { label: 'Дверцы', amount: doors },
      { label: 'Фурнитура', amount: hardware },
    ],
    total: carcass + filling + doors + hardware,
  }
}
