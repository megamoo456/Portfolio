import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { avatar as fallbackAvatar } from './swim.js'
import { reduced } from './motion.js'

const { sin, cos, PI, max, abs } = Math
const { clamp, lerp, damp } = T.MathUtils
const palette = [0xff5729, 0x19bda8, 0xffbb18, 0x4344a4]
const lasts = {
  jump: 0.74,
  wave: 1.8,
  phone: 3,
  pickup: 0.98,
  throw: 0.73,
  sit: Infinity,
  hit: 0.42,
  dance: 3.8,
  kick: 0.59,
  idle: 0,
}

// One stride, sampled once per clip. Every track addresses a Blender joint.
// A shared stride phase keeps left/right foot contacts in sync across gaits.
function pose(gait, u) {
  const t = u * PI * 2,
    stride = sin(t)
  const swim = gait === 'swim'
  const effort = { idle: 0, walk: 0.42, jog: 0.76, sprint: 1, swim: 1 }[gait]
  const bounce = abs(stride)
  const joints = {
    Hips: swim
      ? [1.37, 0, 0.22 * stride]
      : [0, -0.14 * stride * effort, 0.04 * stride * effort],
    Spine: swim
      ? [0.04, 0, 0.08 * stride]
      : [0.18 * effort, 0.27 * stride * effort, 0],
    Head: swim
      ? [-0.42, 0.6 * cos(t), 0]
      : [-0.13 * effort, -0.09 * stride * effort, 0],
  }
  for (const side of ['L', 'R']) {
    const s = side === 'L' ? 1 : -1
    const swing = stride * s
    const recover = max(0, cos(t) * s)
    const ankle = effort * (0.7 * swing - 0.13)
    const bend = effort * (0.13 + 1.18 * recover)
    joints['Thigh' + side] = [
      swim ? -0.32 * swing : ankle - 0.53 * bend,
      0,
      s * 0.025,
    ]
    joints['Shin' + side] = [swim ? 0.22 + 0.2 * s * cos(t) : bend, 0, 0]
    joints['Foot' + side] = [swim ? 0.76 : -0.5 * ankle + 0.3 * bend, 0, 0]
    joints['Arm' + side] = swim
      ? [t + (s === 1 ? PI : 0), 0, 0.44 * s]
      : [effort * (0.42 - 0.88 * swing), 0, s * (0.15 + 0.06 * effort)]
    joints['Fore' + side] = [
      swim ? -0.42 + 0.28 * swing : -0.14 - 1.02 * effort,
      0,
      0,
    ]
  }
  return {
    joints,
    height: swim
      ? 0.027 + 0.055 * sin(t * 2)
      : 0.68 + 0.008 * sin(t) + effort * (0.097 * bounce - 0.025),
  }
}

function locomotion(model) {
  const mixer = new T.AnimationMixer(model)
  const clips = ['idle', 'walk', 'jog', 'sprint', 'swim'].map((name) => {
    const frames = Array.from({ length: 25 }, (_, i) => i / 24)
    const poses = frames.map((u) => pose(name, u))
    const tracks = Object.keys(poses[0].joints).map(
      (joint) =>
        new T.QuaternionKeyframeTrack(
          joint + '.quaternion',
          frames,
          poses.flatMap((p) =>
            new T.Quaternion()
              .setFromEuler(new T.Euler(...p.joints[joint], 'ZXY'))
              .toArray(),
          ),
        ),
    )
    tracks.push(
      new T.VectorKeyframeTrack(
        'Hips.position',
        frames,
        poses.flatMap((p) => [0, p.height, 0]),
      ),
    )
    return mixer.clipAction(new T.AnimationClip(name, 1, tracks))
  })
  let phase = 0,
    breath = 0,
    pace = 0
  return (dt, speed, swim) => {
    pace = dt ? damp(pace, speed, 12, dt) : speed
    breath = (breath + 0.39 * dt) % 1
    phase = (phase + dt * (swim ? 0.32 + pace * 0.235 : pace * 0.43)) % 1
    const gait = swim
      ? 4
      : reduced
        ? 0
        : pace < 2
          ? pace / 2
          : pace < 4
            ? pace / 2
            : clamp(2 + (pace - 4) / 2, 2, 3)
    clips.forEach((clip, i) => {
      const weight = max(0, 1 - abs(gait - i))
      if (!weight) {
        if (clip.isScheduled()) clip.stop()
        return
      }
      if (!clip.isScheduled()) clip.play()
      clip.setEffectiveWeight(weight)
      clip.time = reduced ? 0.16 : i ? phase : breath
    })
    mixer.update(0)
  }
}

// Gesture layers are local bone offsets on top of the evaluated gait.
function gesture(b, name, t, duration, phone) {
  const weight = clamp(Math.min(t, duration - t) / 0.23, 0, 1)
  const arc = sin((PI * t) / duration)
  const cycle = t * PI * 4
  phone.visible = name === 'phone' && weight > 0.2
  function turn(bone, x, y = 0, z = 0, w = weight) {
    bone.rotateX(x * w)
    bone.rotateY(y * w)
    bone.rotateZ(z * w)
  }
  if (name === 'wave') {
    turn(b.ArmR, -0.45, 0, -1.79)
    turn(b.ForeR, -0.12, 0, -1.08 + 0.5 * sin(cycle))
    turn(b.Head, 0, 0.24, 0.12)
  } else if (name === 'phone') {
    turn(b.ArmL, -0.64, 0, -0.46)
    turn(b.ForeL, -1.66)
    turn(b.Head, 0.32, 0.15)
    turn(b.ArmR, -1, 0, 0.61)
    turn(b.ForeR, -0.83)
  } else if (name === 'sit' || name === 'pickup') {
    const sit = name === 'sit'
    const bend = sit ? weight : arc
    b.Hips.position.y -= (sit ? 0.28 : 0.32) * bend
    turn(b.Spine, sit ? 0.1 : 0.74, 0, 0, bend)
    for (const s of ['L', 'R']) {
      turn(b['Thigh' + s], -1.53, 0, 0, bend)
      turn(b['Shin' + s], sit ? 1.53 : 2.25, 0, 0, bend)
      turn(b['Foot' + s], sit ? 0 : -0.72, 0, 0, bend)
      turn(b['Arm' + s], sit ? -0.69 : -0.86, 0, 0, bend)
      turn(b['Fore' + s], sit ? -0.68 : 0.2, 0, 0, bend)
    }
  } else if (name === 'jump') {
    const flight = (4 * t * (duration - t)) / (duration * duration)
    b.Hips.position.y += flight * 0.94
    turn(b.ThighR, -1.12)
    turn(b.ShinR, 1.27)
    turn(b.ShinL, 0.88)
    turn(b.ArmL, -2.2)
    turn(b.ArmR, 0.7)
  } else if (name === 'throw') {
    const release = clamp((t - 0.23) * 5, 0, 1)
    turn(b.ArmR, lerp(0.81, -1.71, release), 0, -0.82)
    turn(b.ForeR, -1.58 * (1 - release))
    turn(b.Spine, 0.36 * release, lerp(-0.49, 0.56, release))
  } else if (name === 'kick') {
    const snap = clamp((t - 0.18) * 6, 0, 1)
    turn(b.ThighR, lerp(0.64, -1.41, snap))
    turn(b.ShinR, 0.89 * (1 - snap))
    turn(b.Spine, -0.21, 0, 0.27)
    turn(b.ArmL, -0.74, 0, 0.79)
  } else if (name === 'hit') {
    turn(b.Spine, -0.52, 0, 0.18, arc)
    turn(b.ArmL, -0.91, 0, 0.72, arc)
    turn(b.ArmR, -0.91, 0, -0.72, arc)
  } else if (name === 'dance') {
    turn(b.Hips, 0, 0.47 * sin(cycle), 0.18 * cos(cycle))
    turn(b.Head, 0, -0.32 * sin(cycle))
    turn(b.ArmL, -0.53, 0, 1.76 + 0.62 * sin(cycle))
    turn(b.ArmR, -0.53, 0, -1.76 + 0.62 * sin(cycle))
    b.Hips.position.y += 0.14 * abs(sin(cycle)) * weight
  } else if (name === 'sip') {
    turn(b.ArmL, -1.21, 0, -0.59)
    turn(b.ForeL, -1.64)
    turn(b.Head, 0.16)
  } else if (name === 'ride') {
    turn(b.Spine, 0.08)
    turn(b.ArmL, -1.52, 0, -0.1)
    turn(b.ArmR, -1.52, 0, 0.1)
  }
}

// Fixed pools, no per-step object allocation. Keep them outside ray picking.
function trail(scene) {
  const stamp = new T.Object3D()
  function batch(geometry, color, n) {
    const group = new T.InstancedMesh(
      geometry,
      new T.MeshBasicMaterial({ color }),
      n,
    )
    group.count = 0
    group.frustumCulled = false
    group.raycast = () => {}
    scene.add(group)
    return group
  }
  const sand = batch(new T.CircleGeometry(1, 8).rotateX(-PI / 2), 0xd4a671, 16)
  const foam = batch(new T.OctahedronGeometry(1), 0xd7ffff, 24)
  const prints = Array.from({ length: 16 }, () => ({ age: 10 }))
  const drops = Array.from({ length: 24 }, () => ({ age: 10 }))
  let index = 0,
    step = 0,
    spray = 0,
    next = 0,
    wet = false
  function paint(group) {
    stamp.updateMatrix()
    group.setMatrixAt(group.count++, stamp.matrix)
  }
  return (dt, root, speed, swim, blocked) => {
    const { x, z } = root.position,
      yaw = root.rotation.y
    sand.count = foam.count = 0
    if (reduced) return
    if (swim) {
      spray -= dt
      if (!wet || (speed > 0.4 && spray <= 0)) {
        const n = wet ? 4 : 18
        for (let i = 0; i < n; i++) {
          const d = drops[next++ % drops.length]
          const a = (2 * PI * i) / n,
            radius = 0.4 + Math.random() * 0.72
          d.age = 0
          d.x = x + radius * cos(a) * 0.38
          d.z = z + radius * sin(a) * 0.38
          d.vx = radius * cos(a) - sin(yaw) * 0.72
          d.vz = radius * sin(a) - cos(yaw) * 0.72
          d.up = 1.11 + Math.random() * 1.77
        }
        spray = 0.135
      }
    } else if (
      !blocked &&
      x > 7.98 &&
      speed > 0.3 &&
      (step += speed * dt) > 0.97
    ) {
      step = 0
      const p = prints[index++ % prints.length]
      const side = index % 2 ? -0.15 : 0.15
      p.age = 0
      p.x = x + side * cos(yaw)
      p.z = z - side * sin(yaw)
      p.yaw = yaw
    }
    wet = swim
    for (const p of prints) {
      if (p.age >= 5) continue
      p.age += dt
      const k = clamp(5 - p.age, 0, 1)
      stamp.position.set(p.x, 0.009, p.z)
      stamp.rotation.y = p.yaw
      stamp.scale.set(0.102 * k, 1, 0.17 * k)
      paint(sand)
    }
    for (const d of drops) {
      if (d.age >= 0.58) continue
      d.age += dt
      const t = d.age
      stamp.position.set(d.x + t * d.vx, t * (d.up - 5 * t), d.z + t * d.vz)
      stamp.scale.setScalar(0.072 * (1 - t / 0.68))
      paint(foam)
    }
    if (sand.count) sand.instanceMatrix.needsUpdate = true
    if (foam.count) foam.instanceMatrix.needsUpdate = true
  }
}

export function avatar(scene) {
  const root = new T.Group()
  scene.add(root)
  const fallback = fallbackAvatar(root)
  const paint = trail(scene)
  let kind = 'idle',
    age = 0,
    duration = 0,
    outfitId = 0,
    dress,
    animateRig
  function outfit(id) {
    if (!Number.isInteger(id) || !palette[id]) return
    outfitId = id
    dress?.()
  }
  function act(name) {
    if (!Object.hasOwn(lasts, name)) return
    if (name === kind && age < duration && name !== 'idle') return
    kind = name
    age = 0
    duration = lasts[name]
  }
  const ready = new GLTFLoader()
    .setMeshoptDecoder(MeshoptDecoder)
    .loadAsync('/avatar6.glb')
    .then(({ scene: model }) => {
      const mesh = model.getObjectByName('Traveler')
      const bones = Object.fromEntries(
        mesh.skeleton.bones.map((b) => [b.name, b]),
      )
      mesh.castShadow = true
      mesh.frustumCulled = false
      mesh.material.side = T.FrontSide
      const attr = mesh.geometry.attributes.color
      const dye = []
      for (let i = 0; i < attr.count; i++) {
        if (attr.getX(i) > 0.95 && attr.getY(i) < 0.16 && attr.getZ(i) < 0.08)
          dye.push(i)
      }
      dress = () => {
        const c = new T.Color(palette[outfitId])
        for (const i of dye) attr.setXYZ(i, c.r, c.g, c.b)
        attr.needsUpdate = true
      }
      dress()
      const phone = new T.Mesh(
        new T.BoxGeometry(0.164, 0.26, 0.032),
        new T.MeshStandardMaterial({ color: 0x162f45 }),
      )
      phone.visible = false
      phone.position.set(-0.044, -0.405, -0.056)
      phone.rotation.x = 2.24
      bones.ForeL.add(phone)
      const gait = locomotion(model)
      // The mixer skips unchanged tracks. Restore the unmodified base pose
      // before each update so a held gesture cannot accumulate rotation.
      const base = mesh.skeleton.bones.map((bone) => ({
        bone,
        rotation: bone.quaternion.clone(),
      }))
      const hips = bones.Hips.position.clone()
      animateRig = (dt, speed, swim) => {
        for (const { bone, rotation } of base) bone.quaternion.copy(rotation)
        bones.Hips.position.copy(hips)
        gait(dt, speed, swim)
        for (const { bone, rotation } of base) rotation.copy(bone.quaternion)
        hips.copy(bones.Hips.position)
        gesture(
          bones,
          swim && kind !== 'hit' ? 'idle' : kind,
          age,
          duration || 1,
          phone,
        )
      }
      root.add(model)
      fallback.root.removeFromParent()
      fallback.root.traverse((o) => {
        o.geometry?.dispose()
        o.material?.dispose()
      })
      return true
    })
    .catch(() => false)
  return {
    root,
    ready,
    act,
    outfit,
    ride() {
      kind = 'ride'
      age = 0.4
      duration = 0.55
      if (!animateRig) fallback.ride()
    },
    sip(t) {
      kind = 'sip'
      age = t
      duration = 1.65
      if (!animateRig) fallback.sip(t)
    },
    animate(dt, speed, swim) {
      age += dt
      if (
        age >= duration ||
        (speed > 0.35 && kind === 'sit') ||
        (!dt && !speed)
      )
        act('idle')
      if (animateRig) animateRig(dt, speed, swim)
      else fallback.animate(dt, speed, swim)
      paint(dt, root, speed, swim, kind === 'jump')
    },
  }
}
