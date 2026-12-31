import { Color, MathUtils } from 'three'
import { playableAtoms } from '@logic/formula'
import { tint } from '@render/orbits'
import './orbit.css'

interface Sector {
  name: string
  here: boolean
  complete: boolean
  current: boolean
  locked: boolean
}

// The engraving faces north. Rotate copies around Kepler, keeping the plaques upright.
function arc(r: number, angle: number, reverse = false) {
  const x = r * Math.sin(angle)
  const y = -r * Math.cos(angle)
  const end = reverse ? -x : x
  return `${-end} ${y} A${r} ${r} 0 ${angle > Math.PI / 2 ? 1 : 0} ${reverse ? 0 : 1} ${end} ${y}`
}

function band(inner: number, outer: number, angle: number) {
  return 'M' + arc(inner, angle) + 'L' + arc(outer, angle, true) + 'Z'
}

// The beam pipes pass the sealed bays, but the public truss stops at their doors.
const restricted = [
  { position: 0.7, degrees: 14, label: '危険' },
  { position: 0.9, degrees: 22, label: '立入禁止' },
]

const sectorDelay = (angle: number) => `--delay:${(angle / 360) * 400}ms`

function sealedBay(angle: number, width: number, label: string) {
  const edge = (Math.PI * width) / 360 - 0.01
  const door = width / 2 - 1.2
  return `<g class="orbit-seal" transform="rotate(${angle})" style="${sectorDelay(angle)}" aria-hidden="true">
    <path d="${band(365, 422, edge)}" fill="#0b0505" stroke="currentColor"/>
    <path d="M${arc(372, edge)} M${arc(415, edge)}" stroke="currentColor" stroke-dasharray="3 4"/>
    <path d="${band(380, 407, edge - 0.026)}" stroke="#661c13" fill="#1a0807"/>
    <path d="M${arc(418, edge * 0.54)}" stroke="#dc3b20" stroke-width="2"/>
    <g transform="rotate(${-door})"><use href="#orbit-door"/></g>
    <g transform="rotate(${door}) scale(-1 1)"><use href="#orbit-door"/></g>
    <g transform="translate(0 -393) rotate(${angle > 90 && angle < 270 ? 180 : 0})">
      <g transform="translate(${-10 * label.length} 0)">
        <path d="M0 -10L10 8H-10Z" fill="#ff3822"/>
        <path d="M0 -4V2M0 4V6" stroke="#170304" stroke-width="2.5"/>
      </g>
      <text x="12" lang="ja" text-anchor="middle" dominant-baseline="central">${label}</text>
    </g>
  </g>`
}

// Keep the truss spacing roughly constant as chapters are added.
function hardware(span: number) {
  const bays = Math.max(1, Math.round(span * 60))
  const width = (span * 360) / bays
  const half = Math.PI * span
  const edge = half - 0.006
  const modules = Array.from({ length: bays }, (_, i) => {
    const bearing = (i - (bays - 1) / 2) * width
    return `<use href="#orbit-cell" transform="rotate(${bearing}) scale(${width / 6} 1)"/>`
  })
  return `
    <defs>
      <g id="orbit-door" stroke="currentColor">
        <path d="M-6 -421H4L8 -417V-384L3 -379V-366H-6Z" fill="#270906"/>
        <path d="M-5 -412L6 -418M-5 -404L6 -410M-5 -396L6 -402M-5 -388L6 -394M-5 -380L6 -386" stroke-width="3"/>
        <path d="M-1 -376V-369" stroke="#ff4221" stroke-width="3"/>
      </g>
      <radialGradient id="orbit-jacket" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="421">
        <stop offset=".902" stop-color="#955026"/>
        <stop offset=".907" stop-color="#180e0b"/>
        <stop offset=".927" stop-color="#402210"/>
        <stop offset=".936" stop-color="#864623"/>
        <stop offset=".947" stop-color="#392012"/>
        <stop offset=".965" stop-color="#100a08"/>
        <stop offset=".97" stop-color="#a45a24"/>
      </radialGradient>
      <g id="orbit-cell" stroke="currentColor" stroke-width=".85">
        <path d="M-21 -420L-10 -411L0 -420L10 -411L21 -420M-21 -411L-10 -420L0 -411L10 -420L21 -411
                 M-19 -376L0 -366L19 -376M-19 -366L0 -376L19 -366" opacity=".75"/>
        <path d="M-19 -364L-21 -416L-17 -423H-14L-10 -419L-14 -364Z" fill="#1d100a"/>
        <path d="M-18 -364L-20 -415M-15 -364L-13 -419M-20 -386H-12M-20 -400H-12"/>
        <path d="M-20 -406H16V-398L12 -394H-16L-20 -398Z" fill="#120b09"/>
        <path d="M-13 -403H13M-13 -400H8M-13 -397H-2" opacity=".75"/>
        <path d="M-13 -390H10L14 -386V-382H-13Z" fill="#160d09"/>
        <path d="M-10 -386H10" stroke-width="5" stroke-dasharray="1 2.1"/>
        <path d="M-19 -407V-397M-19 -388V-380M-1 -403H8" stroke-width="1.65"/>
        <rect x="-20" y="-376" width="7" height="4" fill="#100907"/>
        <path d="M-16 -372V-376" stroke-width="3" stroke="#ffe1a4"/>
      </g>
      <g id="orbit-station">
        <path d="${band(366, 421, edge)}" stroke="currentColor" stroke-width="1.25"/>
        <path d="${band(378, 409, edge)}" fill="url(#orbit-jacket)" fill-opacity=".48" stroke="currentColor"/>
        ${modules.join('')}
        <path d="M${arc(376, edge)}M${arc(392, edge)}M${arc(411, edge)}" stroke="currentColor"/>
        <path d="M${arc(389, edge)}" stroke="currentColor" stroke-width="2" opacity=".43"/>
        <path d="${band(384, 394, edge / 2)}" fill="#170c09" stroke="currentColor"/>
        <path d="M${arc(389, edge / 2)}" stroke="currentColor" stroke-width="5" stroke-dasharray="2 3.5"/>
        <path d="M${arc(418, edge)}" stroke="currentColor" stroke-width="2" stroke-dasharray="12 21"/>
        <g stroke="currentColor" stroke-width="1.2">
          <path d="M-18 -421L-12 -427H12L18 -421V-402L11 -394V-372L6 -366H-6L-11 -372V-394L-18 -402Z" fill="#160c09"/>
          <path d="M-15 -418L-10 -423H10L15 -418V-404L9 -398H-9L-15 -404Z" fill="#382210"/>
          <path d="M-11 -417H11M-11 -414H11M-11 -411H11M-11 -408H11M-9 -405H9"/>
          <path d="M-7 -397V-372H7V-397M-11 -390H11M-11 -376H11"/>
          <path d="M-2 -394V-381M2 -394V-381" stroke-width="2"/>
          <path d="M-9 -400H9" stroke="#ffe0ac" stroke-width="2.5"/>
        </g>
      </g>
    </defs>`
}

// Adjacent trusses share a stepped joint. In a long bay the third contour
// divides the floor lengthwise, leaving a wider berth beneath each plaque.
function panels(half: number, left: number, right: number, split: boolean) {
  const point = (angle: number, r: number) => {
    const a = (angle * Math.PI) / 180
    return `${r * Math.sin(a)} ${-r * Math.cos(a)}`
  }
  const edge = (r: number, reverse = false) => {
    const end = reverse ? -half : half
    return `A${r} ${r} 0 ${half > 90 ? 1 : 0} ${reverse ? 0 : 1} ${point(end, r)}`
  }
  const inside = `M${point(-half, 364)} ${edge(364)} L${point(half, 375)} L${point(half + right, 386)}`
  const outside = `L${point(half + right, 403)} L${point(half, 422)} ${edge(422, true)} L${point(-half + left, 403)}`
  const close = `L${point(-half + left, 386)} L${point(-half, 375)}Z`
  if (!split) return [inside + outside + close]
  const seam = [
    point(-half + left, 400),
    point(-half * 0.14, 400),
    point(half * 0.12, 386),
    point(half + right, 386),
  ]
  const join = (i: number, sweep: number) => `A${i} ${i} 0 0 ${sweep}`
  return [
    `${inside} ${join(386, 0)} ${seam[2]} L${seam[1]} ${join(400, 0)} ${seam[0]} ${close}`,
    `M${seam[0]} ${join(400, 1)} ${seam[1]} L${seam[2]} ${join(386, 1)} ${seam[3]} ${outside}Z`,
  ]
}

function stationLayout(count: number) {
  const gates = restricted.map((bay) => ({ ...bay, after: Math.ceil(count * bay.position) }))
  const bays = []
  for (let i = 0; i < count;) {
    const split = i % 4 === 1 && i + 1 < count && !gates.some((g) => g.after === i + 1)
    i += split ? 2 : 1
    bays.push({
      split,
      weight: (split ? 1.75 : 1) + Math.sin(i * 2.4) * 0.22,
      gates: gates.filter((g) => g.after === i),
    })
  }
  const freeArc = restricted.reduce((degrees, bay) => degrees - bay.degrees, 360)
  const step = freeArc / bays.reduce((sum, bay) => sum + bay.weight, 0)
  let bearing = (-bays[0].weight * step) / 2
  let left = 0
  let sealed = ''
  const parts = bays.flatMap(({ split, weight, gates }, i) => {
    const half = (weight * step) / 2
    const angle = bearing + half
    const right =
      gates.length || i === bays.length - 1 ? 0 : Math.min(3, step * 0.1) * (i % 2 ? -1 : 1)
    const contours = panels(half, left, right, split)
    left = right
    bearing += 2 * half
    for (const gate of gates) {
      sealed += sealedBay(bearing + gate.degrees / 2, gate.degrees, gate.label)
      bearing += gate.degrees
    }
    return contours.map((shape, lane) => ({
      shape,
      angle,
      half,
      offset: split ? (lane ? 1 : -1) * half * 0.5 : 0,
      radius: split ? (lane ? 415 : 368) : 393,
    }))
  })
  return { parts, sealed }
}

function beam(radius: number, reverse: boolean, color: string) {
  // The trail ends at the same angle as the core, even on the mirrored rail.
  const halfAngle = 0.21
  const trail = `M${arc(radius, halfAngle)}`
  return `<g class="orbit-beam" color="${color}" transform="scale(${reverse ? -1 : 1} 1)">
    <defs>
      <linearGradient id="orbit-tail-${radius}">
        <stop stop-color="currentColor" stop-opacity="0"/>
        <stop offset=".55" stop-color="currentColor" stop-opacity=".48"/>
        <stop offset=".9" stop-color="currentColor"/>
        <stop offset="1" stop-color="#fff"/>
      </linearGradient>
      <radialGradient id="orbit-lamp-${radius}">
        <stop stop-color="#fff"/>
        <stop offset=".24" stop-color="currentColor"/>
        <stop offset=".5" stop-color="currentColor" stop-opacity=".4"/>
        <stop offset="1" stop-color="currentColor" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <g>
      <path d="${trail}" stroke="url(#orbit-tail-${radius})" opacity=".2" stroke-width="6"/>
      <path d="${trail}" stroke="url(#orbit-tail-${radius})" stroke-width="2.6"/>
      <g transform="rotate(${MathUtils.radToDeg(halfAngle)}) translate(0 ${-radius})">
        <circle r="17" fill="url(#orbit-lamp-${radius})"/>
        <circle r="2.7" fill="#fff"/>
      </g>
    </g>
  </g>`
}

export function createOrbit(host: HTMLElement, sectors: Sector[], select: (index: number) => void) {
  const ring: SVGSVGElement & { moveBefore?(node: Element, before: Element): void } =
    document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  ring.classList.add('map-orbit')
  ring.setAttribute('viewBox', '-500 -500 1000 1000')
  ring.setAttribute('aria-label', 'Chapters')
  ring.setAttribute('role', 'group')
  const { parts, sealed } = stationLayout(sectors.length)
  const atoms = [...playableAtoms]
  const beamColor = () => {
    const [atom] = atoms.splice(MathUtils.randInt(0, atoms.length - 1), 1)
    return new Color(tint(atom)).getStyle()
  }
  // Draw the stationary controls above every truss and both circulating beams.
  const racks: string[] = []
  const labels = sectors.map((sector, index) => {
    const { angle, half, offset, radius, shape } = parts[index]
    const status = sector.complete
      ? 'complete'
      : sector.current
        ? 'current'
        : sector.locked
          ? 'locked'
          : 'open'
    const number = String(index).padStart(2, '0')
    const placement = `transform="rotate(${angle})" data-status="${status}"
        style="${sectorDelay(angle + offset)};--lift:${offset < 0 ? 1 : -1}"`
    racks.push(`<g class="orbit-rack" ${placement}>
      <g class="orbit-module">
        <g class="orbit-lift">
          <path d="${shape}" fill="#090607"/>
          <g clip-path="url(#orbit-panel-${index})" class="orbit-truss" opacity="${index % 2 ? 0.58 : 0.82}"><use href="#orbit-station"/></g>
          <path d="${shape}" stroke="#050508" stroke-width="10"/>
          <path class="orbit-seam" d="${shape}"/>
          <path class="orbit-signal" d="M${arc(offset > 0 ? 424 : 354, (half * Math.PI) / 180 - 0.02)}" stroke="currentColor" stroke-width="3"/>
        </g>
      </g>
    </g>
    <clipPath id="orbit-panel-${index}"><path d="${shape}"/></clipPath>`)
    return `<g class="map-sector" ${placement} role="button" tabindex="0"
        data-index="${index}" aria-pressed="false">
      <path class="orbit-target" fill="transparent" d="${shape}"/>
      <g transform="rotate(${offset}) translate(0 -${radius}) rotate(${-angle - offset})">
        <path class="orbit-target" fill="transparent" d="M-34 -25H34V25H-34Z"/>
        <g class="orbit-badge">
          <path class="orbit-plaque" d="M-28 -20H19L28 -11V20H-19L-28 11Z"/>
          <path class="orbit-index" d="M-23 -15V-4M23 15V4" stroke-width="2.4"/>
          <text y="1" dominant-baseline="central" text-anchor="middle">${number}</text>
        </g>
      </g>
    </g>`
  })
  ring.innerHTML = `
    ${hardware(Math.min(1, (2 * Math.max(...parts.map((p) => p.half)) + 8) / 360))}
    <g stroke="currentColor" class="orbit-track">
      <circle r="393" stroke-width="65" stroke="#0d0601" opacity=".65"/>
      <circle r="359" stroke-width="3"/>
      <circle r="363"/>
      <circle r="426" stroke-width="2"/>
      <circle r="429"/>
      <circle r="432" stroke-dasharray="1 3" stroke-width="4"/>
      <circle r="437" pathLength="180" stroke-dasharray=".13 .87" stroke-width="9"/>
      <circle r="351" pathLength="360" stroke-dasharray=".2 .8" stroke-width="3"/>
    </g>
    ${racks.join('')}
    ${sealed}
    ${beam(359, false, beamColor())}
    ${beam(426, true, beamColor())}
    ${labels.join('')}`
  const hardwareGroups = ring.querySelectorAll<SVGGElement>('.orbit-rack')
  const controls = ring.querySelectorAll<SVGGElement>('.map-sector')
  const move = (ring.moveBefore ?? ring.insertBefore).bind(ring)
  // Each clip path marks a resting slot. Paint selection above the ring, hover above selection.
  const slots = Array.from(hardwareGroups, (rack) => rack.nextElementSibling!)
  function stackRacks() {
    const hovered = ring.querySelector<SVGGElement>('.map-sector:hover')
    const top = hovered && hardwareGroups[Number(hovered.dataset.index)]
    if (top && top.nextElementSibling !== controls[0]) move(top, controls[0])
    hardwareGroups.forEach((rack, i) => {
      if (rack === top) return
      const before = rack.classList.contains('selected') ? (top ?? controls[0]) : slots[i]
      if (rack.nextElementSibling !== before) move(rack, before)
    })
  }
  controls.forEach((control, index) => {
    const info = sectors[index]
    if (info.here) control.setAttribute('aria-current', 'location')
    control.setAttribute('aria-label', `Chapter ${index} · ${info.name}, ${control.dataset.status}`)
    const rack = hardwareGroups[index]
    const highlight = () => {
      rack.classList.toggle('highlight', control.matches(':hover, :focus-visible'))
      stackRacks()
    }
    control.onpointerenter = control.onpointerleave = highlight
    control.onfocus = control.onblur = highlight
    control.onclick = () => select(index)
    control.onkeydown = (event) => {
      if (event.key !== 'Enter' && event.key !== ' ') return
      event.preventDefault()
      event.stopPropagation()
      if (!event.repeat) select(index)
    }
  })
  host.append(ring)
  return {
    select(index: number) {
      controls.forEach((sector, i) => {
        sector.setAttribute('aria-pressed', String(i === index))
        hardwareGroups[i].classList.toggle('selected', i === index)
      })
      stackRacks()
    },
    dispose() {
      ring.remove()
    },
  }
}
