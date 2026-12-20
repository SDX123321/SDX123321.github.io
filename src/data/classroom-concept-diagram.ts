export type Diagram =
  | { kind: 'flow'; steps: string[] }
  | { kind: 'table'; columns: string[]; rows: string[][] }
  | { kind: 'grid'; panels: PixelPanel[]; palette?: 'temperature' }
  | { kind: 'bars'; entries: [string, number][] }
  | { kind: 'plot'; description: string; series: PlotSeries[] }

type PixelPanel = [label: string, ...rows: string[]]
type Point = [number, number]
type PlotSeries = [label: string, points: Point[], lines?: boolean]

export type ConceptFigure = [
  caption: string,
  diagram: Diagram | { kind: 'choices'; prompt: string; options: [string, Diagram][] },
  takeaway?: string,
]

export const flow = (...steps: string[]): Diagram => ({ kind: 'flow', steps })
export const table = (columns: string[], ...rows: string[][]): Diagram => ({
  kind: 'table',
  columns,
  rows,
})
export const grid = (...panels: PixelPanel[]): Diagram => ({ kind: 'grid', panels })
export const bars = (...entries: [string, number][]): Diagram => ({ kind: 'bars', entries })
export const plot = (description: string, ...series: PlotSeries[]): Diagram => ({
  kind: 'plot',
  description,
  series,
})
export const choices = (prompt: string, ...options: [string, Diagram][]): ConceptFigure[1] => ({
  kind: 'choices',
  prompt,
  options,
})
