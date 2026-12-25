import { BufferGeometry, Camera, CanvasTexture, Float32BufferAttribute, LinearFilter,
  Mesh, Scene, ShaderMaterial, WebGLRenderer } from 'three'
import cue from './intro.json'

// Rasterize the same Anton text as the SVG once, then move nine quads as one mesh.
export function createTitleRenderer(svg: SVGSVGElement, title: string, bottom: number) {
  const atlas = document.createElement('canvas')
  const ratio = Math.min(2, window.devicePixelRatio || 1)
  atlas.width = Math.round(1672 * ratio)
  atlas.height = Math.round(600 * ratio)
  const ctx = atlas.getContext('2d')
  if (!ctx) return
  ctx.font = '573px Anton'
  const scale = 1388 / ctx.measureText(title).width
  ctx.scale(ratio, ratio)
  ctx.translate(155, 0)
  ctx.scale(scale, 1)
  ctx.fillText(title, 0, 588)

  const canvas = document.createElement('canvas')
  const gl = canvas.getContext('webgl2', { alpha: true, failIfMajorPerformanceCaveat: true })
  if (!gl) return
  const renderer = new WebGLRenderer({ canvas, context: gl, alpha: true })
  const width = svg.getBoundingClientRect().width
  renderer.setSize(Math.round(width * ratio), Math.ceil(width * bottom / 1672 * ratio), false)
  canvas.className = 'absolute inset-0 w-full pointer-events-none'
  canvas.setAttribute('aria-hidden', 'true')
  const texture = new CanvasTexture(atlas)
  texture.generateMipmaps = false
  texture.minFilter = LinearFilter
  const vertices: number[] = []
  const indices: number[] = []
  let left = 155
  for (let i = 0; i < title.length; i++) {
    const right = 155 + ctx.measureText(title.slice(0, i + 1)).width * scale
    vertices.push(left, 0, i, left, 600, i, right, 600, i, right, 0, i)
    const n = i * 4
    indices.push(n, n+1, n+2, n, n+2, n+3)
    left = right
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(vertices, 3))
  geometry.setIndex(indices)
  const time = { value: 0 }
  const material = new ShaderMaterial({
    uniforms: {
      atlas: { value: texture }, time, bottom: { value: bottom },
      letter: { value: cue.letter }, sweep: { value: cue.sweep },
      sweepLength: { value: cue.sweepDuration },
    },
    vertexShader: `
      uniform float time, bottom, letter;
      varying vec2 sampleAt, point;
      void main() {
        float remaining = clamp(1.0 - (time / letter - position.z), 0.0, 1.0);
        sampleAt = vec2(position.x / 1672.0, 1.0 - position.y / 600.0);
        point = position.xy + vec2(0.0, remaining * remaining * (bottom - 23.0));
        gl_Position = vec4(point.x / 836.0 - 1.0, 1.0 - 2.0 * point.y / bottom, 0.0, 1.0);
      }`,
    fragmentShader: `
      uniform sampler2D atlas;
      uniform float time, sweep, sweepLength;
      varying vec2 sampleAt, point;
      void main() {
        float a = texture2D(atlas, sampleAt).a;
        float t = clamp((point.y - 93.0) / 497.0, 0.0, 1.0);
        vec3 gold = mix(vec3(255,225,171), vec3(231,181,121), min(t/.24,1.0));
        gold = mix(gold, vec3(132,94,61), clamp((t-.24)/.38,0.0,1.0));
        gold = mix(gold, vec3(48,36,27), max((t-.62)/.38,0.0));
        float center = -185.0 + 2250.0 * clamp((time-sweep)/sweepLength,0.0,1.0);
        float shine = max(0.0, 1.0 - abs(point.x + point.y*.134 - center)/165.0);
        gl_FragColor = vec4(mix(gold,vec3(255,246,220),shine*.86)/255.0*a, a);
      }`,
  })
  const scene = new Scene()
  const camera = new Camera()
  const mesh = new Mesh(geometry, material)
  mesh.frustumCulled = false
  scene.add(mesh)
  function draw(seconds: number) {
    time.value = seconds
    renderer.render(scene, camera)
  }
  function dispose() {
    canvas.remove()
    svg.style.visibility = ''
    texture.dispose()
    material.dispose()
    geometry.dispose()
    renderer.dispose()
  }
  let failed = false
  renderer.debug.onShaderError = () => { failed = true }
  draw(0)
  if (failed) {
    dispose()
    return
  }
  svg.after(canvas)
  svg.style.visibility = 'hidden'
  return { draw, dispose, lost: () => gl.isContextLost() }
}
