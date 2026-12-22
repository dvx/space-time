import { particleName } from '@game/particle-names'

// forallx Calgary §§4.3, 5, 6.2. Begin with atoms, then vary the outermost operation.
interface ModelLesson {
  shelf: string
  forms: string
  invert?: boolean
  prompt: string
  next?: { model: string; prompt: string }
  result: string
}

export const matter: Record<string, ModelLesson> = {
  'build-atom': {
    shelf: 'AB',
    forms: '',
    prompt:
      'All matter in our universe is made up of particles. Some, like Rho and Delta, have no smaller particles inside them. We call these **elementary particles**. Drag Rho from the shelf into the centre of the Synth.',
    result:
      'This is a model of Rho. We can use the Synth to build models of other particles from it.',
  },
  'build-shell': {
    shelf: 'A',
    forms: '',
    invert: true,
    prompt:
      'One way to make a new particle is to enclose a particle in a shell. We call this **inversion**. Drag the gold ring onto Rho.',
    result:
      'Rho inside one shell is called Rho-1. The number tells us how many shells surround Rho.',
  },
  'build-bond': {
    shelf: 'AB',
    forms: '&',
    prompt:
      'Two particles can also be joined to form a single particle. Drag Delta onto Rho to form a **Bond**.',
    result:
      'The two particles sit side by side inside a common field. We call this Bond ' +
      particleName('AB&') +
      '.',
  },
  'build-superposition': {
    shelf: 'AB',
    forms: '&|',
    prompt:
      'The same two particles can be arranged in more than one way. Drag Delta onto Rho again. This time choose **Superposition**.',
    result:
      'This is ' +
      particleName('AB|') +
      '. It has the same parts as the Bond. In Superposition a bright loop joins the two particles.',
  },
  'build-resonance': {
    shelf: 'AB',
    forms: '&|>',
    prompt:
      'One particle can orbit another. We call this arrangement a **Resonance**. Drag Delta onto Rho and choose **Resonance**.',
    result:
      'This particle is called Pion. Rho, at the centre, is its **nucleus**. Delta, in orbit around Rho, is its **satellite**.',
  },
  'build-inner': {
    shelf: 'AB',
    forms: '&|>',
    invert: true,
    prompt: 'Can we use Rho-1 to form a Bond? First, drag the gold ring onto Rho.',
    next: {
      model: 'A~',
      prompt: 'Now drag Delta onto Rho-1 and choose **Bond**.',
    },
    result: 'The two parts of this Bond are Rho-1 and Delta.',
  },
  'build-outer': {
    shelf: 'AB',
    forms: '&|>',
    invert: true,
    prompt: 'What happens if we reverse the order? First, drag Delta onto Rho and choose **Bond**.',
    next: {
      model: 'AB&',
      prompt: 'Now drag the gold ring onto the outer edge of the Bond.',
    },
    result: 'This time the shell surrounds the whole Bond of Rho and Delta.',
  },
  'build-nucleus': {
    shelf: 'ABC',
    forms: '&|>',
    invert: true,
    prompt:
      'Can a whole Bond be the nucleus of a Resonance? Drag Sigma to the outer edge of the Bond and choose **Resonance**.',
    result:
      'Sigma now orbits the whole Bond. Looking from the outside in, we find a Resonance first and a Bond inside it.',
  },
}
