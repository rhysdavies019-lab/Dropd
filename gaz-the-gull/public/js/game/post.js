// Post-processing: cartoon outlines + soft bloom + a warm sunset colour grade with a vignette.
// Each part can be switched off in config.graphics (bloom, grade, msaa) for slower PCs.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { Pass } from 'three/addons/postprocessing/Pass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

// renders the scene (with OutlineEffect's ink lines) into the composer's buffer
class SceneOutlinePass extends Pass {
  constructor(scene, outline) {
    super();
    this.scene = scene; this.outline = outline; this.camera = null; this.outlines = true;
    this.needsSwap = false;
  }
  render(renderer, writeBuffer, readBuffer) {
    renderer.setRenderTarget(this.renderToScreen ? null : readBuffer);
    renderer.clear();
    this.outline.enabled = this.outlines;
    this.outline.render(this.scene, this.camera);
  }
}

const GradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    saturation: { value: 1.05 },
    contrast: { value: 1.06 },
    warmth: { value: 0.025 },
    vignette: { value: 0.32 },
    flash: { value: 0 },
  },
  vertexShader: /* glsl */`
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse; uniform float saturation, contrast, warmth, vignette, flash;
    varying vec2 vUv;
    void main() {
      vec4 c = texture2D(tDiffuse, vUv);
      float l = dot(c.rgb, vec3(0.2126, 0.7152, 0.0722));
      c.rgb = mix(vec3(l), c.rgb, saturation);
      c.rgb = (c.rgb - 0.18) * contrast + 0.18;
      c.rgb += vec3(warmth, warmth * 0.35, -warmth * 0.6) * (1.0 - l);   // warm the shadows and mids
      vec2 d = vUv - 0.5; d.x *= 0.75;
      c.rgb *= 1.0 - vignette * smoothstep(0.25, 0.75, length(d));
      c.rgb = mix(c.rgb, vec3(1.0), flash);
      gl_FragColor = vec4(max(c.rgb, 0.0), c.a);
    }`,
};

export class Post {
  constructor(renderer, scene, outline, cfg) {
    this.renderer = renderer;
    const G = cfg.graphics;
    const size = renderer.getDrawingBufferSize(new THREE.Vector2());
    const rt = new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType, samples: G.msaa ?? 4 });
    this.composer = new EffectComposer(renderer, rt);
    this.scenePass = new SceneOutlinePass(scene, outline);
    this.composer.addPass(this.scenePass);
    this.bloom = new UnrealBloomPass(new THREE.Vector2(size.x / 2, size.y / 2), G.bloomStrength ?? 0.45, 0.55, G.bloomThreshold ?? 0.86);
    this.composer.addPass(this.bloom);
    this.grade = new ShaderPass(GradeShader);
    this.composer.addPass(this.grade);
    this.composer.addPass(new OutputPass());
    this.apply(cfg);
  }
  apply(cfg) {
    const G = cfg.graphics;
    this.scenePass.outlines = G.outlines !== false;
    this.bloom.enabled = G.bloom !== false;
    this.grade.enabled = G.grade !== false;
  }
  render(camera) {
    this.scenePass.camera = camera;
    this.composer.render();
  }
}
