import * as T from 'three'

// Interpolate in linear light so the light over the sand and the sea changes together.
export function daylight({ scene, el, sky, sun, town }) {
  const keyframes = [
    [0xfff1da, 0xfff9ee, 0xffdfc9, 0x70d6dd, 2, 1.85, 60],
    [0xffa44e, 0xffd6ae, 0xf59b76, 0xf69872, 2.25, 1.45, 28],
    [0xff7757, 0xb99bd7, 0xda7780, 0x855783, 1.37, 1.05, 15],
    [0x8ba6ff, 0x909cff, 0x835b94, 0x101833, 0.78, 0.72, 56],
    [0x8ba6ff, 0x909cff, 0x835b94, 0x101833, 0.78, 0.72, 56],
    [0xffbc90, 0xffdcfa, 0xffb7b2, 0xf6b6a0, 1.6, 1.45, 31],
  ].map((k) => k.map((v, i) => (i < 4 ? new T.Color(v) : v)))
  const button = el.querySelector('#sunset')
  let active = false,
    time = 0,
    dark
  function tick(dt) {
    if (!active) return
    time = (time + dt / 26) % keyframes.length
    const i = Math.floor(time),
      u = T.MathUtils.smoothstep(time - i, 0, 1)
    const a = keyframes[i],
      b = keyframes[(i + 1) % keyframes.length]
    sun.color.lerpColors(a[0], b[0], u)
    sky.color.lerpColors(a[1], b[1], u)
    sky.groundColor.lerpColors(a[2], b[2], u)
    scene.background.lerpColors(a[3], b[3], u)
    sun.intensity = T.MathUtils.lerp(a[4], b[4], u)
    sky.intensity = T.MathUtils.lerp(a[5], b[5], u)
    sun.position.y = T.MathUtils.lerp(a[6], b[6], u)
    const night = time >= 2.1 && time < 4.7
    if (dark !== night) {
      dark = night
      town.setNight(night)
      el.classList.toggle('afterDark', night)
    }
  }
  return {
    get active() {
      return active
    },
    tick,
    begin() {
      button.setAttribute('aria-pressed', 'true')
      active = true
      time = 1
      dark = null
      tick(0)
    },
    stop() {
      button.setAttribute('aria-pressed', 'false')
      active = false
      sun.position.y = 60
    },
  }
}

export function projection(scene, el, resetInput, player) {
  const panel = new T.Mesh(
    new T.PlaneGeometry(3.68, 2.07),
    new T.MeshBasicMaterial({ color: 0x183652 }),
  )
  panel.position.set(9.7, 2.06, -26.04)
  scene.add(panel)
  // The cinema has its own low spectator view. Keep the background out of
  // the overhead town camera and light the horizon independently of the film.
  const camera = new T.PerspectiveCamera(42, 1, 0.1, 90)
  camera.position.set(9.7, 2.2, -21.4)
  const horizon = new T.Mesh(
    new T.PlaneGeometry(1, 1),
    new T.ShaderMaterial({
      depthWrite: false,
      vertexShader:
        'varying vec2 vUv; void main(){vUv=uv;gl_Position=vec4(position.xy*2.,.99999,1.);}',
      fragmentShader: `varying vec2 vUv;
    void main(){
       float y=smoothstep(.4,.99,vUv.y);
       vec3 tint=mix(vec3(1.,.52,.21),vec3(.046,.054,.20),y);
       float stars=step(.994,fract(sin(dot(floor(vUv*110.),vec2(41.3,52.1)))*4915.1));
       float dotShape=1.-smoothstep(.05,.28,length(fract(vUv*110.)-.5));
       gl_FragColor=vec4(tint+stars*dotShape*y*.75,1.);
       #include <colorspace_fragment>
    }`,
    }),
  )
  horizon.frustumCulled = false
  horizon.renderOrder = -10
  horizon.visible = false
  scene.add(horizon)
  camera.lookAt(panel.position)
  const controls = document.createElement('div')
  controls.id = 'screenControls'
  controls.innerHTML =
    '<button id="replayFilm">Pause</button><button id="leaveFilm">Leave cinema</button>'
  el.append(controls)
  const toggle = controls.firstElementChild
  let movie, texture, lastFrame, lastWidth, lastHeight
  function stop() {
    if (!movie) return
    horizon.visible = false
    movie.onpause = movie.onended = movie.onplaying = null
    movie.pause()
    movie.removeAttribute('src')
    movie.load()
    movie = null
    panel.material.map = null
    panel.material.color.set(0x183652)
    panel.material.needsUpdate = true
    texture.dispose()
    player.root.visible = true
    el.classList.remove('showing-film', 'cinematic')
    resetInput()
  }
  toggle.onclick = () => {
    if (movie.paused) movie.play().catch(() => (toggle.textContent = 'Replay'))
    else movie.pause()
  }
  controls.lastElementChild.onclick = stop
  document.addEventListener('beach-screen', ({ detail }) => {
    const dialog = document.querySelector('dialog[data-section="cinema"][open]')
    if (!dialog || !el.classList.contains('visible')) return
    const video = dialog.querySelector('video')
    if (!video) return
    const source = detail.src
    const position = video.ended ? 0 : video.currentTime
    video.pause()
    dialog.close()
    resetInput()
    horizon.visible = true
    lastFrame = -1
    movie = document.createElement('video')
    movie.muted = true
    movie.playsInline = true
    movie.src = source
    if (position > 0) movie.currentTime = position
    movie.onpause = () => (toggle.textContent = 'Play')
    movie.onended = () => (toggle.textContent = 'Replay')
    movie.onplaying = () => (toggle.textContent = 'Pause')
    movie.play().catch(() => (toggle.textContent = 'Play'))
    texture = new T.VideoTexture(movie)
    texture.colorSpace = T.SRGBColorSpace
    panel.material.color.set(0xffffff)
    panel.material.map = texture
    panel.material.needsUpdate = true
    player.root.visible = false
    el.classList.add('showing-film', 'cinematic')
    toggle.focus()
  })
  return {
    stop,
    get active() {
      return !!movie
    },
    draw(renderer) {
      const aspect = el.clientWidth / el.clientHeight
      const { width, height } = renderer.domElement
      const frame = Math.floor(movie.currentTime * 30)
      if (
        frame === lastFrame &&
        camera.aspect === aspect &&
        width === lastWidth &&
        height === lastHeight &&
        movie.readyState >= 2
      )
        return
      lastWidth = width
      lastHeight = height
      lastFrame = movie.readyState >= 2 ? frame : -1
      camera.aspect = aspect
      camera.fov = T.MathUtils.radToDeg(
        2 * Math.atan(Math.max(1.95, 2.16 / aspect) / 4.64),
      )
      camera.updateProjectionMatrix()
      renderer.render(scene, camera)
    },
  }
}
