export interface NavLink {
  id: string
  label: string
  keywords?: string
  children?: NavLink[]
}

export interface Course {
  id: string
  name: string
  shortName: string
  description: string
  accent: string
  softAccent: string
  icon:
    | 'chart'
    | 'cpu'
    | 'network'
    | 'wave'
    | 'book'
    | 'sigma'
    | 'landmark'
    | 'signal'
    | 'library'
    | 'database'
    | 'code'
    | 'graph'
    | 'cube'
    | 'formula'
    | 'waveform'
    | 'sine'
    | 'brain'
    | 'image'
    | 'classics'
    | 'flag'
  tags: string[]
  html?: string
  nav: NavLink[]
  renderer?: 'katex' | 'mathjax'
  interactionScript?: string
  featured?: boolean
}
