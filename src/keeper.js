import { avatar } from './swim.js'
import { stamp } from './activities.js'

export function penalty(scene, ball, el, play, player) {
  const keeper = avatar(scene)
  keeper.root.visible = false
  const hud = document.createElement('div')
  hud.id = 'penalty'
  hud.innerHTML =
    '<b></b><span></span><div><button data-kick="-1">↖ Left</button><button data-kick="0">↑ Centre</button><button data-kick="1">Right ↗</button></div><button id="leavePitch">Leave pitch</button>'
  el.append(hud)
  const title = hud.querySelector('b'),
    status = hud.querySelector('span')
  let shots = 0,
    goals = 0,
    shoot = null,
    now = 0
  function ready() {
    shoot = null
    ball.position.set(3.4, 0.36, -8)
    title.textContent = 'Keeper challenge · ' + goals + ' goals'
    status.textContent = 'Shot ' + (shots + 1) + ' / 5 · Pick a corner'
  }
  function kick(dir) {
    if (!keeper.root.visible || shoot) return
    if (shots === 5) {
      shots = goals = 0
      ready()
      return
    }
    shoot = { dir, start: now, stopped: false }
    player.act('kick')
    play(230)
  }
  hud
    .querySelectorAll('[data-kick]')
    .forEach((b) => (b.onclick = () => kick(+b.dataset.kick)))
  return {
    begin() {
      keeper.root.visible = true
      el.classList.add('playing')
      shots = goals = 0
      ready()
    },
    end() {
      el.classList.remove('playing')
      keeper.root.visible = false
      ball.position.set(3.4, 0.36, -8)
    },
    key(k) {
      if (['arrowleft', 'q', 'a'].includes(k)) kick(-1)
      if (['arrowright', 'd'].includes(k)) kick(1)
      if (['arrowup', 'z', 'w', ' '].includes(k)) kick(0)
    },
    tick(t, dt) {
      now = t
      const x = 3.4 + 0.82 * Math.sin(t * 3)
      keeper.root.position.set(x, 0, -11.82)
      keeper.animate(dt, 1.1, false)
      if (!shoot) return
      const f = Math.min(1, (t - shoot.start) / 0.53)
      if (!shoot.judged) {
        ball.position.set(
          3.4 + 0.82 * f * shoot.dir,
          0.36 + Math.sin(f * Math.PI) * 0.47,
          -8 - 4.33 * f,
        )
        ball.rotation.x -= dt * 12
        if (f > 0.81 && Math.abs(ball.position.x - x) < 0.53)
          shoot.stopped = true
        if (f === 1) {
          shots++
          shoot.judged = true
          if (!shoot.stopped) {
            goals++
            play(880)
          } else play(140)
          if (goals >= 3) stamp('goal')
          title.textContent =
            (shoot.stopped ? 'Saved!' : 'Goal!') + ' · ' + goals + ' / ' + shots
          status.textContent =
            shots === 5 ? 'Final score · Press a shot to replay' : ''
        }
      } else {
        if (shoot.stopped)
          ball.position.z = Math.min(-8, ball.position.z + dt * 6)
        if (t - shoot.start > 1.42) {
          if (shots < 5) ready()
          else shoot = null
        }
      }
    },
  }
}
