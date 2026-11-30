/* ZorbaTech home: interactive 3D hero (Three.js r160, global build).
   - Two phones showing real app screens; drag to spin, tap the back phone to swap.
   - Floating 3D brand mark, orbit ring and a particle field that follows the cursor.
   - Falls back silently to the static phone images if WebGL is unavailable. */
(function () {
  "use strict";
  var T = window.THREE;
  var hero = document.querySelector(".hero");
  var art = hero && hero.querySelector(".hero-art");
  if (!T || !hero || !art) return;

  var REDUCE = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var SMALL = matchMedia("(max-width: 820px)").matches;
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var lerp = function (a, b, t) { return a + (b - a) * t; };

  /* ---------- renderer ---------- */
  var canvas = document.createElement("canvas");
  canvas.className = "hero-3d-canvas";
  canvas.setAttribute("aria-hidden", "true");
  var renderer;
  try {
    renderer = new T.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  } catch (e) { return; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, SMALL ? 1.5 : 2));
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  hero.insertBefore(canvas, hero.firstChild);

  var scene = new T.Scene();
  var CAM_Z = 10;
  var camera = new T.PerspectiveCamera(35, 1, 0.1, 100);
  camera.position.set(0, 0, CAM_Z);

  /* simple studio environment so the metal and glass pick up reflections */
  (function () {
    var env = new T.Scene();
    env.add(new T.Mesh(new T.SphereGeometry(20, 16, 12), new T.MeshBasicMaterial({ color: 0x15143a, side: T.BackSide })));
    function panel(color, w, h, x, y, z) {
      var m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: color, side: T.DoubleSide }));
      m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m);
    }
    panel(0xffffff, 10, 3, 0, 9, 4);
    panel(0xc6f432, 4, 8, -10, 1, 2);
    panel(0x9aa0ff, 4, 8, 10, -1, 3);
    panel(0xffffff, 6, 6, 4, 2, 10);
    var pm = new T.PMREMGenerator(renderer);
    scene.environment = pm.fromScene(env, 0.04).texture;
    pm.dispose();
  })();

  scene.add(new T.AmbientLight(0xffffff, 0.35));
  var key = new T.DirectionalLight(0xffffff, 1.6); key.position.set(3, 5, 6); scene.add(key);
  var rim = new T.PointLight(0xc6f432, 18, 12, 2); rim.position.set(-3, 1, 2); scene.add(rim);

  /* everything in `stage` is laid out in a 3-unit-tall box mapped onto .hero-art */
  var stage = new T.Group(); scene.add(stage);
  var tiltG = new T.Group(); stage.add(tiltG);
  var spinG = new T.Group(); tiltG.add(spinG);

  /* ---------- helpers ---------- */
  function roundedRect(w, h, r) {
    var s = new T.Shape(), x = -w / 2, y = -h / 2;
    s.moveTo(x + r, y);
    s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
    return s;
  }
  function planarUV(geo, w, h) {
    var p = geo.attributes.position, uv = geo.attributes.uv;
    for (var i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5);
    uv.needsUpdate = true;
    return geo;
  }

  var loader = new T.TextureLoader();
  var maxAniso = renderer.capabilities.getMaxAnisotropy();
  function tex(url) {
    var t = loader.load(url, function () { needsFrame = true; wake(); });
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = Math.min(8, maxAniso);
    return t;
  }

  /* ---------- phones ---------- */
  var PW = 0.98, PH = 2.08, PD = 0.09, SW = 0.9, SH = SW * 1688 / 780;
  var bodyGeo = new T.ExtrudeGeometry(roundedRect(PW, PH, 0.15), {
    depth: PD, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.025, bevelSegments: 4, curveSegments: 10
  });
  bodyGeo.center();
  var FRONT_Z = PD / 2 + 0.025 + 0.002;
  var screenGeo = planarUV(new T.ShapeGeometry(roundedRect(SW, SH, 0.11), 10), SW, SH);
  var bodyMat = new T.MeshPhysicalMaterial({ color: 0x23225a, metalness: 0.85, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.15 });
  var glassMat = new T.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.08, roughness: 0.05, metalness: 0, clearcoat: 1, depthWrite: false });

  function makePhone(img) {
    var g = new T.Group();
    var body = new T.Mesh(bodyGeo, bodyMat);
    var screen = new T.Mesh(screenGeo, new T.MeshBasicMaterial({ map: tex(img), toneMapped: false }));
    screen.position.z = FRONT_Z;
    var glass = new T.Mesh(screenGeo, glassMat);
    glass.position.z = FRONT_Z + 0.004;
    var notch = new T.Mesh(new T.CapsuleGeometry(0.035, 0.16, 4, 8), new T.MeshBasicMaterial({ color: 0x05050f }));
    notch.rotation.z = Math.PI / 2; notch.position.set(0, SH / 2 - 0.07, FRONT_Z + 0.003);
    /* camera bump on the back */
    var bump = new T.Mesh(new T.ExtrudeGeometry(roundedRect(0.32, 0.32, 0.08), { depth: 0.03, bevelEnabled: false }), bodyMat);
    bump.position.set(-PW / 2 + 0.26, PH / 2 - 0.26, -FRONT_Z - 0.028);
    g.add(body, screen, glass, notch, bump);
    g.userData.hit = body;
    body.userData.phone = g; screen.userData.phone = g;
    return g;
  }

  var phoneA = makePhone("/work/dr-build-care/home.jpg");
  var phoneB = makePhone("/work/dr-build-care/stock.jpg");
  spinG.add(phoneA, phoneB);
  var SLOTS = [
    { p: new T.Vector3(0.42, 0.04, 0.2), r: new T.Euler(0.02, -0.32, 0.02), s: 1.32 },   /* front */
    { p: new T.Vector3(-0.78, -0.22, -0.9), r: new T.Euler(0.04, 0.38, -0.1), s: 1.12 }  /* back */
  ];
  var phones = [phoneA, phoneB];      /* phones[0] is in the front slot */
  function place(ph, slot, t) {
    ph.position.lerp(slot.p, t);
    ph.rotation.x = lerp(ph.rotation.x, slot.r.x, t);
    ph.rotation.y = lerp(ph.rotation.y, slot.r.y, t);
    ph.rotation.z = lerp(ph.rotation.z, slot.r.z, t);
    var s = lerp(ph.scale.x, slot.s * (ph.userData.hover ? 1.04 : 1), t);
    ph.scale.setScalar(s);
  }
  place(phones[0], SLOTS[0], 1); place(phones[1], SLOTS[1], 1);
  var swapT = 1; /* 0..1 progress of the arc when swapping */

  /* ---------- 3D brand mark ---------- */
  var mark = new T.Group();
  (function () {
    var tile = new T.Mesh(new T.ExtrudeGeometry(roundedRect(1, 1, 0.2), { depth: 0.16, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 4, curveSegments: 8 }),
      new T.MeshPhysicalMaterial({ color: 0xc6f432, roughness: 0.32, metalness: 0.1, clearcoat: 0.8, clearcoatRoughness: 0.2 }));
    tile.geometry.center();
    var pts = [[222, 325.2], [395, 325.2], [402.1, 376], [290.4, 472.8], [404, 472.8], [374.5, 521], [212.2, 521], [199.2, 486], [329.6, 374], [193, 374]];
    var z = new T.Shape();
    pts.forEach(function (q, i) { var x = (q[0] - 298) / 316, y = -(q[1] - 421) / 316; if (i) z.lineTo(x, y); else z.moveTo(x, y); });
    var zm = new T.Mesh(new T.ExtrudeGeometry(z, { depth: 0.07, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.01, bevelSegments: 2 }),
      new T.MeshPhysicalMaterial({ color: 0x0d0c2b, roughness: 0.25, metalness: 0.4, clearcoat: 1 }));
    zm.position.z = 0.1;
    mark.add(tile, zm);
  })();
  mark.position.set(-1.5, -1.05, 0.65);
  mark.scale.setScalar(0.62);
  spinG.add(mark);

  /* ---------- orbit ring + satellites ---------- */
  var ringG = new T.Group();
  ringG.rotation.set(1.18, 0.12, -0.32);
  var ring = new T.Mesh(new T.TorusGeometry(1.95, 0.012, 8, 160), new T.MeshBasicMaterial({ color: 0xc6f432, transparent: true, opacity: 0.55 }));
  ringG.add(ring);
  var ring2 = new T.Mesh(new T.TorusGeometry(2.35, 0.006, 6, 160), new T.MeshBasicMaterial({ color: 0x9a98d6, transparent: true, opacity: 0.35 }));
  ringG.add(ring2);
  var sats = [];
  [[0xc6f432, 0.07, 1.95, 0], [0xffffff, 0.05, 2.35, 2.2], [0xffb020, 0.06, 1.95, 3.6]].forEach(function (s) {
    var m = new T.Mesh(new T.SphereGeometry(s[1], 20, 14), new T.MeshStandardMaterial({ color: s[0], emissive: s[0], emissiveIntensity: 0.6, roughness: 0.3 }));
    m.userData = { r: s[2], a: s[3], sp: 0.25 + Math.random() * 0.2 };
    ringG.add(m); sats.push(m);
  });
  spinG.add(ringG);

  /* small floating shapes */
  var floaters = [];
  [
    [new T.IcosahedronGeometry(0.16, 0), 0xc6f432, [1.6, 1.25, -0.4], true],
    [new T.OctahedronGeometry(0.13, 0), 0xffffff, [1.75, -1.0, 0.6], false],
    [new T.TorusKnotGeometry(0.1, 0.035, 64, 8), 0x9aa0ff, [-0.55, 1.55, -0.6], false],
    [new T.BoxGeometry(0.18, 0.18, 0.18), 0xffb020, [0.05, 1.55, -0.9], true]
  ].forEach(function (f, i) {
    var m = new T.Mesh(f[0], f[3]
      ? new T.MeshBasicMaterial({ color: f[1], wireframe: true })
      : new T.MeshPhysicalMaterial({ color: f[1], roughness: 0.2, metalness: 0.5, clearcoat: 1 }));
    m.position.fromArray(f[2]);
    m.userData = { base: m.position.clone(), ph: i * 1.7 };
    spinG.add(m); floaters.push(m);
  });

  /* ---------- particle field (whole hero) ---------- */
  var N = SMALL ? 260 : 650;
  var pGeo = new T.BufferGeometry();
  var pos = new Float32Array(N * 3), col = new Float32Array(N * 3), seed = new Float32Array(N);
  var cLime = new T.Color(0xc6f432), cWhite = new T.Color(0xdad9ee), cViolet = new T.Color(0x8c89ff);
  for (var i = 0; i < N; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 22;
    pos[i * 3 + 1] = (Math.random() - 0.5) * 12;
    pos[i * 3 + 2] = (Math.random() - 0.5) * 8 - 2;
    var c = Math.random() < 0.18 ? cLime : (Math.random() < 0.25 ? cViolet : cWhite);
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    seed[i] = Math.random() * 100;
  }
  pGeo.setAttribute("position", new T.BufferAttribute(pos, 3));
  pGeo.setAttribute("color", new T.BufferAttribute(col, 3));
  var dot = (function () {
    var c = document.createElement("canvas"); c.width = c.height = 64;
    var x = c.getContext("2d"), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.35, "rgba(255,255,255,.6)"); g.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    var t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
  })();
  var points = new T.Points(pGeo, new T.PointsMaterial({ size: 0.07, map: dot, vertexColors: true, transparent: true, opacity: 0.8, depthWrite: false, blending: T.AdditiveBlending, sizeAttenuation: true }));
  scene.add(points);
  var basePos = pos.slice();

  /* ---------- layout: map the stage onto the .hero-art box ---------- */
  var W = 0, H = 0;
  function layout() {
    var hr = hero.getBoundingClientRect(), ar = art.getBoundingClientRect();
    W = Math.max(1, Math.round(hr.width)); H = Math.max(1, Math.round(hr.height));
    renderer.setSize(W, H, false);
    camera.aspect = W / H; camera.updateProjectionMatrix();
    var visH = 2 * CAM_Z * Math.tan(T.MathUtils.degToRad(camera.fov / 2)), visW = visH * camera.aspect;
    var cx = (ar.left - hr.left + ar.width / 2) / W, cy = (ar.top - hr.top + ar.height / 2) / H;
    stage.position.set((cx - 0.5) * visW, -(cy - 0.5) * visH, 0);
    var s = Math.min(ar.height / H * visH, ar.width / W * visW * 1.05) / 3.3;
    stage.scale.setScalar(s);
    stage.userData.base = stage.position.clone();
    needsFrame = true;
  }

  /* ---------- interaction ---------- */
  var mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  var yaw = 0, yawV = 0, pitch = 0, dragging = false, moved = 0, lx = 0, ly = 0;
  var ray = new T.Raycaster(), ndc = new T.Vector2();
  var hits = [phoneA.children[0], phoneA.children[1], phoneB.children[0], phoneB.children[1]];

  function pick(e) {
    var r = canvas.getBoundingClientRect();
    ndc.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    var h = ray.intersectObjects(hits, false)[0];
    return h ? h.object.userData.phone : null;
  }

  hero.addEventListener("pointermove", function (e) {
    var r = hero.getBoundingClientRect();
    mouse.tx = (e.clientX - r.left) / r.width * 2 - 1;
    mouse.ty = (e.clientY - r.top) / r.height * 2 - 1;
    if (dragging) {
      var dx = e.clientX - lx, dy = e.clientY - ly; lx = e.clientX; ly = e.clientY;
      moved += Math.abs(dx) + Math.abs(dy);
      yawV = clamp(dx * 0.012, -0.25, 0.25); yaw += yawV;
      pitch = clamp(pitch + dy * 0.005, -0.5, 0.5);
    } else if (e.pointerType === "mouse") {
      var p = pick(e);
      phones.forEach(function (ph) { ph.userData.hover = ph === p; });
      art.style.cursor = p ? (p === phones[1] ? "pointer" : "grab") : "grab";
    }
    wake();
  }, { passive: true });
  hero.addEventListener("pointerleave", function () { mouse.tx = 0; mouse.ty = 0; phones.forEach(function (p) { p.userData.hover = false; }); });

  art.style.touchAction = "pan-y";
  art.style.cursor = "grab";
  art.addEventListener("pointerdown", function (e) {
    dragging = true; moved = 0; lx = e.clientX; ly = e.clientY;
    try { art.setPointerCapture(e.pointerId); } catch (x) {}
    art.style.cursor = "grabbing"; wake();
  });
  function endDrag(e) {
    if (!dragging) return;
    dragging = false; art.style.cursor = "grab";
    if (moved < 6 && e && e.type === "pointerup") {
      var p = pick(e);
      if (p && p === phones[1]) swap();
      else if (p) { yawV = 0.22; }           /* tap the front phone: give it a playful spin */
    }
  }
  art.addEventListener("pointerup", endDrag);
  art.addEventListener("pointercancel", endDrag);

  function swap() { phones.reverse(); swapT = 0; wake(); }

  /* keyboard: the art box is focusable so the 3D scene is not mouse-only */
  art.tabIndex = 0;
  art.setAttribute("role", "img");
  art.setAttribute("aria-label", "3D preview of the Dr Build Care stock app. Use the arrow keys to rotate and Enter to switch phones.");
  art.removeAttribute("aria-hidden");
  art.addEventListener("keydown", function (e) {
    if (e.key === "ArrowLeft") { yawV = -0.12; e.preventDefault(); }
    else if (e.key === "ArrowRight") { yawV = 0.12; e.preventDefault(); }
    else if (e.key === "Enter" || e.key === " ") { swap(); e.preventDefault(); }
    wake();
  });

  /* ---------- loop ---------- */
  var running = false, raf = 0, visible = true, needsFrame = true, idle = 90, last = performance.now(), clock = 0;
  function wake() { if (REDUCE) { idle = 90; start(); } }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    var dt = Math.min(0.05, (now - last) / 1000); last = now;
    var anim = !REDUCE;
    if (anim) clock += dt;

    mouse.x = lerp(mouse.x, mouse.tx, 0.06);
    mouse.y = lerp(mouse.y, mouse.ty, 0.06);

    /* inertia, then ease back to the resting angle */
    if (!dragging) {
      yaw += yawV; yawV *= 0.94;
      if (Math.abs(yawV) < 0.002) yaw = lerp(yaw, Math.round(yaw / (Math.PI * 2)) * Math.PI * 2, 0.05);
      pitch = lerp(pitch, 0, 0.05);
    }
    spinG.rotation.y = yaw;

    /* scroll: tip the scene back as the hero leaves the screen */
    var sc = anim ? clamp(window.scrollY / Math.max(1, H), 0, 1) : 0;
    tiltG.rotation.y = mouse.x * 0.35;
    tiltG.rotation.x = mouse.y * 0.22 + pitch + sc * 0.35;
    if (stage.userData.base) {
      stage.position.y = stage.userData.base.y + (anim ? Math.sin(clock * 0.9) * 0.06 : 0);
      stage.position.z = -sc * 2.5;
    }

    /* phones settle into their slots; during a swap the moving phones arc outwards */
    if (swapT < 1) swapT = Math.min(1, swapT + dt * (REDUCE ? 4 : 1.6));
    var arc = Math.sin(swapT * Math.PI);
    place(phones[0], SLOTS[0], 0.12);
    place(phones[1], SLOTS[1], 0.12);
    phones[0].position.x += arc * 0.08; phones[0].position.z += arc * 0.12;
    phones[1].position.x -= arc * 0.08;
    if (anim) {
      phones[0].position.y += Math.sin(clock * 1.2) * 0.0025;
      phones[1].position.y += Math.sin(clock * 1.2 + 2) * 0.0025;
    }

    mark.rotation.y = anim ? Math.sin(clock * 0.8) * 0.5 + mouse.x * 0.4 : mouse.x * 0.4;
    mark.rotation.x = anim ? Math.cos(clock * 0.6) * 0.15 : 0;
    mark.position.y = -1.05 + (anim ? Math.sin(clock * 1.1) * 0.06 : 0);

    ringG.rotation.z = -0.32 + (anim ? clock * 0.12 : 0);
    sats.forEach(function (s) {
      var a = s.userData.a + (anim ? clock * s.userData.sp : 0);
      s.position.set(Math.cos(a) * s.userData.r, Math.sin(a) * s.userData.r, 0);
    });
    floaters.forEach(function (f) {
      var t = clock + f.userData.ph;
      f.rotation.x = t * 0.6; f.rotation.y = t * 0.8;
      f.position.y = f.userData.base.y + Math.sin(t * 1.3) * 0.08;
    });

    /* particles drift and are gently pushed away from the cursor */
    var mx = mouse.x * 11, my = -mouse.y * 6;
    var arr = pGeo.attributes.position.array;
    for (var i = 0; i < N; i++) {
      var k = i * 3, bx = basePos[k], by = basePos[k + 1];
      var ox = anim ? Math.sin(clock * 0.3 + seed[i]) * 0.25 : 0;
      var oy = anim ? Math.cos(clock * 0.25 + seed[i] * 1.3) * 0.25 : 0;
      var x = bx + ox, y = by + oy;
      var dx = x - mx, dy = y - my, d2 = dx * dx + dy * dy;
      if (d2 < 4) { var f = (1 - d2 / 4) * 0.9; var d = Math.sqrt(d2) || 1; x += dx / d * f; y += dy / d * f; }
      arr[k] = lerp(arr[k], x, 0.08); arr[k + 1] = lerp(arr[k + 1], y, 0.08);
    }
    pGeo.attributes.position.needsUpdate = true;
    points.rotation.y = mouse.x * 0.06;
    points.rotation.x = mouse.y * 0.04;

    camera.position.x = mouse.x * 0.35;
    camera.position.y = -mouse.y * 0.2;
    camera.lookAt(0, 0, 0);

    renderer.render(scene, camera);

    /* with reduced motion, stop the loop once everything has settled */
    if (REDUCE && !dragging && !needsFrame && --idle <= 0) stop();
    needsFrame = false;
  }
  function start() { if (!running && visible && !document.hidden) { running = true; last = performance.now(); raf = requestAnimationFrame(frame); } }
  function stop() { running = false; cancelAnimationFrame(raf); }

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (en) { visible = en[0].isIntersecting; if (visible) start(); else stop(); }).observe(hero);
  }
  document.addEventListener("visibilitychange", function () { if (document.hidden) stop(); else start(); });
  var rt;
  window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(function () { layout(); wake(); if (REDUCE) start(); }, 80); });
  if (window.ResizeObserver) new ResizeObserver(function () { layout(); }).observe(art);

  layout();
  start();
  requestAnimationFrame(function () { hero.classList.add("hero-3d"); });
})();
