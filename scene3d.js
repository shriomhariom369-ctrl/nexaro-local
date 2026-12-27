(() => {
  const noop = () => {};
  window.NXScene = { base: noop, once: noop };
  const T = window.THREE, canvas = document.getElementById("scene");
  if (!T || !canvas) return;
  let renderer;
  try { renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" }); }
  catch { return; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputEncoding = T.sRGBEncoding;
  renderer.toneMapping = T.ACESFilmicToneMapping;

  const scene = new T.Scene(), camera = new T.PerspectiveCamera(35, 1, .1, 100), stage = new T.Group();
  camera.position.set(0, 1.4, 6); camera.lookAt(0, 1.2, 0); scene.add(stage);
  const light = (color, power, x, y, z) => { const l = new T.DirectionalLight(color, power); l.position.set(x, y, z); scene.add(l); };
  light(0xfff7ed, 2.2, 3, 4, 4); light(0xe0f2fe, .8, -4, 2, 2); light(0x10b981, 2.5, -2, 3, -4);
  scene.add(new T.HemisphereLight(0xffffff, 0x0b1120, .6));

  const dots = [];
  for (let r = .4; r < 4; r += .25) for (let i = 0; i < 110; i++) {
    const a = i / 110 * Math.PI * 2;
    dots.push(Math.cos(a) * r, Math.sin(r * 4) * .05, Math.sin(a) * r);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(dots, 3));
  const floor = new T.Points(geo, new T.PointsMaterial({ color: 0x10b981, size: .025, transparent: true, opacity: .7 }));
  stage.add(floor);

  const placeholder = new T.Mesh(new T.IcosahedronGeometry(.45, 1), new T.MeshBasicMaterial({ color: 0x10b981, wireframe: true }));
  placeholder.position.y = 1; stage.add(placeholder);

  const actions = {};
  let mixer, current, baseName = "Alert", busy = false;
  function fadeTo(name, once) {
    const next = actions[name];
    if (!next || (next === current && !once)) return false;
    next.reset().setLoop(once ? T.LoopOnce : T.LoopRepeat, once ? 1 : Infinity);
    next.clampWhenFinished = once;
    next.play();
    if (current && current !== next) next.crossFadeFrom(current, .4, false);
    current = next;
    return true;
  }
  window.NXScene = {
    base(name) { baseName = name; if (!busy) fadeTo(name); },
    once(name) { if (!busy) busy = fadeTo(name, true); }
  };

  new T.GLTFLoader().load(window.NEXARO.modelPath, gltf => {
    const model = gltf.scene;
    model.updateMatrixWorld(true);
    // Size from the bones: quantized skinned meshes can report wrong bounds
    let lo = Infinity, hi = -Infinity; const p = new T.Vector3();
    model.traverse(o => {
      if (o.isSkinnedMesh) o.frustumCulled = false;
      if (o.isBone) { o.getWorldPosition(p); lo = Math.min(lo, p.y); hi = Math.max(hi, p.y); }
    });
    if (!(hi > lo)) { const box = new T.Box3().setFromObject(model); lo = box.min.y; hi = box.max.y; }
    const k = 1.9 / (hi - lo);
    model.scale.multiplyScalar(k); model.position.y = -lo * k;
    stage.add(model); stage.remove(placeholder);

    mixer = new T.AnimationMixer(model);
    gltf.animations.forEach(clip => {
      // Keep the character in place while walking or running
      clip.tracks.filter(t => /(hips|pelvis|root).*\.position$/i.test(t.name)).forEach(t => {
        for (let i = 3; i < t.values.length; i += 3) { t.values[i] = t.values[0]; t.values[i + 2] = t.values[2]; }
      });
      actions[clip.name] = mixer.clipAction(clip);
    });
    mixer.addEventListener("finished", () => { busy = false; fadeTo(baseName); });
    window.NXScene.once("Arise");
    if (!busy) fadeTo(baseName);
  }, undefined, err => console.warn("character.glb did not load", err));

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight, wide = w >= 800;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    stage.position.set(wide ? 1.4 : 0, wide ? 0 : -.35, 0);
    stage.scale.setScalar(wide ? 1 : .8);
  }
  window.addEventListener("resize", resize); resize();

  const still = matchMedia("(prefers-reduced-motion: reduce)").matches, clock = new T.Clock();
  (function loop() {
    requestAnimationFrame(loop);
    const dt = Math.min(clock.getDelta(), .05);
    if (mixer) mixer.update(dt);
    if (!still) { floor.rotation.y += dt * .08; placeholder.rotation.y += dt * .5; }
    renderer.render(scene, camera);
  })();
})();
