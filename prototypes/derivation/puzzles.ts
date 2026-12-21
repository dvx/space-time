import { parse } from '@logic/formula'

function puzzle(title: string, givens: string[], goal: string) {
  return {
    title,
    givens: givens.map(parse),
    goal: parse(goal),
    virtuals: true,
    annihilation: true,
    show: true,
  }
}

export const levels = [
  puzzle('Chain Reaction', ['A->B', 'B->(C->D)', 'C->~D', '(B&~C)->E'], 'A->E'),
  puzzle('Relay', ['P->Q', 'Q->R'], 'P->R'),
  puzzle('Spectator Effect', [], 'A->(B->A)'),
]
