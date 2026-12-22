import { T } from './primitives.js'

// The town and the two speakers have separate passes. There is no blur on
// faces, outlines, gestures, or the UI. Skip this work on low graphics.
export function focusPass(renderer) {
  const target = new T.WebGLRenderTarget(1, 1)
  const quad = new T.Scene()
  const screen = new T.OrthographicCamera(-1, 1, 1, -1, 0, 2)
  const uniforms = {
    village: { value: target.texture },
    spread: { value: new T.Vector2() },
    strength: { value: 0 }
  }
  const material = new T.ShaderMaterial({
    uniforms,
    depthTest: false,
    depthWrite: false,
    vertexShader: `
      varying vec2 st;
      void main(){
        st=uv;
        gl_Position=vec4(position.xy,0.0,1.0);
      }`,
    fragmentShader: `
      uniform sampler2D village;
      uniform vec2 spread;
      uniform float strength;
      varying vec2 st;
      void main(){
        vec2 dx=vec2(spread.x,0.0);
        vec2 dy=vec2(0.0,spread.y);
        vec4 sampleColor=texture2D(village,st)*4.0;
        sampleColor+=2.0*(texture2D(village,st+dx)+texture2D(village,st-dx)
          +texture2D(village,st+dy)+texture2D(village,st-dy));
        sampleColor+=(texture2D(village,st+dx+dy)+texture2D(village,st+dx-dy)
          +texture2D(village,st-dx+dy)+texture2D(village,st-dx-dy));
        sampleColor*=.0625;
        float grey=dot(sampleColor.rgb,vec3(.22,.71,.07));
        sampleColor.rgb=mix(sampleColor.rgb,vec3(grey),strength*.12)*(1.0-.134*strength);
        sampleColor.rgb/=max(.001,sampleColor.a);
        gl_FragColor=sampleColor;
        #include <colorspace_fragment>
        gl_FragColor.rgb*=sampleColor.a;
      }`
  })
  const plane = new T.Mesh(new T.PlaneGeometry(2, 2), material)
  plane.frustumCulled = false
  quad.add(plane)
  let last = null,
    stamp = 0,
    size = 0
  const pos = new T.Vector3()
  function draw(scene, cam, lens, width, height, time) {
    const { subjects, progress } = lens
    const scale = Math.min(0.62, 820 / Math.max(width, height))
    const x = Math.max(1, Math.floor(width * scale)),
      y = Math.max(1, Math.floor(height * scale))
    const auto = renderer.autoClear,
      layers = cam.layers.mask
    const enable = obj => obj.layers.enable(2)
    const disable = obj => obj.layers.disable(2)
    const actors = fn => {
      for (const obj of subjects) obj.traverse(fn)
      for (const obj of scene.children) if (obj.isLight) fn(obj)
    }
    try {
      // Reuse the view between gestures while the camera is at rest.
      if (
        last !== lens.id ||
        pos.distanceToSquared(cam.position) > 0.00001 ||
        Math.abs(size - cam.top) > 0.001 ||
        time - stamp > 0.09 ||
        target.width !== x ||
        target.height !== y ||
        progress < 1
      ) {
        target.setSize(x, y)
        for (const obj of subjects) obj.visible = false
        renderer.setRenderTarget(target)
        renderer.render(scene, cam)
        renderer.setRenderTarget(null)
        for (const obj of subjects) obj.visible = true
        last = lens.id
        size = cam.top
        pos.copy(cam.position)
        stamp = time
      }
      const k = progress * progress * (3 - 2 * progress)
      const px = k * Math.min(3.3, Math.max(1.65, width * 0.0055))
      uniforms.spread.value.set(px / width, px / height)
      uniforms.strength.value = k
      renderer.render(quad, screen)
      renderer.autoClear = false
      cam.layers.set(2)
      actors(enable)
      renderer.render(scene, cam)
    } finally {
      renderer.setRenderTarget(null)
      renderer.autoClear = auto
      cam.layers.mask = layers
      for (const obj of subjects) obj.visible = true
      actors(disable)
    }
  }
  return {
    draw,
    dispose() {
      last = null
      target.dispose()
      material.dispose()
      plane.geometry.dispose()
    }
  }
}
