const key = 'spacetime.derivation.v2'
interface ExperimentSave {
  index: number
  experiments: Record<number, { steps: unknown[]; checkpoint: boolean }>
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function loadExperiments(levelCount: number): ExperimentSave {
  const empty = { index: 0, experiments: {} }
  try {
    const data: unknown = JSON.parse(localStorage.getItem(key) ?? 'null')
    if (!isRecord(data) || !isRecord(data.experiments)) return empty
    const index = data.index
    if (typeof index !== 'number' || !Number.isInteger(index) || index < 0 || index >= levelCount)
      return empty
    const save: ExperimentSave = { index, experiments: {} }
    for (let i = 0; i < levelCount; i++) {
      const experiment = data.experiments[i]
      if (isRecord(experiment) && Array.isArray(experiment.steps)) {
        save.experiments[i] = {
          steps: experiment.steps,
          checkpoint: experiment.checkpoint === true,
        }
      }
    }
    return save
  } catch {
    return empty
  }
}

export function saveExperiments(data: ExperimentSave) {
  try {
    localStorage.setItem(key, JSON.stringify(data))
  } catch {
    // The current experiment remains available when browser storage is full.
  }
}
