import { describe, expect, it } from 'vitest'
import { renderLatex } from '../src/lib/renderLatex'

describe('renderLatex', () => {
  it('renders TeX delimiters without interpreting user text as HTML', async () => {
    const output = document.createElement('div')
    output.textContent = String.raw`<img src=x> $x^2$ \(y\) $$\frac{1}{2}$$ \[z\]`
    await renderLatex(output)
    expect(output.querySelectorAll('.katex')).toHaveLength(4)
    expect(output.querySelectorAll('.katex-display')).toHaveLength(2)
    expect(output.querySelector('img')).toBeNull()
  })
})
