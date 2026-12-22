import { createRoot } from 'react-dom/client'
import type { WebGLRenderer } from 'three'
import { particleName } from '@game/particle-names'
import { $, element } from '../dom'
import type { Level } from '../levels'
import type { WorkbenchTextures } from '../workbench'
import { persist, type Progress } from '../campaign'
import { EvaConnectors } from './eva/connectors'
import { EvaStatTile } from './eva/stat-tile'
import { EvaStatusPlate } from './eva/status-plate'
import { instrument } from './instrument'
import { initialSpin, lesson, readSpin, type Reading } from './lessons'
import './analysis.css'

type Instrument = ReturnType<typeof instrument>
function RecordPanel({ record, lab }: { record: Reading; lab: Instrument }) {
  const { labels, rows, index, paths } = record
  const lit = rows.flatMap((s, i) =>
    [...s].flatMap((bit, j) => (bit === '1' ? ['bcde'[j] + i] : [])),
  )
  return (
    <aside
      className="eu-sync readings"
      aria-label="Spin record"
      data-channels={labels.length}
      style={{ '--channels': labels.length, '--rows': rows.length } as React.CSSProperties}
    >
      <div className="eu-sync-head">
        <div className="eu-sync-source">SPIN RECORD</div>
        <EvaStatusPlate tone="neutral" label={'ROW 0' + (index + 1)} />
      </div>
      <div
        className="eu-sync-readouts"
        style={{ gridTemplateColumns: 'repeat(' + labels.length + ',1fr)' }}
      >
        {labels.map((name, i) => (
          <EvaStatTile
            key={name}
            label={name.toUpperCase()}
            onMouseEnter={() => lab.highlight(paths[i])}
            onMouseLeave={() => lab.highlight('')}
          />
        ))}
      </div>
      <EvaConnectors
        value={lit}
        variant="slab"
        bank={{ columns: labels, active: index, rows }}
        interactive={false}
        labels="none"
        absoluteLines={false}
        borderLine={false}
      />
    </aside>
  )
}

export function analysis(
  level: Level,
  progress: Progress,
  renderer: WebGLRenderer,
  fx: WorkbenchTextures,
  explain: (text: string) => void,
  complete: () => void,
) {
  const lab = instrument($('chamber'), renderer, fx)
  const host = element('div', null, 'spin-ui')
  document.body.append(host)
  const ui = createRoot(host)
  const state = (progress.spin ??= initialSpin(level.control))
  document.body.classList.add('building', 'analyzing')
  $('builder').hidden = false
  $('synthPurpose').textContent = 'Spin analysis'
  $('chamber').style.cursor = 'default'
  $('chamber').setAttribute('aria-label', level.title)
  function select(key: string) {
    if (!state.tried.includes(key)) state.tried.push(key)
    if (key === 'A') state.rho = !state.rho
    else state.delta = !state.delta
    update()
  }
  // Preview the drop without marking a reading or completing the lesson.
  function render(count = state.layers) {
    const { view, title, record } = readSpin(level, { ...state, layers: count })
    $('draftName').textContent = title
    lab.set(view, select)
    ui.render(
      <>
        <div className="outcome">
          <EvaStatusPlate tone={view.up ? 'ok' : 'warn'} label={view.up ? 'UP' : 'DOWN'} />
        </div>
        {record && <RecordPanel record={record} lab={lab} />}
        <div className="inputs" role="group" aria-label="Set spin">
          {view.inputs.map((key, i) => {
            const name = particleName(key)
            const action = 'Flip ' + name + ' spin, currently ' + (view.spins[i] ? 'up' : 'down')
            return (
              <div key={key} className="eu-stack-xs eu-center">
                <button
                  type="button"
                  aria-label={action}
                  className="trayHit"
                  onClick={() => select(key)}
                >
                  {name}
                </button>
              </div>
            )
          })}
          {view.invert && (
            <div className="eu-stack-xs eu-center">
              <div className="trayHit" data-invert="" aria-label="Drag Invert onto the particle">
                Invert
              </div>
            </div>
          )}
        </div>
      </>,
    )
  }
  function update() {
    render()
    const step = lesson(level, state)
    if (step.done && !progress.solved) complete()
    explain(step.text)
    persist()
  }
  if (level.control === 'spin-inversion') {
    lab.invert(
      (depth) => render(depth ?? state.layers),
      (depth) => {
        state.layers = depth
        update()
      },
    )
  }
  update()
  return {
    draw: lab.draw,
    dispose() {
      lab.dispose()
      ui.unmount()
      host.remove()
      $('builder').hidden = true
      $('draftName').removeAttribute('data-model')
      document.body.classList.remove('building', 'analyzing')
    },
  }
}
