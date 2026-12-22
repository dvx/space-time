import { particleName as name } from '@game/particle-names'
import { experimentId } from './tracks'
import type { ProofNode } from '@logic/inference'
import { $, element } from './dom'
import type { Experiment, Frame } from './scopes'
import type { Inspection } from './inspection'
import type { illustrations } from './guide'

export function children(proof: Experiment) {
  return proof.current().children.filter((track) => !track.archived)
}

export function sourceTrack(proof: Experiment, sample: ProofNode) {
  return proof.tracks.slice(1).find((track) => track.returns.some(({ node }) => node === sample))
}

export function inspectActions(proof: Experiment, look: Inspection | null, canStage: boolean) {
  const inspecting = look && !['result', 'compare'].includes(look.source)
  const selected = inspecting && look.selection
  $('parentPart').hidden = !selected
  $('stageSample').hidden = !inspecting || !!selected || look.source !== 'tile' || !canStage
  $('viewExperiment').hidden =
    !inspecting || !!selected || !look.item.node || !sourceTrack(proof, look.item.node)
}

// The record is a view of the returned proof. It cannot alter the live palette.
export function describeExperiment(
  body: HTMLElement,
  track: Frame,
  parent: Frame | undefined,
  diagram: ReturnType<typeof illustrations>['diagram'],
) {
  if (!track.assumption) return
  body.append(element('p', 'Started with virtual ' + name(track.assumption.f) + '.'))

  // An inherited sample's derivation belongs to the track that produced it.
  const seen = new Set<ProofNode>(parent?.samples.values())
  for (const child of track.children) {
    for (const { node } of child.returns) seen.add(node)
  }
  function visit(node: ProofNode) {
    if (seen.has(node)) return
    seen.add(node)
    if (node.rule === 'ass' || node.rule === 'pr') return
    for (const arg of node.args) visit(arg)
    if (node.rule === 'id') {
      body.append(element('p', node.args.map((p) => name(p.f)).join(' and ') + ' annihilated.'))
    } else if (node.args.length) {
      const inputs = node.args.flatMap((arg, i) => (i ? ['+', arg.f] : [arg.f]))
      diagram(body, [...inputs, '→', node.f], true)
    }
  }
  for (const sample of track.samples.values()) {
    const child = track.children.find((c) => c.returns.some(({ node }) => node === sample))
    if (child)
      body.append(element('p', experimentId(child.id) + ' returned ' + name(sample.f) + '.'))
    else if (sample !== track.result) visit(sample)
  }
  for (const { node } of track.returns) {
    if (node.rule === 'id') {
      body.append(element('p', node.args.map((p) => name(p.f)).join(' and ') + ' annihilated.'))
    } else {
      body.append(element('p', name(node.args[0].f) + ' orbits ' + name(track.assumption.f) + '.'))
    }
    body.append(element('h3', 'Returned ' + name(node.f)))
  }
}
