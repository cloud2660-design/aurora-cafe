/* ============================================================
   AURORA COFFEE — espresso extraction scene (Three.js r128)
   Cup + portafilter + twin espresso streams + rising steam
   Scroll-reactive, mouse parallax, filmic warm lighting
   ============================================================ */
(function () {
  "use strict";

  var canvas = document.getElementById("webgl");
  if (!canvas || !window.THREE) { document.body.classList.add("no-webgl"); return; }

  var prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var isTouch = window.matchMedia("(pointer: coarse)").matches;

  var probe = document.createElement("canvas");
  var gl = null;
  try { gl = probe.getContext("webgl") || probe.getContext("experimental-webgl"); } catch (e) { gl = null; }
  if (!gl) { document.body.classList.add("no-webgl"); return; }

  var renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas: canvas, alpha: true, antialias: true, powerPreference: "high-performance"
    });
  } catch (e) {
    document.body.classList.add("no-webgl");
    return;
  }

  var dpr = Math.min(window.devicePixelRatio || 1, 2);
  renderer.setPixelRatio(dpr);
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;
  if (THREE.sRGBEncoding !== undefined) renderer.outputEncoding = THREE.sRGBEncoding;

  var DIST = 7.8;
  var scene = new THREE.Scene();
  var camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.1, 100);
  camera.position.set(0, 1.35, DIST);
  camera.lookAt(0, -0.5, 0);
  var LOOK = new THREE.Vector3(0, -0.5, 0);

  var root = new THREE.Group();
  scene.add(root);

  var assembly = new THREE.Group();   // cup + portafilter, natural units
  var bokehGroup = new THREE.Group(); // background defocus lights
  var steamGroup = new THREE.Group();
  var moteGroup = new THREE.Group();
  root.add(bokehGroup);
  root.add(assembly);
  assembly.add(steamGroup);
  assembly.add(moteGroup);

  /* ---------------- textures ---------------- */
  function makeGlowTexture(stops) {
    var s = 256;
    var c = document.createElement("canvas");
    c.width = c.height = s;
    var ctx = c.getContext("2d");
    var g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    var arr = stops || [
      [0, "rgba(255,255,255,1)"],
      [0.2, "rgba(255,255,255,0.72)"],
      [0.5, "rgba(255,255,255,0.2)"],
      [1, "rgba(255,255,255,0)"]
    ];
    for (var i = 0; i < arr.length; i++) g.addColorStop(arr[i][0], arr[i][1]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
    var tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  }

  function makeCremaTexture() {
    var s = 512;
    var c = document.createElement("canvas");
    c.width = c.height = s;
    var ctx = c.getContext("2d");
    ctx.fillStyle = "#2a1207";
    ctx.fillRect(0, 0, s, s);

    var g = ctx.createRadialGradient(s * 0.5, s * 0.5, s * 0.02, s * 0.5, s * 0.5, s * 0.5);
    g.addColorStop(0, "#cf9154");
    g.addColorStop(0.3, "#a96a34");
    g.addColorStop(0.55, "#7d4620");
    g.addColorStop(0.78, "#552b12");
    g.addColorStop(0.93, "#381a09");
    g.addColorStop(1, "#241107");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(s / 2, s / 2, s / 2, 0, Math.PI * 2);
    ctx.fill();

    /* slow crema swirls */
    ctx.lineCap = "round";
    for (var i = 0; i < 12; i++) {
      var r = s * (0.05 + i * 0.038);
      ctx.strokeStyle = "rgba(247,214,176," + (0.05 + Math.random() * 0.06).toFixed(3) + ")";
      ctx.lineWidth = s * (0.006 + Math.random() * 0.008);
      ctx.beginPath();
      ctx.arc(
        s / 2 + Math.cos(i * 2.1) * s * 0.012,
        s / 2 + Math.sin(i * 1.7) * s * 0.012,
        r, i * 0.9, i * 0.9 + Math.PI * (0.9 + Math.random() * 0.5)
      );
      ctx.stroke();
    }

    /* fine crema bubbles */
    for (var j = 0; j < 1100; j++) {
      var a = Math.random() * Math.PI * 2;
      var rr = Math.sqrt(Math.random()) * s * 0.475;
      ctx.fillStyle = "rgba(248,220,186," + (0.04 + Math.random() * 0.11).toFixed(3) + ")";
      ctx.beginPath();
      ctx.arc(s / 2 + Math.cos(a) * rr, s / 2 + Math.sin(a) * rr, 0.5 + Math.random() * 2.1, 0, Math.PI * 2);
      ctx.fill();
    }

    /* darker rim ring */
    ctx.strokeStyle = "rgba(38,16,6,0.55)";
    ctx.lineWidth = s * 0.028;
    ctx.beginPath();
    ctx.arc(s / 2, s / 2, s * 0.478, 0, Math.PI * 2);
    ctx.stroke();

    var tex = new THREE.CanvasTexture(c);
    tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    tex.needsUpdate = true;
    if (THREE.sRGBEncoding !== undefined) tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function makeFloorTexture() {
    var s = 512;
    var c = document.createElement("canvas");
    c.width = c.height = s;
    var ctx = c.getContext("2d");
    var g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    g.addColorStop(0, "rgba(64,36,19,0.95)");
    g.addColorStop(0.32, "rgba(46,25,13,0.72)");
    g.addColorStop(0.62, "rgba(26,14,8,0.32)");
    g.addColorStop(1, "rgba(10,6,4,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
    var tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    if (THREE.sRGBEncoding !== undefined) tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function makeShadowTexture() {
    var s = 256;
    var c = document.createElement("canvas");
    c.width = c.height = s;
    var ctx = c.getContext("2d");
    var g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    g.addColorStop(0, "rgba(0,0,0,0.82)");
    g.addColorStop(0.35, "rgba(0,0,0,0.55)");
    g.addColorStop(0.68, "rgba(0,0,0,0.18)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
    var tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  }

  var glowTex = makeGlowTexture();
  var softTex = makeGlowTexture([
    [0, "rgba(255,255,255,0.9)"],
    [0.35, "rgba(255,255,255,0.4)"],
    [0.7, "rgba(255,255,255,0.08)"],
    [1, "rgba(255,255,255,0)"]
  ]);
  var cremaTex = makeCremaTexture();
  var floorTex = makeFloorTexture();
  var shadowTex = makeShadowTexture();

  /* ---------------- materials ---------------- */
  var ceramic = new THREE.MeshPhysicalMaterial({
    color: 0xe4d4bf,
    roughness: 0.34,
    metalness: 0.0,
    clearcoat: 0.65,
    clearcoatRoughness: 0.26,
    side: THREE.DoubleSide
  });

  var metalMat = new THREE.MeshStandardMaterial({
    color: 0x9b9184,
    metalness: 0.95,
    roughness: 0.26
  });

  var darkMetal = new THREE.MeshStandardMaterial({
    color: 0x2b241d,
    metalness: 0.85,
    roughness: 0.38
  });

  var coffeeMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: cremaTex,
    roughness: 0.2,
    metalness: 0.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    emissive: 0x1c0a02,
    emissiveIntensity: 1.0
  });

  /* ---------------- cup ---------------- */
  var cupGroup = new THREE.Group();
  assembly.add(cupGroup);

  var profile = [
    [0.000, -0.580], [0.250, -0.576], [0.430, -0.552], [0.545, -0.492],
    [0.596, -0.360], [0.614, -0.160], [0.620, 0.040], [0.632, 0.148],
    [0.618, 0.184], [0.596, 0.170], [0.584, 0.020], [0.566, -0.150],
    [0.510, -0.330], [0.392, -0.432], [0.190, -0.468], [0.000, -0.474]
  ];
  var pts = [];
  for (var pi = 0; pi < profile.length; pi++) pts.push(new THREE.Vector2(profile[pi][0], profile[pi][1]));
  var cupGeo = new THREE.LatheGeometry(pts, 96);

  var cup = new THREE.Mesh(cupGeo, ceramic);
  cup.renderOrder = 2;
  cupGroup.add(cup);

  /* handle */
  var handle = new THREE.Mesh(new THREE.TorusGeometry(0.185, 0.043, 18, 40), ceramic);
  handle.position.set(0.588, -0.135, 0.02);
  handle.rotation.y = 0.06;
  handle.scale.set(1, 1.14, 1);
  handle.renderOrder = 2;
  cupGroup.add(handle);

  /* coffee surface */
  var coffee = new THREE.Mesh(new THREE.CircleGeometry(0.566, 72), coffeeMat);
  coffee.rotation.x = -Math.PI / 2;
  coffee.position.y = -0.055;
  coffee.renderOrder = 3;
  cupGroup.add(coffee);

  /* meniscus ring (thin dark edge) */
  var meniscus = new THREE.Mesh(
    new THREE.RingGeometry(0.545, 0.566, 72),
    new THREE.MeshBasicMaterial({ color: 0x2a1206, transparent: true, opacity: 0.75, side: THREE.DoubleSide, depthWrite: false })
  );
  meniscus.rotation.x = -Math.PI / 2;
  meniscus.position.y = -0.053;
  meniscus.renderOrder = 4;
  cupGroup.add(meniscus);

  /* ---------------- portafilter / group head ---------------- */
  var headGroup = new THREE.Group();
  assembly.add(headGroup);

  var head = new THREE.Group();
  var hBody = new THREE.Mesh(new THREE.CylinderGeometry(0.400, 0.445, 0.34, 72), metalMat);
  hBody.position.y = 0.955;
  var hFlange = new THREE.Mesh(new THREE.CylinderGeometry(0.462, 0.315, 0.115, 72), metalMat);
  hFlange.position.y = 0.762;
  var hScreen = new THREE.Mesh(new THREE.CylinderGeometry(0.305, 0.305, 0.022, 72), darkMetal);
  hScreen.position.y = 0.700;
  var hNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.215, 0.62, 48), metalMat);
  hNeck.position.y = 1.435;
  var hCollar = new THREE.Mesh(new THREE.TorusGeometry(0.30, 0.022, 12, 56), darkMetal);
  hCollar.rotation.x = Math.PI / 2;
  hCollar.position.y = 0.72;
  head.add(hBody, hFlange, hScreen, hNeck, hCollar);

  /* spouts */
  var spoutGeo = new THREE.CylinderGeometry(0.048, 0.020, 0.15, 20);
  var spoutL = new THREE.Mesh(spoutGeo, metalMat);
  spoutL.position.set(-0.052, 0.632, 0);
  var spoutR = new THREE.Mesh(spoutGeo, metalMat);
  spoutR.position.set(0.052, 0.632, 0);
  head.add(spoutL, spoutR);

  head.position.y = 0.0;
  headGroup.add(head);

  /* soft glow under the group head */
  var headGlowMat = new THREE.SpriteMaterial({
    map: glowTex, color: 0xff9a4d, transparent: true, opacity: 0.16,
    blending: THREE.AdditiveBlending, depthWrite: false
  });
  var headGlow = new THREE.Sprite(headGlowMat);
  headGlow.scale.set(1.9, 1.0, 1);
  headGlow.position.set(0, 0.60, -0.35);
  headGroup.add(headGlow);

  /* ---------------- espresso streams ---------------- */
  var streamGroup = new THREE.Group();
  assembly.add(streamGroup);

  function makeStream(x) {
    var g = new THREE.Group();

    var bodyMat = new THREE.MeshStandardMaterial({
      color: 0x552608,
      roughness: 0.16,
      metalness: 0.55,
      emissive: 0x220b03,
      emissiveIntensity: 0.9
    });
    var body = new THREE.Mesh(new THREE.CylinderGeometry(0.0095, 0.0055, 0.73, 14, 1, false), bodyMat);
    body.position.y = 0.335;

    var glowMat = new THREE.MeshBasicMaterial({
      color: 0xffa257, transparent: true, opacity: 0.08,
      blending: THREE.AdditiveBlending, depthWrite: false
    });
    var glow = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.013, 0.73, 14, 1, false), glowMat);
    glow.position.y = 0.335;

    /* tiny droplet highlight at the tip */
    var tip = new THREE.Mesh(
      new THREE.SphereGeometry(0.018, 16, 12),
      new THREE.MeshBasicMaterial({ color: 0xffbe82, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    tip.position.y = -0.03;

    g.add(body, glow, tip);
    g.position.x = x;
    g.position.z = 0;
    g.userData = { body: body, glow: glow, tip: tip, x: x };
    return g;
  }

  var streamL = makeStream(-0.052);
  var streamR = makeStream(0.052);
  streamGroup.add(streamL, streamR);

  /* impact ripples on the crema */
  var rippleGroup = new THREE.Group();
  cupGroup.add(rippleGroup);

  function makeRipple(delay) {
    var mat = new THREE.MeshBasicMaterial({
      color: 0xffc48f, transparent: true, opacity: 0,
      blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false
    });
    var m = new THREE.Mesh(new THREE.RingGeometry(0.94, 1.0, 56), mat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(0, -0.048, 0.02);
    m.userData = { delay: delay };
    rippleGroup.add(m);
    return m;
  }
  var ripples = [makeRipple(0), makeRipple(0.55)];

  /* ---------------- floor pool ---------------- */
  var floor = new THREE.Mesh(
    new THREE.PlaneGeometry(11, 11),
    new THREE.MeshStandardMaterial({
      map: floorTex, transparent: true, roughness: 0.34, metalness: 0.55,
      depthWrite: false, color: 0xffffff
    })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.63;
  floor.renderOrder = 0;
  assembly.add(floor);

  /* impact bloom on the crema */
  var bloomMat = new THREE.SpriteMaterial({
    map: softTex, color: 0xffb877, transparent: true, opacity: 0.3,
    blending: THREE.AdditiveBlending, depthWrite: false
  });
  var bloom = new THREE.Sprite(bloomMat);
  bloom.scale.set(0.5, 0.2, 1);
  bloom.position.set(0, -0.035, 0.02);
  cupGroup.add(bloom);

  /* contact shadow */
  var shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.7, 2.7),
    new THREE.MeshBasicMaterial({
      map: shadowTex, transparent: true, opacity: 0.85, depthWrite: false, color: 0xffffff
    })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = -0.622;
  shadow.renderOrder = 1;
  assembly.add(shadow);

  /* ---------------- lights ---------------- */
  var ambient = new THREE.AmbientLight(0x3a2418, 0.6);
  scene.add(ambient);

  var keyLight = new THREE.DirectionalLight(0xffd3a6, 1.1);
  keyLight.position.set(-4.5, 6.5, 5.5);
  scene.add(keyLight);

  var rimLight = new THREE.DirectionalLight(0xff7a2f, 1.6);
  rimLight.position.set(4.2, 2.6, -4.5);
  scene.add(rimLight);

  var fillLight = new THREE.PointLight(0xffa963, 0.9, 18);
  fillLight.position.set(1.8, 0.4, 4.2);
  scene.add(fillLight);

  var cupLight = new THREE.PointLight(0xffb070, 1.95, 6);
  cupLight.position.set(0.06, 0.5, 0.62);
  scene.add(cupLight);

  var backGlow = new THREE.PointLight(0xff6a1f, 0.8, 14);
  backGlow.position.set(-1.2, 2.2, -3.4);
  scene.add(backGlow);

  /* ---------------- steam ---------------- */
  var steam = [];
  var STEAM_COUNT = prefersReduced ? 6 : (isTouch ? 10 : 16);

  function resetSteam(sp, initial) {
    var d = sp.userData;
    d.life = initial ? Math.random() : 0;
    d.speed = 0.11 + Math.random() * 0.1;
    d.x = (Math.random() - 0.5) * 0.52;
    d.z = (Math.random() - 0.5) * 0.5;
    d.drift = (Math.random() - 0.5) * 0.28;
    d.spin = (Math.random() - 0.5) * 0.5;
    d.base = 0.3 + Math.random() * 0.36;
    d.maxO = 0.11 + Math.random() * 0.11;
    sp.position.set(d.x, -0.02, d.z);
  }

  for (var si = 0; si < STEAM_COUNT; si++) {
    var sm = new THREE.SpriteMaterial({
      map: softTex, color: 0xe0c3a0, transparent: true, opacity: 0,
      blending: THREE.AdditiveBlending, depthWrite: false
    });
    var sprite = new THREE.Sprite(sm);
    sprite.userData = {};
    resetSteam(sprite, true);
    sprite.position.y = -0.02 + sprite.userData.life * 1.55;
    steamGroup.add(sprite);
    steam.push(sprite);
  }

  /* ---------------- rising motes (aroma / fine embers) ---------------- */
  var MOTES = prefersReduced ? 90 : (isTouch ? 170 : 300);
  var mPos = new Float32Array(MOTES * 3);
  var mBaseX = new Float32Array(MOTES);
  var mBaseZ = new Float32Array(MOTES);
  var mPhase = new Float32Array(MOTES);
  var mSpeed = new Float32Array(MOTES);
  var mSize = new Float32Array(MOTES);
  var mSeed = new Float32Array(MOTES);
  var mColor = new Float32Array(MOTES * 3);
  var palette = [
    new THREE.Color("#ffd9a8"),
    new THREE.Color("#ffb672"),
    new THREE.Color("#ff8f43"),
    new THREE.Color("#ffe6c4")
  ];

  for (var mi = 0; mi < MOTES; mi++) {
    var ang = Math.random() * Math.PI * 2;
    var rad = Math.sqrt(Math.random()) * 0.46;
    mBaseX[mi] = Math.cos(ang) * rad;
    mBaseZ[mi] = Math.sin(ang) * rad;
    mPos[mi * 3] = mBaseX[mi];
    mPos[mi * 3 + 1] = -0.05 + Math.random() * 1.7;
    mPos[mi * 3 + 2] = mBaseZ[mi];
    mPhase[mi] = Math.random() * Math.PI * 2;
    mSpeed[mi] = 0.12 + Math.random() * 0.3;
    mSize[mi] = 0.012 + Math.random() * 0.03;
    mSeed[mi] = Math.random();
    var col = palette[Math.floor(Math.random() * palette.length)];
    mColor[mi * 3] = col.r;
    mColor[mi * 3 + 1] = col.g;
    mColor[mi * 3 + 2] = col.b;
  }

  var moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute("position", new THREE.BufferAttribute(mPos, 3));
  moteGeo.setAttribute("aSize", new THREE.BufferAttribute(mSize, 1));
  moteGeo.setAttribute("aSeed", new THREE.BufferAttribute(mSeed, 1));
  moteGeo.setAttribute("aColor", new THREE.BufferAttribute(mColor, 3));

  var moteMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uPixel: { value: dpr },
      uTime: { value: 0 },
      uOpacity: { value: 1 }
    },
    vertexShader: [
      "attribute float aSize;",
      "attribute float aSeed;",
      "attribute vec3 aColor;",
      "uniform float uPixel;",
      "uniform float uTime;",
      "uniform float uOpacity;",
      "varying vec3 vColor;",
      "varying float vA;",
      "void main(){",
      "  vColor = aColor;",
      "  float flick = 0.55 + 0.45 * sin(uTime * 2.2 + aSeed * 6.2831);",
      "  vA = uOpacity * (0.3 + flick * 0.5);",
      "  vec4 mv = modelViewMatrix * vec4(position, 1.0);",
      "  gl_PointSize = aSize * (0.8 + flick * 0.6) * uPixel * (330.0 / max(0.001, -mv.z));",
      "  gl_Position = projectionMatrix * mv;",
      "}"
    ].join("\n"),
    fragmentShader: [
      "varying vec3 vColor;",
      "varying float vA;",
      "void main(){",
      "  float d = length(gl_PointCoord - 0.5);",
      "  float a = smoothstep(0.5, 0.06, d);",
      "  if (a < 0.02) discard;",
      "  gl_FragColor = vec4(vColor, a * vA);",
      "}"
    ].join("\n")
  });

  var motes = new THREE.Points(moteGeo, moteMat);
  motes.renderOrder = 5;
  moteGroup.add(motes);
  var motePosAttr = moteGeo.attributes.position;

  /* ---------------- background bokeh ---------------- */
  var bokeh = [];
  var BOKEH = prefersReduced ? 8 : (isTouch ? 14 : 22);
  var bokehColors = [0xff9a4d, 0xffb877, 0xff7a2f, 0xffd2a0, 0xe08a3c];

  for (var bi = 0; bi < BOKEH; bi++) {
    var bm = new THREE.SpriteMaterial({
      map: softTex,
      color: bokehColors[Math.floor(Math.random() * bokehColors.length)],
      transparent: true,
      opacity: 0.03 + Math.random() * 0.07,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    var bs = new THREE.Sprite(bm);
    var bsc = 0.5 + Math.random() * 1.9;
    bs.scale.set(bsc, bsc, 1);
    bs.position.set(
      (Math.random() - 0.5) * 9,
      -1.2 + Math.random() * 5.4,
      -5.5 + Math.random() * 2.6
    );
    bs.userData = {
      phase: Math.random() * Math.PI * 2,
      speed: 0.15 + Math.random() * 0.35,
      baseY: bs.position.y,
      baseO: bm.opacity
    };
    bokehGroup.add(bs);
    bokeh.push(bs);
  }

  /* ---------------- layout ---------------- */
  var baseX = 0, baseY = 0, asmScale = 1, isSplit = false, asmOpacity = 1;

  function layout() {
    var halfH = Math.tan((camera.fov * Math.PI / 180) / 2) * DIST;
    var halfW = halfH * camera.aspect;
    var w = window.innerWidth;

    isSplit = w > 960;

    if (isSplit) {
      baseX = halfW * 0.35;
      baseY = -0.68;
      asmScale = 2.55;
      asmOpacity = 1;
      headGroup.visible = true;
      streamGroup.visible = true;
      floor.visible = true;
      shadow.visible = true;
    } else if (w > 640) {
      baseX = halfW * 0.16;
      baseY = -2.45;
      asmScale = 1.7;
      asmOpacity = 0.9;
      headGroup.visible = false;
      streamGroup.visible = false;
      floor.visible = false;
      shadow.visible = false;
    } else {
      baseX = 0;
      baseY = -2.55;
      asmScale = 1.5;
      asmOpacity = 0.85;
      headGroup.visible = false;
      streamGroup.visible = false;
      floor.visible = false;
      shadow.visible = false;
    }

    assembly.scale.setScalar(asmScale);
  }
  layout();

  function onResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(dpr);
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    moteMat.uniforms.uPixel.value = dpr;
    layout();
  }
  window.addEventListener("resize", onResize);

  /* ---------------- interaction ---------------- */
  var targetX = 0, targetY = 0, curX = 0, curY = 0;
  window.addEventListener("mousemove", function (e) {
    targetX = (e.clientX / window.innerWidth - 0.5) * 0.55;
    targetY = (e.clientY / window.innerHeight - 0.5) * 0.3;
  }, { passive: true });

  var visible = true;
  document.addEventListener("visibilitychange", function () { visible = !document.hidden; });

  var clock = new THREE.Clock();
  var smoothP = 0;

  function smoothstep(a, b, x) {
    var t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  }

  function frame() {
    requestAnimationFrame(frame);
    if (!visible) return;

    var dt = Math.min(clock.getDelta(), 0.05);
    var t = clock.elapsedTime;
    var calm = prefersReduced ? 0.35 : 1;

    var maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    var p = Math.min(1, Math.max(0, (window.scrollY || window.pageYOffset || 0) / maxScroll));
    smoothP += (p - smoothP) * 0.07;

    curX += (targetX - curX) * 0.045;
    curY += (targetY - curY) * 0.045;

    /* hero-only fade (based on real scroll, not full-page progress) */
    var heroOut = Math.min(1, Math.max(0, (window.scrollY || 0) / Math.max(1, window.innerHeight * 0.85)));
    var vis = 1 - smoothstep(0.22, 1.0, heroOut);
    var masterOpacity = vis * asmOpacity;

    /* assembly motion */
    assembly.position.x = baseX + curX * 0.55;
    assembly.position.y = baseY - smoothP * 0.35 + Math.sin(t * 0.55) * 0.012 * calm;
    assembly.rotation.y = curX * 0.09;
    assembly.rotation.x = -curY * 0.05;
    assembly.visible = masterOpacity > 0.012;

    /* materials fade */
    ceramic.opacity = masterOpacity;
    ceramic.transparent = masterOpacity < 0.995;
    coffeeMat.opacity = masterOpacity;
    coffeeMat.transparent = masterOpacity < 0.995;
    metalMat.opacity = masterOpacity;
    metalMat.transparent = masterOpacity < 0.995;
    darkMetal.opacity = masterOpacity;
    darkMetal.transparent = masterOpacity < 0.995;
    meniscus.material.opacity = 0.75 * masterOpacity;
    headGlowMat.opacity = 0.16 * masterOpacity;
    bloomMat.opacity = (0.16 + Math.sin(t * 3.4) * 0.05) * masterOpacity;
    shadow.material.opacity = 0.85 * masterOpacity;
    floor.material.opacity = masterOpacity;

    /* crema breathing glow */
    coffeeMat.emissiveIntensity = 0.85 + Math.sin(t * 0.75) * 0.12 * calm;

    /* stream shimmer + micro sway */
    streamL.position.x = -0.052 + Math.sin(t * 6.1) * 0.0018 * calm;
    streamR.position.x = 0.052 + Math.sin(t * 5.4 + 1.7) * 0.0018 * calm;
    var flick = prefersReduced ? 1 : (0.92 + Math.sin(t * 9.3) * 0.04 + Math.sin(t * 14.7) * 0.03);
    streamL.userData.body.scale.set(1, 1, flick);
    streamR.userData.body.scale.set(1, 1, 0.94 + (flick - 0.92));
    streamL.userData.glow.material.opacity = 0.2 * masterOpacity;
    streamR.userData.glow.material.opacity = 0.2 * masterOpacity;
    streamL.userData.tip.material.opacity = 0.5 * masterOpacity;
    streamR.userData.tip.material.opacity = 0.5 * masterOpacity;

    /* ripples */
    for (var ri = 0; ri < ripples.length; ri++) {
      var rp = ripples[ri];
      var rl = ((t + rp.userData.delay) % 1.6) / 1.6;
      var rs = 0.04 + rl * 0.42;
      rp.scale.set(rs, rs, 1);
      rp.material.opacity = (1 - rl) * 0.42 * masterOpacity;
    }

    /* steam */
    for (var k = 0; k < steam.length; k++) {
      var sp = steam[k];
      var d = sp.userData;
      d.life += dt * d.speed * (0.6 + calm * 0.4);
      if (d.life >= 1) resetSteam(sp, false);
      var l = d.life;
      sp.position.y = -0.02 + l * 1.62;
      sp.position.x = d.x + Math.sin(l * 4.2 + d.spin * 6) * 0.09 * l + d.drift * l;
      sp.position.z = d.z + Math.cos(l * 3.4 + d.spin * 5) * 0.07 * l;
      var sc = d.base + l * 0.85;
      sp.scale.set(sc, sc, 1);
      sp.material.opacity = Math.pow(Math.sin(Math.PI * l), 1.3) * d.maxO * masterOpacity;
      sp.material.rotation = d.spin * l * 3 + t * 0.02 * d.spin;
    }

    /* motes */
    for (var mi2 = 0; mi2 < MOTES; mi2++) {
      var idx = mi2 * 3;
      mPos[idx + 1] += mSpeed[mi2] * dt * (0.7 + calm * 0.3);
      mPos[idx] = mBaseX[mi2] + Math.sin(t * 0.8 + mPhase[mi2]) * 0.06;
      mPos[idx + 2] = mBaseZ[mi2] + Math.cos(t * 0.7 + mPhase[mi2]) * 0.05;
      if (mPos[idx + 1] > 1.72) {
        mPos[idx + 1] = -0.06;
        mBaseX[mi2] = (Math.random() - 0.5) * 0.9;
        mBaseZ[mi2] = (Math.random() - 0.5) * 0.9;
      }
    }
    motePosAttr.needsUpdate = true;
    moteMat.uniforms.uTime.value = t;
    moteMat.uniforms.uOpacity.value = masterOpacity * 0.95;

    /* bokeh drift */
    for (var bi2 = 0; bi2 < bokeh.length; bi2++) {
      var bs = bokeh[bi2];
      var bd = bs.userData;
      bs.position.y = bd.baseY + Math.sin(t * bd.speed + bd.phase) * 0.14;
      bs.material.opacity = bd.baseO * (0.7 + 0.3 * Math.sin(t * bd.speed * 0.7 + bd.phase)) * (0.35 + 0.65 * vis);
    }

    /* camera parallax */
    camera.position.x = curX * 0.7;
    camera.position.y = 1.35 + curY * 0.5 - smoothP * 0.25;
    camera.position.z = DIST - smoothP * 0.7;
    camera.lookAt(LOOK);

    renderer.render(scene, camera);
  }

  renderer.render(scene, camera); // first paint + shader compile
  frame();
})();
