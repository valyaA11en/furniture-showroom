export const tabletopOptions = {
  rectangular: { label: 'Прямоугольная', surcharge: 0 },
  oval: { label: 'Овальная', surcharge: 650 },
  gaming: { label: 'Игровая с вырезом', surcharge: 1300 },
} as const

export type Tabletop = keyof typeof tabletopOptions
export type Chaise = 'straight' | 'left' | 'right'
export type FurnitureOptions =
  | { kind: 'sofa'; cushions: number; chaise: Chaise }
  | { kind: 'table'; tabletop: Tabletop }
  | { kind: 'shelving'; shelves: number }
  | { kind: 'storage'; drawers: number }

export function optionCount(options: FurnitureOptions) {
  switch (options.kind) {
    case 'sofa': return options.cushions
    case 'shelving': return options.shelves
    case 'storage': return options.drawers
    case 'table': return 0
  }
}

export function optionSurcharge(options: FurnitureOptions, baseline: number) {
  if (options.kind === 'table') return tabletopOptions[options.tabletop].surcharge
  if (options.kind === 'sofa') {
    return (options.cushions - baseline) * 1800 + (options.chaise === 'straight' ? 0 : 8900)
  }
  return (optionCount(options) - baseline) * 650
}

export function sofaFootprint(baseDepth: number, chaise: Chaise) {
  return chaise === 'straight' ? baseDepth : baseDepth + 620
}

export function chaiseCenter(width: number, baseDepth: number, fullDepth: number, side: Exclude<Chaise, 'straight'>) {
  return { x: (side === 'left' ? -1 : 1) * (width / 2 - .4), z: fullDepth / 2, extension: fullDepth - baseDepth }
}

export function gamingCutout(width: number, depth: number) {
  return { right: width * .24, left: -width * .24, front: depth / 2, control: depth / 2 - .24 }
}

export function isTabletop(value: unknown): value is Tabletop {
  return value === 'rectangular' || value === 'oval' || value === 'gaming'
}

export function isChaise(value: unknown): value is Chaise {
  return value === 'straight' || value === 'left' || value === 'right'
}
