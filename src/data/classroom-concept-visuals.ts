import type { ConceptFigure, Diagram } from './classroom-concept-diagram'

export function escapeText(value: string) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
}

function renderDiagram(diagram: Diagram, barMax?: number): string {
  switch (diagram.kind) {
    case 'flow':
      return `<ol class="review-figure-items concept-flow">${diagram.steps
        .map(
          (step, index) => `<li>
        ${index ? '<span class="review-figure-connector" aria-hidden="true">→</span>' : ''}
        <div>${escapeText(step)}</div>
      </li>`,
        )
        .join('')}</ol>`
    case 'table':
      return `<table class="review-figure-table concept-table">
        <thead><tr>${diagram.columns.map((column) => `<th scope="col">${escapeText(column)}</th>`).join('')}</tr></thead>
        <tbody>${diagram.rows
          .map(
            ([label, ...cells]) => `<tr>
          <th scope="row">${escapeText(label)}</th>${cells.map((cell) => `<td>${escapeText(cell)}</td>`).join('')}
        </tr>`,
          )
          .join('')}</tbody>
      </table>`
    case 'grid':
      return `<div class="concept-grids">${diagram.panels
        .map(
          ([label, ...rows]) => `<div class="concept-grid">
        <div class="concept-pixels" aria-hidden="true"${diagram.palette ? ` data-palette="${diagram.palette}"` : ''} style="--pixel-columns:${rows[0].length}">
          ${Array.from(rows.join(''), (level) => `<span data-level="${level}"></span>`).join('')}
        </div>
        <span>${escapeText(label)}</span>
        <span class="concept-sr-only">逐行格值：${rows.map((row) => Array.from(row).join('、')).join('；')}</span>
      </div>`,
        )
        .join('')}</div>`
    case 'bars': {
      const max = barMax ?? Math.max(1, ...diagram.entries.map(([, value]) => value))
      return `<ul class="concept-bars">${diagram.entries
        .map(
          ([label, value]) => `<li>
        <span>${escapeText(label)}</span>
        <span class="concept-bar-track" aria-hidden="true"><span style="width:${(100 * value) / max}%"></span></span>
        <strong>${value.toLocaleString('zh-CN')}</strong>
      </li>`,
        )
        .join('')}</ul>`
    }
    case 'plot':
      return `<div class="concept-chart">
        <div class="concept-plot" aria-hidden="true">${diagram.series
          .map(([, points, lines], seriesIndex) => {
            const segments = lines
              ? points
                  .slice(1)
                  .map(([endX, endY], index) => {
                    const [startX, startY] = points[index]
                    const dx = endX - startX
                    const dy = (startY - endY) / 2
                    const angle = Math.atan2(dy, dx)
                    return `<span class="concept-segment" style="--x:${startX}%;--y:${100 - startY}%;--length:${Math.hypot(dx, dy)}%;--angle:${angle}rad"></span>`
                  })
                  .join('')
              : ''
            const markers =
              points.length <= 6 || !lines
                ? points
                    .map(
                      ([x, y]) =>
                        `<span class="concept-point" style="--x:${x}%;--y:${100 - y}%"></span>`,
                    )
                    .join('')
                : ''
            return `<div class="concept-series" data-series="${seriesIndex}">${segments}${markers}</div>`
          })
          .join('')}</div>
        <ul class="concept-legend">${diagram.series.map(([label], index) => `<li data-series="${index}">${escapeText(label)}</li>`).join('')}</ul>
        <div class="concept-plot-context">${escapeText(diagram.description)}</div>
      </div>`
  }
}

export function renderConceptFigure(id: string, [caption, content, takeaway]: ConceptFigure) {
  const captionId = `${id}-caption`
  let body: string

  if (content.kind === 'choices') {
    const barMax = Math.max(
      1,
      ...content.options.flatMap(([, diagram]) =>
        diagram.kind === 'bars' ? diagram.entries.map(([, value]) => value) : [],
      ),
    )
    body = `<fieldset class="concept-choice">
      <legend>${escapeText(content.prompt)}</legend>
      <div class="concept-options">${content.options
        .map(([label, diagram], index) => {
          const panelId = `${id}-option-${index}`
          return `<label><input type="radio" name="${id}" aria-controls="${panelId}"${index === 0 ? ' checked' : ''}>${escapeText(label)}</label>
          <div class="concept-option" id="${panelId}">${renderDiagram(diagram, barMax)}</div>`
        })
        .join('')}</div>
    </fieldset>`
  } else {
    body = renderDiagram(content)
  }

  return `<figure class="review-figure concept-figure" aria-labelledby="${captionId}">
    <figcaption id="${captionId}"><span>示意</span>${escapeText(caption)}</figcaption>
    ${body}
    ${takeaway ? `<p>${escapeText(takeaway)}</p>` : ''}
  </figure>`
}
