import * as T from 'three'
import type { assets } from './orbits'
import type { Derivation } from './timeline'
import type { TrackMarker, ProjectedMarker, Drag } from './markers'
import { makeModel } from '@render/nucleus'
import { tint, pos } from './orbits'
import { particleName as name } from '@game/particle-names'
import { identity } from '@game/reactions'

interface DrawOptions {
  game: Derivation
  time: number
  clock: number
  width: number
  height: number
  stage: string[]
  markers: (items: ProjectedMarker[]) => void
  playing: boolean
  hover: string
  dragging: Drag | null
  demo: boolean
  transition?: boolean
  commands: {
    menu(): void
    run(): void
    cd(): void
    id(): void
    pause(): void
    stop(): void
    note: string
    playLabel: string
    title: string
  }
}
const inks = { normal: '#9fbecc', show: '#eff7ff', cd: '#6de4f3', id: '#ff5c54' }
const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x))
const ease = (t: number) => {
  t = clamp(t)
  return t * t * (3 - 2 * t)
}
const blend = T.AdditiveBlending
const gold = '#ffb66e',
  pale = '#dbe8ee'
const right = new T.Vector3(),
  up = new T.Vector3()
const TWO = Math.PI * 2

// Unwrapped angles keep successive turns in proof order.
export function tracks(scene: T.Scene, camera: T.PerspectiveCamera, fx: ReturnType<typeof assets>) {
  const root = new T.Group()
  root.name = 'Derivation'
  scene.add(root)
  type Strand = {
    line: T.Line<T.BufferGeometry, T.LineBasicMaterial>
    beads: T.Points<T.BufferGeometry, T.PointsMaterial>
    a: T.BufferAttribute
  }
  type Plate = T.Mesh<T.PlaneGeometry, T.MeshBasicMaterial> & {
    drop: () => void
    tag: string
    ww: number
    mark?: boolean
  }
  type SampleModel = ReturnType<typeof makeModel> & { key?: string; mark?: boolean }
  const strands: Strand[] = [],
    rings: T.Points<T.BufferGeometry, T.PointsMaterial>[] = [],
    spots: T.Sprite[] = []
  const models = new Map<string, SampleModel>(),
    plates = new Map<string, Plate>()
  let ns = 0,
    nl = 0,
    nr = 0,
    step = 0.055,
    w: number,
    h: number,
    view: number,
    now: number,
    center: { x: number; y: number },
    head: T.Vector3,
    dx: number,
    az: number,
    hot: string,
    data: ProjectedMarker[]
  const v = new T.Vector3(),
    pt = new T.Vector3()
  const at = (t: number, y: number, out = new T.Vector3()) => pos(t * step, y, out)
  const project = (a: T.Vector3) => {
    v.copy(a).project(camera)
    return { x: (1 + v.x) * w * 0.5, y: (1 - v.y) * h * 0.5 }
  }
  const px = (a: T.Vector3) =>
    (h * camera.projectionMatrix.elements[5]) /
    (-2 * v.copy(a).applyMatrix4(camera.matrixWorldInverse).z)
  const anchor = (a: T.Vector3, x: number, y: number) =>
    a.clone().addScaledVector(right, x).addScaledVector(up, -y)
  function spot(
    a: T.Vector3,
    tex: T.Texture,
    size: number,
    c: T.ColorRepresentation,
    opacity: number,
    aspect = 1,
  ) {
    if (!spots[ns]) {
      const b = new T.Sprite(
        new T.SpriteMaterial({ depthWrite: false, transparent: true, blending: blend, map: tex }),
      )
      spots.push(b)
      root.add(b)
    }
    const b = spots[ns++]
    b.visible = true
    b.material.color.set(c)
    b.material.opacity = opacity
    b.material.map = tex
    b.position.copy(a)
    b.scale.set(size * aspect, size, 1)
  }
  function particle(uid: string, f: string, a: T.Vector3, r: number, gain: number, ghost = false) {
    if (r < 0.001) return
    let m = models.get(uid)
    if (m && m.key !== f) {
      m.dispose()
      models.delete(uid)
      m = undefined
    }
    if (!m) {
      m = makeModel(f, fx)
      m.key = f
      root.add(m.root)
      m.open(1)
      m.root.traverse((q) => {
        q.layers.set(0)
        if ('material' in q && q.material instanceof T.Material)
          q.userData.orig = q.material.opacity
      })
      models.set(uid, m)
    }
    m.mark = true
    const scale = r / m.radius
    m.root.position.copy(a)
    m.root.quaternion.copy(camera.quaternion)
    m.root.scale.setScalar(scale)
    m.root.updateMatrixWorld(true)
    m.animate(camera, now * 0.001)
    m.root.traverse((q) => {
      if (!('material' in q) || !(q.material instanceof T.Material)) return
      q.material.opacity =
        q.userData.orig * gain * (ghost ? (q instanceof T.Sprite ? 0.42 : 0.81) : 1)
    })
    if (!ghost) spot(a, fx.aura, 5 * r, tint(f), 0.15 * gain)
  }
  // Release each label texture when it leaves the visible arc.
  function label(id: string, a: T.Vector3, text: string, color: string, style = 'name', alpha = 1) {
    if (!text || alpha < 0.025) return
    let m = plates.get(id)
    const tag = text + color + style
    if (m && m.tag !== tag) {
      m.drop()
      m = undefined
    }
    if (!m) {
      const cn = document.createElement('canvas'),
        ctx = cn.getContext('2d')!
      const font =
        style === 'head'
          ? '700 18px Barlow, Shippori'
          : style === 'note'
            ? '500 14px Space'
            : style === 'small'
              ? '13px Share'
              : '15px Share'
      ctx.font = font
      const ww = Math.ceil(ctx.measureText(text).width) + 16,
        hh = 32
      cn.width = ww * 3
      cn.height = hh * 3
      ctx.scale(3, 3)
      ctx.font = font
      ctx.fillStyle = color
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.shadowColor = '#000'
      ctx.shadowBlur = 8
      ctx.fillText(text, ww / 2, hh / 2 + 1)
      const tex = new T.CanvasTexture(cn)
      tex.colorSpace = T.SRGBColorSpace
      const mat = new T.MeshBasicMaterial({
        map: tex,
        transparent: true,
        depthWrite: false,
        toneMapped: false,
      })
      const plate = new T.Mesh(new T.PlaneGeometry(ww, hh), mat) as Plate
      m = plate
      root.add(plate)
      m.tag = tag
      m.ww = ww
      m.renderOrder = 5
      m.drop = () => {
        plate.removeFromParent()
        plate.geometry.dispose()
        mat.dispose()
        tex.dispose()
        plates.delete(id)
      }
      plates.set(id, m)
    }
    m.mark = true
    m.position.copy(a)
    m.quaternion.copy(camera.quaternion)
    m.material.opacity = alpha
    const size = Math.min(clamp(h / 840, 0.92, 1.28), (w * 0.9) / m.ww) / px(a)
    m.scale.setScalar(size)
    return m.ww * size * px(a)
  }
  function button(
    key: string,
    a: T.Vector3,
    text: string,
    color: string,
    act: () => void,
    style = 'name',
    title = text,
  ) {
    const width = label(key, a, text, hot === key ? '#ffffff' : color, style)
    data.push({ key, type: 'command', ...project(a), size: 32, width, title, act })
  }
  function ring(a: T.Vector3, r: number, c: T.ColorRepresentation, alpha: number, star = false) {
    // Batch the orbit into one point cloud per target.
    let ring = rings[nr++]
    if (!ring) {
      const geo = new T.BufferGeometry()
      geo.setAttribute('position', new T.BufferAttribute(new Float32Array(3 * 54), 3))
      ring = new T.Points(
        geo,
        new T.PointsMaterial({
          map: fx.point,
          transparent: true,
          blending: blend,
          depthWrite: false,
        }),
      )
      ring.frustumCulled = false
      root.add(ring)
      rings.push(ring)
    }
    const n = star ? 40 : 54,
      xyz = ring.geometry.attributes.position
    for (let i = 0; i < n; i++) {
      const u = (TWO * i) / n + now * 0.00012,
        rad = star ? r * (i % 2 ? 0.82 : 1) : r
      xyz.setXYZ(i, rad * Math.cos(u), rad * Math.sin(u), 0)
    }
    xyz.needsUpdate = true
    ring.geometry.setDrawRange(0, n)
    ring.quaternion.copy(camera.quaternion)
    ring.position.copy(a)
    ring.visible = true
    ring.material.size = star ? 0.01 : 0.007
    ring.material.opacity = alpha * 0.74
    ring.material.color.set(c)
  }
  // Forks change the height of the circular rail.
  function strand(
    lo: number,
    hi: number,
    y: (t: number) => number,
    color: string,
    gain: number,
    offset = 0,
    emphasis = false,
  ) {
    if (hi <= lo || gain < 0.005) return
    let g = strands[nl++]
    if (!g) {
      const geo = new T.BufferGeometry(),
        a = new T.BufferAttribute(new Float32Array(3 * 385), 3)
      a.setUsage(T.DynamicDrawUsage)
      geo.setAttribute('position', a)
      const m = new T.LineBasicMaterial({ transparent: true, depthWrite: false, blending: blend })
      const line = new T.Line(geo, m)
      const beads = new T.Points(
        geo,
        new T.PointsMaterial({
          map: fx.point,
          size: 0.006,
          blending: blend,
          transparent: true,
          depthWrite: false,
        }),
      )
      line.frustumCulled = beads.frustumCulled = false
      root.add(line, beads)
      strands.push((g = { line, beads, a }))
    }
    const count = clamp(Math.ceil(((hi - lo) * step * 3.12) / 0.014), 5, 384)
    for (let j = 0; j <= count; j++) {
      const t = lo + ((hi - lo) * j) / count
      at(t, y(t) + offset, pt)
      g.a.setXYZ(j, pt.x, pt.y, pt.z)
    }
    g.line.geometry.setDrawRange(0, count + 1)
    g.a.needsUpdate = true
    for (const obj of [g.line, g.beads]) {
      obj.visible = true
      obj.material.color.set(color)
    }
    g.line.material.opacity = gain * (emphasis ? 0.67 : 0.52)
    g.beads.material.opacity = gain * 0.96
    g.beads.material.size = emphasis ? 0.009 : 0.0065
    const inc = emphasis ? 0.29 : 0.92
    const phase = (now * 0.00032) % inc
    for (let t = Math.ceil((lo - phase) / inc) * inc + phase; t < hi; t += inc) {
      at(t, y(t) + offset, pt)
      spot(pt, fx.aura, 0.042, color, 0.22 * gain, 1.85)
      spot(pt, fx.point, emphasis ? 0.007 : 0.004, color, 0.85 * gain)
    }
  }
  function glint(a: T.Vector3, c: T.ColorRepresentation, amount: number) {
    spot(a, fx.aura, 0.16, c, 0.58 * amount)
    spot(a, fx.glint, 0.082, c, 0.86 * amount, 1.6)
    spot(a, fx.point, 0.011, 0xffffff, amount)
  }
  function draw({
    game,
    time,
    clock,
    width,
    height,
    stage,
    markers,
    playing,
    hover,
    dragging,
    demo,
    transition,
    commands,
  }: DrawOptions) {
    w = width
    h = height
    now = clock
    view = time
    hot = hover
    data = []
    ns = nl = nr = 0
    const aspect = w / h
    step = Math.min(0.069, 0.039 * Math.max(1.27, aspect))
    dx = (step * 3.12 * h * camera.projectionMatrix.elements[5]) / 2.56
    az = (view - 0.67) * step
    camera.position.set(4.4 * Math.sin(az), 0.22, 4.4 * Math.cos(az))
    camera.lookAt(0, 0, 0)
    camera.updateMatrixWorld(true)
    right.set(1, 0, 0).applyQuaternion(camera.quaternion)
    up.set(0, 1, 0).applyQuaternion(camera.quaternion)
    head = at(view, 0)
    center = project(head)
    const live = Math.abs(view - game.time) < 0.012 && !transition && !demo
    const forward = !!demo || transition
    const end = forward ? time : game.time
    const limit = 1.02 / step
    const left = view - limit,
      rightEnd = view + limit
    const turns = game.frames
    const weights = [1]
    let depth = 0,
      active = turns[0]
    const opened = [active]
    for (let i = 1; i < turns.length; i++) {
      const f = turns[i]
      if (view <= f.start - 1 || (f.end !== null && view >= f.end)) {
        weights[i] = 0
        continue
      }
      const amt =
        ease((view - f.start + 1) / 0.91) * (f.end === null ? 1 : ease((f.end - view) / 0.91))
      weights[i] = amt
      depth += amt
      opened.push(f)
      if (amt > 0.48) active = f
    }
    const gap = Math.min(0.19, 0.556 / Math.max(1, depth))
    let high = depth * gap
    const ys = [high],
      curves: ((t: number) => number)[] = [() => ys[0]]
    for (const f of opened.slice(1)) {
      const prev = ys[f.parent!]
      high -= gap * weights[f.id]
      ys[f.id] = high
      const base = high
      curves[f.id] = (t) => {
        const entering = ease((t - f.start + 0.84) / 0.79)
        const leaving =
          f.end === null || (forward && view <= f.end - 1) ? 1 : ease((f.end - t) / 0.82)
        return prev + (base - prev) * entering * leaving
      }
    }
    const mark = (item: TrackMarker, a: T.Vector3, r: number, alpha = 1, ghost = false) => {
      const { key, f } = item
      if (alpha < 0.02) return
      const { x, y } = project(a),
        sz = r * px(a)
      if (x < -80 || x > w + 80) return
      const on = hot === key,
        goal = item.type === 'goal'
      const gain = alpha * (on ? 1.18 : 1)
      if (f) particle(key, f, a, r * (on ? 1.08 : 1), gain, ghost)
      if (goal) {
        ring(a, r * 1.21, item.color || pale, gain, !f)
        if (!f) {
          spot(a, fx.aura, r * 3.5, inks.id, 0.33 * alpha)
          for (let j = 0; j < 28; j++) {
            const u = (j * TWO) / 28
            const c = anchor(a, r * 0.95 * Math.cos(u), r * 0.95 * Math.sin(u))
            spot(c, fx.aura, r * 0.6, inks.id, alpha * 0.57)
          }
        }
      }
      const labelY = r + 0.023
      const showName = item.text ?? (f ? name(f) : '')
      if (alpha > 0.38) {
        if (goal) {
          const shift = r + 0.096
          label(
            key + 'name',
            anchor(a, shift, 0.014),
            showName,
            on ? '#ffffff' : pale,
            'name',
            alpha,
          )
          label(
            key + 'cap',
            anchor(a, shift, -0.016),
            item.cap || '',
            item.color || pale,
            'small',
            alpha,
          )
        } else {
          label(
            key + 'name',
            anchor(a, 0, labelY),
            showName,
            on ? '#fff' : item.color || pale,
            'name',
            alpha,
          )
          if (item.cap)
            label(key + 'cap', anchor(a, 0, -labelY), item.cap, item.color || gold, 'small', alpha)
        }
        data.push({ ...item, x, y, size: Math.max(38, sz * 2.4) })
      }
    }
    const given = game.level.givens
    const goalT = end + 3.92
    for (const f of opened) {
      const kind = f.kind,
        activeFr = f === active,
        id = f.id,
        y = curves[id],
        gain = weights[id]
      const curveEnd = f.end === null || (forward && view < f.end - 1) ? Infinity : f.end
      const lo = Math.max(left, id ? f.start - 0.84 : -Math.max(1, given.length) + 0.68)
      const hi = Math.min(curveEnd, rightEnd)
      const color = inks[kind]
      const power = (activeFr ? 0.9 : 0.58) * gain
      const off = kind === 'cd' ? 0.004 : 0
      strand(lo, hi, y, color, power, off)
      if (off) strand(lo, hi, y, color, power * 0.85, -off)
      if (id && lo > left) glint(at(lo, y(lo)), color, gain)
      if (!id && lo > left) glint(at(lo, y(lo)), pale, 0.8)
      if (id && curveEnd < rightEnd) glint(at(curveEnd, y(curveEnd)), color, gain)
      if (f.end === null || (forward && f.end > view + 0.2)) {
        if (goalT < rightEnd && !(!id && game.solved && (!demo || view >= game.time))) {
          const a = at(goalT, ys[id])
          mark(
            {
              key: 'g' + id,
              type: 'goal',
              fr: f,
              f: f.goal,
              color,
              cap: !id ? 'TARGET' : kind === 'id' ? 'RETURN' : kind === 'cd' ? 'RECOVER' : 'TARGET',
              text: f.goal ? name(f.goal) : name(f.target),
              title: f.goal ? 'Inspect ' + name(f.goal) : 'Annihilation for ' + name(f.target),
            },
            a,
            0.057,
            gain * (activeFr ? 1 : 0.88),
            true,
          )
        }
      }
    }
    // A folded branch keeps both junctions on its parent.
    if (!forward)
      for (const f of turns) {
        if (!f.id || !weights[f.parent!] || weights[f.id] === 1) continue
        const lo = Math.max(left, f.start - 0.84)
        const hi = Math.min(rightEnd, f.end ?? f.start + 0.6)
        if (hi <= lo) continue
        const parent = curves[f.parent!],
          color = inks[f.kind]
        const gain = (1 - weights[f.id]) * weights[f.parent!]
        const trace = (t: number) =>
          parent(t) -
          0.011 * ease((t - f.start + 0.84) / 0.55) * ease(((f.end ?? f.start + 0.6) - t) / 0.55)
        strand(lo, hi, trace, color, 0.6 * gain)
        if (lo > left) glint(at(lo, parent(lo)), color, gain * 0.8)
      }
    for (const [i, f] of given.entries()) {
      const t = i - given.length + 1
      if (t < left) continue
      mark(
        {
          key: 'i' + i,
          type: 'sample',
          f,
          id: game.solved && !demo ? null : f,
          title: 'Inspect ' + name(f),
        },
        at(t, ys[0]),
        0.054,
        0.99,
      )
    }
    for (
      let i = Math.max(0, Math.floor(left) - 1);
      i < Math.min(game.events.length, Math.ceil(forward ? time + 0.035 : rightEnd));
      i++
    ) {
      const e = game.events[i],
        fr = turns[e.frame],
        opacity = weights[e.frame]
      if (!opacity || !e.node || (forward && e.t > view + 0.04)) continue
      const key = 'e' + e.t,
        f = e.node.f
      const used = identity(e.node),
        source = e.kind === 'open',
        merged = e.kind === 'close'
      const valid = fr.end === null && game.inventory.has(used) && !demo && !game.solved
      const a = at(e.t, ys[fr.id])
      const appearing = forward ? 0.55 + 0.45 * ease((time - e.t + 0.075) / 0.32) : 1
      if (e.kind === 'close') glint(a, inks[turns[e.child].kind], opacity)
      const color = source ? inks[fr.kind] : merged ? gold : pale
      mark(
        {
          key,
          type: 'event',
          e,
          f,
          id: valid ? used : null,
          fr,
          color,
          cap: source ? 'ASSUME' : merged ? 'RETURN' : '',
          title:
            (source ? 'Assumed input · ' : merged ? 'Return · ' : '') +
            name(f) +
            (valid ? ' · Drag to stage' : ''),
        },
        a,
        (f.length === 1 ? 0.035 : 0.051) * appearing,
        opacity,
      )
    }
    if (live && !playing && !game.solved) {
      const hue = inks[active.kind]
      const y = () => 0
      strand(view + 0.46, view + 3.27, y, hue, 0.85, 0, true)
      if (dragging?.kind === 'carry' && (dragging.over ?? -1) >= 0)
        spot(at(view + 1.91, 0), fx.aura, 0.105, hue, 0.52, 5)
      const a = at(view + 1.91, 0)
      for (const [slot, id] of stage.entries()) {
        const f = game.inventory.get(id)!.f
        mark(
          { key: 's' + slot, f, id, type: 'slot', slot, title: 'Remove ' + name(f) },
          at(view + (slot ? 2.69 : 1.18), 0),
          0.054,
        )
      }
      if (stage.length) {
        glint(a, hue, 1)
        button('run', anchor(a, 0, 0.144), 'RUN  実行', '#ff90ad', commands.run, 'head', 'Run')
      } else {
        if (game.canOpen('cd'))
          button('cd', anchor(a, 0, 0.071), 'Construct resonance', inks.cd, commands.cd)
        else if (active.kind !== 'show' && game.canOpen('id'))
          button('id', anchor(a, 0, 0.076), 'Annihilation', inks.id, commands.id)
        else if (active.kind === 'id')
          label('ann', anchor(a, 0, 0.065), 'ANNIHILATION', inks.id, 'small')
      }
    }
    if (
      dragging?.kind === 'carry' &&
      dragging.it?.f &&
      dragging.cx != null &&
      dragging.cy != null
    ) {
      const ray = new T.Vector3((dragging.cx / w) * 2 - 1, 1 - (dragging.cy / h) * 2, 0.5)
        .unproject(camera)
        .sub(camera.position)
        .normalize()
      const a = camera.position.clone().addScaledVector(ray, 1.05)
      particle('carry', dragging.it.f, a, 0.043, 0.94)
    }
    if (!playing && !transition) {
      const home = at(view - 0.67, -0.42)
      const note = commands.note
      if (note) label('note', anchor(home, 0, -0.085), note, gold, 'note')
      if (demo) {
        button('pause', anchor(home, -0.1, 0), commands.playLabel, pale, commands.pause)
        button('stop', anchor(home, 0.1, 0), 'Close', pale, commands.stop)
      } else {
        button(
          'level',
          home,
          '≡   ' + commands.title,
          pale,
          commands.menu,
          'name',
          'Experiment menu · ' + game.level.title,
        )
        if (live && game.solved)
          button('next', at(view + 1.7, -0.055), 'Next experiment', gold, commands.run)
      }
    }
    for (let i = nl; i < strands.length; i++)
      strands[i].line.visible = strands[i].beads.visible = false
    for (let i = nr; i < rings.length; i++) rings[i].visible = false
    for (let i = ns; i < spots.length; i++) spots[i].visible = false
    for (const [uid, m] of models) {
      if (!m.mark) {
        m.dispose()
        models.delete(uid)
      } else m.mark = false
    }
    for (const m of plates.values()) {
      if (!m.mark) m.drop()
      else m.mark = false
    }
    markers(data)
    return {
      dx,
      az,
      active,
      angle: (t: number) => t * step,
      center,
      impact: project(at(view + 1.91, 0)),
    }
  }
  return { draw, root }
}
