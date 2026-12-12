(() => {
  const items = [
    {"id": "fact-yellow", "name": "もびりん", "image": "mobby-touch/mobby-fact-man.webp"},
    {"id": "yami-purple", "name": "病みモビー", "image": "mobby-touch/mobby-yami.webp"},
    {"id": "gal", "name": "もびち", "image": "mobby-touch/mobby-gal.webp"},
    {"id": "yanki", "name": "もびやん", "image": "mobby-touch/mobby-yanki.webp"},
    {"id": "pote", "name": "ぽてもび", "image": "assets/mobby-guide/characters/pote-moby.webp"},
    {"id": "yura", "name": "もびゆら", "image": "assets/mobby-guide/characters/yura-moby.webp"},
    {"id": "reo", "name": "れおもび", "image": "assets/mobby-guide/characters/reo-moby.webp"},
    {"id": "mobibou", "name": "モビ坊", "image": "assets/mobby-guide/characters/mobibou-moby.webp"},
    {"id": "babu", "name": "ばぶもび", "image": "assets/mobby-guide/characters/babu-moby.webp"},
  ];
  const pullDrag = {
    slide: null,
    config: null,
    renderer: null,
    pointerId: null,
    active: false,
    moved: false,
    startX: 0,
    startY: 0,
    origin: { x: 0, y: 0 },
    lastAt: 0,
    eyeIndex: -1,
    eyeSector: 0,
    eyeStrong: false,
    mouthIndex: -1,
    frame: 0,
    returnTimer: 0,
    inputFrame: 0,
    pendingEvent: null
  };

  const PULL_EYE_DIRECTION_PAIRS = [
    [1, 5],
    [2, 6],
    [3, 7],
    [4, 8],
    [0, 1],
  ];
  const PULL_REACTION_EYE_SCALE = 1.5;
  const PULL_REACTION_MOUTH_SCALE = 1;
  const PULL_COARSE_POINTER = window.matchMedia('(pointer: coarse)').matches || (navigator.maxTouchPoints || 0) > 0;
  const PULL_MESH_DIVISIONS = PULL_COARSE_POINTER ? 11 : 17;
  const PULL_CANVAS_DPR_CAP = PULL_COARSE_POINTER ? 1.25 : 2;
  const PULL_SHARED_MOUTHS = Array.from({ length: 10 }, (_, index) => `mobby-touch/assets/mobiyan-mouth-${index + 1}.webp`);
  const PULL_GUIDE_MOUTHS = Array.from({ length: 10 }, (_, index) => `mobby-touch/assets/guide-mouth-${index + 1}.webp`);
  const PULL_MOBIYAN_MOUTH_MIX = PULL_SHARED_MOUTHS.map((mouth, index) => {
    const originalMouthIndices = new Set([0, 1, 2, 5, 6, 7]);
    return originalMouthIndices.has(index)
      ? `mobby-touch/assets/mobiyan-mouth-original-${index + 1}.webp`
      : mouth;
  });
  const PULL_YANKI_MOUTH_MIX = PULL_MOBIYAN_MOUTH_MIX.map((mouth, index) => (
    index === 6 ? 'mobby-touch/assets/mobiyan-mouth-yanki-7.webp' : mouth
  ));
  const pullExpressionAssets = (character, part, count) => (
    Array.from({ length: count }, (_, index) => `mobby-touch/assets/${character}-${part}-${index + 1}.webp`)
  );
  const PULL_STANDARD_MOUTH_PAIRS = [
    [0, 1],
    [2, 3],
    [4, 5],
    [6, 7],
    [8, 9],
  ];
  const PULL_DARK_GUIDE_MOUTH_PAIRS = [
    [0, 7],
    [2, 9],
    [4, 7],
    [6, 9],
    [8, 7],
  ];
  const PULL_CHARACTER_CONFIG = {
    "fact-yellow": {
      body: "mobby-touch/mobirin-noneye.webp",
      eyes: Array.from({ length: 9 }, (_, index) => `mobby-touch/assets/mobirin-eye-${index + 1}.webp`),
      mouths: PULL_SHARED_MOUTHS,
      sourceSize: 1254,
      frame: { x: 295, y: 280, width: 300, height: 270 },
      mouthFrame: { x: 490, y: 610, width: 255, height: 120 },
      rigidRegions: [
        { x: 0.635, y: 0.337, rx: 0.15, ry: 0.135 },
        { x: 0.36, y: 0.59, rx: 0.13, ry: 0.12 },
        { x: 0.632, y: 0.558, rx: 0.13, ry: 0.115 },
      ],
      defaultEye: 0,
      defaultMouth: 0,
      eyePairs: PULL_EYE_DIRECTION_PAIRS,
      mouthPairs: [
        [0, 1],
        [2, 3],
        [4, 5],
        [6, 7],
        [8, 9],
      ],
    },
    gal: {
      body: "mobby-touch/mobichi-noneye.webp",
      eyes: Array.from({ length: 9 }, (_, index) => `mobby-touch/assets/mobichi-eye-${index + 1}.webp`),
      mouths: PULL_SHARED_MOUTHS,
      sourceSize: 1254,
      frame: { x: 295, y: 270, width: 300, height: 270 },
      mouthFrame: { x: 560, y: 550, width: 110, height: 72 },
      rigidRegions: [
        { x: 0.636, y: 0.33, rx: 0.15, ry: 0.14 },
        { x: 0.355, y: 0.522, rx: 0.12, ry: 0.115 },
        { x: 0.576, y: 0.515, rx: 0.12, ry: 0.105 },
      ],
      defaultEye: 0,
      defaultMouth: 0,
      eyePairs: PULL_EYE_DIRECTION_PAIRS,
      mouthPairs: [
        [0, 1],
        [2, 3],
        [4, 5],
        [6, 7],
        [8, 9],
      ],
    },
    "yami-purple": {
      body: "mobby-touch/yami-noneye.webp",
      eyes: Array.from({ length: 9 }, (_, index) => `mobby-touch/assets/yami-eye-${index + 1}.webp`),
      mouths: PULL_MOBIYAN_MOUTH_MIX,
      sourceSize: 1254,
      frame: { x: 250, y: 380, width: 270, height: 180 },
      mouthFrame: { x: 490, y: 610, width: 255, height: 120 },
      rigidRegions: [
        { x: 0.634, y: 0.352, rx: 0.15, ry: 0.135 },
        { x: 0.352, y: 0.545, rx: 0.125, ry: 0.115 },
        { x: 0.585, y: 0.535, rx: 0.125, ry: 0.11 },
      ],
      defaultEye: 0,
      defaultMouth: 0,
      eyePairs: PULL_EYE_DIRECTION_PAIRS,
      mouthPairs: [
        [0, 1],
        [2, 3],
        [4, 5],
        [6, 7],
        [8, 9],
      ],
    },
    yanki: {
      body: "mobby-touch/mobiyan-noneye.webp",
      eyes: Array.from({ length: 9 }, (_, index) => `mobby-touch/assets/mobiyan-eye-${index + 1}.webp`),
      mouths: PULL_YANKI_MOUTH_MIX,
      sourceSize: 1254,
      frame: { x: 393, y: 499, width: 171, height: 100 },
      mouthFrame: { x: 490, y: 610, width: 255, height: 120 },
      rigidRegions: [
        { x: 0.652, y: 0.386, rx: 0.15, ry: 0.13 },
        { x: 0.401, y: 0.617, rx: 0.11, ry: 0.105 },
        { x: 0.617, y: 0.588, rx: 0.105, ry: 0.095 },
      ],
      defaultFrame: { x: 366, y: 465, width: 227, height: 166 },
      defaultEye: "mobby-touch/assets/mobiyan-eye-default.webp",
      defaultMouth: 0,
      reactionAlphaBox: [64, 22, 271, 124],
      eyePairs: [
        [1, 5],
        [6, 8],
        [2, 7],
        [0, 4],
        [5, 3],
      ],
      mouthPairs: [
        [0, 1],
        [2, 3],
        [4, 5],
        [6, 7],
        [8, 9],
      ],
    },
    // These five rest on their untouched source images so the original
    // eyes remain exact. Pulling swaps in transparent eye-free bodies and
    // the same reaction pipeline as the original four characters. Only
    // the cheek mesh stretches; lenses, buttons and costume details stay rigid.
    babu: {
      body: "mobby-touch/babu-noneye.webp",
      eyes: pullExpressionAssets('mobichi', 'eye', 9),
      mouths: PULL_GUIDE_MOUTHS,
      sourceSize: 1254,
      frame: { x: 379, y: 396, width: 227, height: 213 },
      useOriginalRestingImage: true,
      mouthFrame: { x: 558, y: 577, width: 150, height: 69 },
      clipOverlays: true,
      cheekRegions: [
        { x: 0.29, y: 0.49, rx: 0.19, ry: 0.18 },
        { x: 0.73, y: 0.49, rx: 0.19, ry: 0.18 },
      ],
      rigidRegions: [
        { x: 0.62, y: 0.37, rx: 0.16, ry: 0.15 },
        { x: 0.39, y: 0.37, rx: 0.13, ry: 0.13 },
        { x: 0.40, y: 0.64, rx: 0.12, ry: 0.13 },
        { x: 0.58, y: 0.65, rx: 0.18, ry: 0.14 },
      ],
      defaultEye: 0,
      defaultMouth: 0,
      eyePairs: PULL_EYE_DIRECTION_PAIRS,
      mouthPairs: PULL_STANDARD_MOUTH_PAIRS,
    },
    pote: {
      body: "mobby-touch/pote-noneye.webp",
      eyes: pullExpressionAssets('mobirin', 'eye', 9),
      mouths: PULL_GUIDE_MOUTHS,
      sourceSize: 1254,
      frame: { x: 416, y: 311, width: 199, height: 175 },
      useOriginalRestingImage: true,
      mouthFrame: { x: 564, y: 477, width: 150, height: 69 },
      clipOverlays: true,
      cheekRegions: [
        { x: 0.27, y: 0.45, rx: 0.2, ry: 0.18 },
        { x: 0.75, y: 0.45, rx: 0.2, ry: 0.18 },
      ],
      rigidRegions: [
        { x: 0.62, y: 0.32, rx: 0.16, ry: 0.15 },
        { x: 0.39, y: 0.34, rx: 0.13, ry: 0.13 },
        { x: 0.42, y: 0.48, rx: 0.13, ry: 0.12 },
        { x: 0.60, y: 0.49, rx: 0.16, ry: 0.12 },
      ],
      defaultEye: 0,
      defaultMouth: 0,
      eyePairs: PULL_EYE_DIRECTION_PAIRS,
      mouthPairs: PULL_STANDARD_MOUTH_PAIRS,
    },
    yura: {
      body: "mobby-touch/yura-noneye.webp",
      eyes: pullExpressionAssets('mobichi', 'eye', 9),
      mouths: PULL_GUIDE_MOUTHS,
      sourceSize: 1254,
      frame: { x: 400, y: 339, width: 195, height: 180 },
      useOriginalRestingImage: true,
      mouthFrame: { x: 558, y: 564, width: 150, height: 75 },
      clipOverlays: true,
      cheekRegions: [
        { x: 0.25, y: 0.5, rx: 0.2, ry: 0.2 },
        { x: 0.76, y: 0.5, rx: 0.2, ry: 0.2 },
      ],
      rigidRegions: [
        { x: 0.62, y: 0.35, rx: 0.16, ry: 0.15 },
        { x: 0.38, y: 0.37, rx: 0.13, ry: 0.13 },
        { x: 0.40, y: 0.61, rx: 0.13, ry: 0.13 },
        { x: 0.58, y: 0.62, rx: 0.15, ry: 0.13 },
      ],
      defaultEye: 0,
      defaultMouth: 0,
      eyePairs: PULL_EYE_DIRECTION_PAIRS,
      mouthPairs: PULL_DARK_GUIDE_MOUTH_PAIRS,
    },
    reo: {
      body: "mobby-touch/reo-noneye.webp",
      eyes: pullExpressionAssets('mobichi', 'eye', 9),
      mouths: PULL_GUIDE_MOUTHS,
      sourceSize: 1254,
      frame: { x: 348, y: 334, width: 252, height: 222 },
      useOriginalRestingImage: true,
      mouthFrame: { x: 558, y: 539, width: 150, height: 69 },
      clipOverlays: true,
      cheekRegions: [
        { x: 0.27, y: 0.49, rx: 0.2, ry: 0.18 },
        { x: 0.75, y: 0.49, rx: 0.2, ry: 0.18 },
      ],
      rigidRegions: [
        { x: 0.63, y: 0.35, rx: 0.17, ry: 0.15 },
        { x: 0.38, y: 0.36, rx: 0.13, ry: 0.13 },
        { x: 0.40, y: 0.62, rx: 0.14, ry: 0.14 },
        { x: 0.59, y: 0.65, rx: 0.16, ry: 0.14 },
      ],
      defaultEye: 0,
      defaultMouth: 0,
      eyePairs: PULL_EYE_DIRECTION_PAIRS,
      mouthPairs: PULL_STANDARD_MOUTH_PAIRS,
    },
    mobibou: {
      body: "mobby-touch/mobibou-noneye.webp",
      eyes: pullExpressionAssets('mobirin', 'eye', 9),
      mouths: PULL_GUIDE_MOUTHS,
      sourceSize: 1254,
      frame: { x: 326, y: 327, width: 280, height: 235 },
      useOriginalRestingImage: true,
      mouthFrame: { x: 558, y: 539, width: 150, height: 75 },
      clipOverlays: true,
      cheekRegions: [
        { x: 0.24, y: 0.51, rx: 0.2, ry: 0.2 },
        { x: 0.76, y: 0.51, rx: 0.2, ry: 0.2 },
      ],
      rigidRegions: [
        { x: 0.63, y: 0.36, rx: 0.17, ry: 0.15 },
        { x: 0.38, y: 0.38, rx: 0.13, ry: 0.13 },
        { x: 0.38, y: 0.63, rx: 0.15, ry: 0.14 },
        { x: 0.59, y: 0.65, rx: 0.18, ry: 0.15 },
      ],
      defaultEye: 0,
      defaultMouth: 0,
      eyePairs: PULL_EYE_DIRECTION_PAIRS,
      mouthPairs: PULL_DARK_GUIDE_MOUTH_PAIRS,
    },
  };

  const clampPull = (value, min, max) => Math.max(min, Math.min(max, value));

  function getPullParts(slide) {
    return slide?._pullParts || null;
  }

  function getPullGeometry(slide, config) {
    const width = Math.max(slide?.clientWidth || 1, 1);
    const height = Math.max(slide?.clientHeight || 1, 1);
    // Match the regular carousel viewer's `object-fit: contain` and
    // `object-position: center bottom` footprint.  Pull mode used to
    // shrink the replacement body to 82% of the slide width and lift it
    // above the floor, which made the character visibly smaller than the
    // normal carousel image.  The supplied body assets share the same
    // square canvas as the regular character images, so the contained
    // square is simply the smaller of the slide width and height.
    const spriteSize = Math.min(width, height);
    const imageLeft = (width - spriteSize) / 2;
    const imageTop = height - spriteSize;
    const scale = spriteSize / config.sourceSize;
    const floorY = height;
    const centerX = width / 2;
    const centerY = imageTop + spriteSize / 2;
    // The mesh moves cheek vertices by up to 36% of the sprite.  Give the
    // canvas a generous transparent gutter so those vertices are not
    // clipped at the canvas' own left/right/top/bottom edges.
    const canvasPadding = Math.max(24, spriteSize * 0.4);
    return {
      width,
      height,
      spriteSize,
      imageLeft,
      imageTop,
      scale,
      floorY,
      centerX,
      centerY,
      canvasPadding,
      canvasWidth: width + canvasPadding * 2,
      canvasHeight: height + canvasPadding * 2,
    };
  }

  const smoothPull = (value) => {
    const t = clampPull(value, 0, 1);
    return t * t * (3 - 2 * t);
  };

  function pullCheekInfluence(u, v, config) {
    const regions = config?.rigidRegions || [];
    let influence = 1;
    for (const region of regions) {
      const distance = Math.sqrt(((u - region.x) / region.rx) ** 2 + ((v - region.y) / region.ry) ** 2);
      influence = Math.min(influence, smoothPull((distance - 0.82) / 0.42));
    }
    return influence;
  }

  function isPullBodyPoint(u, v) {
    return ((u - 0.5) / 0.47) ** 6 + ((v - 0.48) / 0.49) ** 6 <= 1.14
      && u >= 0.02 && u <= 0.98 && v >= 0.01 && v <= 0.99;
  }

  const DEFAULT_PULL_CHEEKS = [
    { x: 0.205, y: 0.52, rx: 0.16, ry: 0.235 },
    { x: 0.795, y: 0.52, rx: 0.16, ry: 0.235 },
  ];

  function getPullCheekRegions(config, coarseInput = false) {
    if (config?.cheekRegions?.length) return config.cheekRegions;
    if (!coarseInput) return DEFAULT_PULL_CHEEKS;
    return DEFAULT_PULL_CHEEKS.map((region) => ({
      ...region,
      rx: 0.205,
      ry: 0.285,
    }));
  }

  function createPullRenderer(slide, config, body) {
    const canvas = document.createElement('canvas');
    canvas.className = 'hero-model-pull-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    slide.appendChild(canvas);
    const ctx = canvas.getContext('2d');
    const renderer = {
      slide,
      config,
      body,
      canvas,
      ctx,
      columns: PULL_MESH_DIVISIONS,
      rows: PULL_MESH_DIVISIONS,
      vertices: [],
      geometry: null,
      dpr: 1,
      frame: 0,
      lastAt: 0,
    };
    resizePullRenderer(renderer);
    body.addEventListener('load', () => {
      resizePullRenderer(renderer);
      renderPullMesh(renderer);
    });
    return renderer;
  }

  function resizePullRenderer(renderer) {
    if (!renderer?.canvas || !renderer.ctx) return;
    const geometry = getPullGeometry(renderer.slide, renderer.config);
    const dpr = Math.min(window.devicePixelRatio || 1, PULL_CANVAS_DPR_CAP);
    renderer.geometry = geometry;
    renderer.dpr = dpr;
    renderer.canvas.width = Math.max(1, Math.round(geometry.canvasWidth * dpr));
    renderer.canvas.height = Math.max(1, Math.round(geometry.canvasHeight * dpr));
    renderer.canvas.style.width = `${geometry.canvasWidth}px`;
    renderer.canvas.style.height = `${geometry.canvasHeight}px`;
    renderer.canvas.style.left = `${-geometry.canvasPadding}px`;
    renderer.canvas.style.top = `${-geometry.canvasPadding}px`;
    renderer.vertices = [];
    for (let row = 0; row <= renderer.rows; row += 1) {
      for (let column = 0; column <= renderer.columns; column += 1) {
        const u = column / renderer.columns;
        const v = row / renderer.rows;
        renderer.vertices.push({
          u,
          v,
          baseX: u * geometry.spriteSize,
          baseY: v * geometry.spriteSize,
          offsetX: 0,
          offsetY: 0,
          velocityX: 0,
          velocityY: 0,
          targetX: 0,
          targetY: 0,
        });
      }
    }
  }

  function drawPullTriangle(ctx, image, source, destination) {
    const [s0, s1, s2] = source;
    const [d0, d1, d2] = destination;
    const denominator = s0.x * (s1.y - s2.y) + s1.x * (s2.y - s0.y) + s2.x * (s0.y - s1.y);
    if (Math.abs(denominator) < 0.0001) return;
    const a = (d0.x * (s1.y - s2.y) + d1.x * (s2.y - s0.y) + d2.x * (s0.y - s1.y)) / denominator;
    const c = (d0.x * (s2.x - s1.x) + d1.x * (s0.x - s2.x) + d2.x * (s1.x - s0.x)) / denominator;
    const e = (d0.x * (s1.x * s2.y - s2.x * s1.y) + d1.x * (s2.x * s0.y - s0.x * s2.y) + d2.x * (s0.x * s1.y - s1.x * s0.y)) / denominator;
    const b = (d0.y * (s1.y - s2.y) + d1.y * (s2.y - s0.y) + d2.y * (s0.y - s1.y)) / denominator;
    const d = (d0.y * (s2.x - s1.x) + d1.y * (s0.x - s2.x) + d2.y * (s1.x - s0.x)) / denominator;
    const f = (d0.y * (s1.x * s2.y - s2.x * s1.y) + d1.y * (s2.x * s0.y - s0.x * s2.y) + d2.y * (s0.x * s1.y - s1.x * s0.y)) / denominator;
    const center = {
      x: (d0.x + d1.x + d2.x) / 3,
      y: (d0.y + d1.y + d2.y) / 3,
    };
    const expanded = [d0, d1, d2].map((point) => {
      const dx = point.x - center.x;
      const dy = point.y - center.y;
      const distance = Math.hypot(dx, dy) || 1;
      // Same 0.62px triangle expansion used by the touch canvas. It
      // closes antialiasing seams between neighboring mesh triangles.
      return {
        x: point.x + dx / distance * 0.62,
        y: point.y + dy / distance * 0.62,
      };
    });
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(expanded[0].x, expanded[0].y);
    ctx.lineTo(expanded[1].x, expanded[1].y);
    ctx.lineTo(expanded[2].x, expanded[2].y);
    ctx.closePath();
    ctx.clip();
    ctx.transform(a, b, c, d, e, f);
    ctx.drawImage(image, 0, 0);
    ctx.restore();
  }

  function renderPullMesh(renderer) {
    if (!renderer?.ctx || !renderer.geometry) return;
    const { ctx, geometry, dpr } = renderer;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, geometry.canvasWidth, geometry.canvasHeight);
    ctx.translate(geometry.canvasPadding, geometry.canvasPadding);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = PULL_COARSE_POINTER ? 'medium' : 'high';
    if (!renderer.body.complete || !renderer.body.naturalWidth) return;
    const sourcePoint = (vertex) => ({
      x: vertex.u * renderer.body.naturalWidth,
      y: vertex.v * renderer.body.naturalHeight,
    });
    const destinationPoint = (vertex) => ({
      x: geometry.imageLeft + vertex.baseX + vertex.offsetX,
      y: geometry.imageTop + vertex.baseY + vertex.offsetY,
    });
    for (let row = 0; row < renderer.rows; row += 1) {
      for (let column = 0; column < renderer.columns; column += 1) {
        const index = row * (renderer.columns + 1) + column;
        const topLeft = renderer.vertices[index];
        const topRight = renderer.vertices[index + 1];
        const bottomLeft = renderer.vertices[index + renderer.columns + 1];
        const bottomRight = renderer.vertices[index + renderer.columns + 2];
        drawPullTriangle(ctx, renderer.body,
          [sourcePoint(topLeft), sourcePoint(topRight), sourcePoint(bottomLeft)],
          [destinationPoint(topLeft), destinationPoint(topRight), destinationPoint(bottomLeft)]);
        drawPullTriangle(ctx, renderer.body,
          [sourcePoint(topRight), sourcePoint(bottomRight), sourcePoint(bottomLeft)],
          [destinationPoint(topRight), destinationPoint(bottomRight), destinationPoint(bottomLeft)]);
      }
    }
    // Redraw the rigid hardware from the untouched source. The mesh is
    // already anchored around these areas, and this final pass guarantees
    // that lenses and controller buttons stay perfectly round and crisp.
    for (const region of renderer.config.rigidRegions || []) {
      const rigidCore = 0.82;
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(
        geometry.imageLeft + region.x * geometry.spriteSize,
        geometry.imageTop + region.y * geometry.spriteSize,
        region.rx * geometry.spriteSize * rigidCore,
        region.ry * geometry.spriteSize * rigidCore,
        0,
        0,
        Math.PI * 2,
      );
      ctx.clip();
      ctx.drawImage(
        renderer.body,
        geometry.imageLeft,
        geometry.imageTop,
        geometry.spriteSize,
        geometry.spriteSize,
      );
      ctx.restore();
    }
  }

  function setPullMeshTarget(renderer, deltaX, deltaY) {
    if (!renderer?.geometry) return;
    const radius = renderer.geometry.spriteSize * 0.245;
    const maxDistance = renderer.geometry.spriteSize * 0.36;
    const magnitude = Math.hypot(deltaX, deltaY);
    const scale = magnitude > maxDistance ? maxDistance / magnitude : 1;
    const offsetX = deltaX * scale;
    const offsetY = deltaY * scale;
    for (const vertex of renderer.vertices) {
      const near = smoothPull(1 - Math.hypot(vertex.baseX - pullDrag.origin.x, vertex.baseY - pullDrag.origin.y) / radius);
      const cheek = isPullBodyPoint(vertex.u, vertex.v)
        ? pullCheekInfluence(vertex.u, vertex.v, renderer.config)
        : 0;
      vertex.targetX = offsetX * near * cheek;
      vertex.targetY = offsetY * near * cheek;
    }
  }

  function resetPullMesh(renderer) {
    if (!renderer) return;
    for (const vertex of renderer.vertices) {
      vertex.targetX = 0;
      vertex.targetY = 0;
    }
  }

  function startPullMeshAnimation(renderer) {
    if (!renderer || renderer.frame) return;
    renderer.lastAt = performance.now();
    const tick = (now) => {
      const delta = Math.min((now - renderer.lastAt) / 1000, 0.034);
      renderer.lastAt = now;
      const subSteps = PULL_COARSE_POINTER ? 1 : Math.max(1, Math.ceil(delta / (1 / 120)));
      const step = delta / subSteps;
      let settling = false;
      for (let sub = 0; sub < subSteps; sub += 1) {
        const damping = Math.exp(-step * 10.2);
        for (const vertex of renderer.vertices) {
          vertex.velocityX += (vertex.targetX - vertex.offsetX) * 118 * step;
          vertex.velocityY += (vertex.targetY - vertex.offsetY) * 118 * step;
          vertex.velocityX *= damping;
          vertex.velocityY *= damping;
          vertex.offsetX += vertex.velocityX * step;
          vertex.offsetY += vertex.velocityY * step;
          if (Math.abs(vertex.offsetX - vertex.targetX) > 0.06 || Math.abs(vertex.offsetY - vertex.targetY) > 0.06) settling = true;
        }
      }
      renderPullMesh(renderer);
      if (settling || pullDrag.active && pullDrag.renderer === renderer) {
        renderer.frame = requestAnimationFrame(tick);
      } else {
        renderer.frame = 0;
      }
    };
    renderer.frame = requestAnimationFrame(tick);
  }

  function layoutPullParts(slide) {
    const parts = getPullParts(slide);
    if (!parts) return;
    const geometry = getPullGeometry(slide, parts.config);
    const frame = parts.isDefault
      ? (parts.config.defaultFrame || parts.config.frame)
      : parts.config.frame;
    const body = parts.body;
    const eye = parts.eye;
    const mouth = parts.mouth;
    body.style.width = `${geometry.spriteSize}px`;
    body.style.height = `${geometry.spriteSize}px`;
    body.style.left = `${geometry.imageLeft}px`;
    body.style.top = `${geometry.imageTop}px`;
    if (eye && !parts.isDefault && parts.config.reactionAlphaBox) {
      const [boxX, boxY, boxWidth, boxHeight] = parts.config.reactionAlphaBox;
      const baseTargetWidth = frame.width * geometry.scale;
      const baseTargetHeight = frame.height * geometry.scale;
      const targetCenterX = geometry.imageLeft + frame.x * geometry.scale + baseTargetWidth / 2;
      const targetCenterY = geometry.imageTop + frame.y * geometry.scale + baseTargetHeight / 2;
      const targetWidth = baseTargetWidth * PULL_REACTION_EYE_SCALE;
      const targetHeight = baseTargetHeight * PULL_REACTION_EYE_SCALE;
      const outerWidth = targetWidth * 400 / boxWidth;
      const outerHeight = targetHeight * 170 / boxHeight;
      eye.style.width = `${outerWidth}px`;
      eye.style.height = `${outerHeight}px`;
      eye.style.left = `${targetCenterX - outerWidth * (boxX + boxWidth / 2) / 400}px`;
      const reactionEyeLift = parts.eyeIndex > 0 ? 4 : 0;
      eye.style.top = `${targetCenterY - outerHeight * (boxY + boxHeight / 2) / 170 - reactionEyeLift}px`;
    } else if (eye) {
      eye.style.width = `${frame.width * geometry.scale}px`;
      eye.style.height = `${frame.height * geometry.scale}px`;
      eye.style.left = `${geometry.imageLeft + frame.x * geometry.scale}px`;
      eye.style.top = `${geometry.imageTop + frame.y * geometry.scale}px`;
    }
    if (mouth) {
      const mouthFrame = parts.config.mouthFrame || { x: 0, y: 0, width: 220, height: 100 };
      const mouthScale = geometry.scale * PULL_REACTION_MOUTH_SCALE;
      mouth.style.width = `${mouthFrame.width * mouthScale}px`;
      mouth.style.height = `${mouthFrame.height * mouthScale}px`;
      mouth.style.left = `${geometry.imageLeft + mouthFrame.x * geometry.scale}px`;
      mouth.style.top = `${geometry.imageTop + mouthFrame.y * geometry.scale}px`;
    }
  }

  function isPullCheekPoint(event, slide, config) {
    if (!slide || !config) return false;
    const rect = slide.getBoundingClientRect();
    const geometry = getPullGeometry(slide, config);
    const u = (event.clientX - rect.left - geometry.imageLeft) / geometry.spriteSize;
    const v = (event.clientY - rect.top - geometry.imageTop) / geometry.spriteSize;
    const body = isPullBodyPoint(u, v);
    const coarseInput = event.pointerType === 'touch' || event.pointerType === 'pen';
    const cheekRegions = getPullCheekRegions(config, coarseInput);
    const cheek = cheekRegions.some((region) => (
      ((u - region.x) / region.rx) ** 2 + ((v - region.y) / region.ry) ** 2 <= 1
    ));
    return body && cheek;
  }

  function isPullCharacterPoint(event, slide, config) {
    if (!slide || !config) return false;
    const rect = slide.getBoundingClientRect();
    const geometry = getPullGeometry(slide, config);
    const u = (event.clientX - rect.left - geometry.imageLeft) / geometry.spriteSize;
    const v = (event.clientY - rect.top - geometry.imageTop) / geometry.spriteSize;
    return isPullBodyPoint(u, v);
  }

  function getPullSpritePoint(event, slide, config) {
    const rect = slide.getBoundingClientRect();
    const geometry = getPullGeometry(slide, config);
    return {
      x: event.clientX - rect.left - geometry.imageLeft,
      y: event.clientY - rect.top - geometry.imageTop,
    };
  }

  function selectPullEye(deltaX, deltaY, width) {
    const magnitude = Math.hypot(deltaX, deltaY);
    const angle = Math.atan2(deltaY, deltaX);
    const fullTurn = Math.PI * 2;
    const pairs = pullDrag.config?.eyePairs || PULL_EYE_DIRECTION_PAIRS;
    const sectorSize = fullTurn / pairs.length;
    const normalized = (angle + fullTurn + sectorSize / 2) % fullTurn;
    const candidateSector = Math.floor(normalized / sectorSize) % pairs.length;
    const currentCenter = pullDrag.eyeSector * sectorSize;
    const distanceFromCurrent = Math.abs(Math.atan2(
      Math.sin(angle - currentCenter),
      Math.cos(angle - currentCenter),
    ));
    if (magnitude >= 12 && distanceFromCurrent > sectorSize / 2 + Math.PI / 18) {
      pullDrag.eyeSector = candidateSector;
    }
    const strongOn = Math.max(70, width * 0.16);
    const strongOff = Math.max(52, width * 0.12);
    if (!pullDrag.eyeStrong && magnitude >= strongOn) pullDrag.eyeStrong = true;
    if (pullDrag.eyeStrong && magnitude <= strongOff) pullDrag.eyeStrong = false;
    return pairs[pullDrag.eyeSector][pullDrag.eyeStrong ? 1 : 0];
  }

  function selectPullMouth() {
    const pairs = pullDrag.config?.mouthPairs;
    if (!pairs?.length) return -1;
    const pair = pairs[pullDrag.eyeSector] || pairs[0];
    return pair[pullDrag.eyeStrong ? 1 : 0] ?? pair[0] ?? -1;
  }

  function setPullTransform(slide, x, y, scaleX = 1, scaleY = 1, rotation = 0) {
    if (!slide) return;
    slide.style.setProperty('--hero-pull-x', `${x}px`);
    slide.style.setProperty('--hero-pull-y', `${y}px`);
    slide.style.setProperty('--hero-pull-scale-x', `${scaleX}`);
    slide.style.setProperty('--hero-pull-scale-y', `${scaleY}`);
    slide.style.setProperty('--hero-pull-rotation', `${rotation}deg`);
  }

  function resetPullTransform(slide) {
    if (!slide) return;
    slide.style.removeProperty('--hero-pull-x');
    slide.style.removeProperty('--hero-pull-y');
    slide.style.removeProperty('--hero-pull-scale-x');
    slide.style.removeProperty('--hero-pull-scale-y');
    slide.style.removeProperty('--hero-pull-rotation');
    slide.classList.remove('is-hero-pulling', 'is-pull-reaction');
  }

  function stopPullAnimation() {
    if (pullDrag.inputFrame) {
      cancelAnimationFrame(pullDrag.inputFrame);
      pullDrag.inputFrame = 0;
    }
    pullDrag.pendingEvent = null;
    if (pullDrag.frame) {
      cancelAnimationFrame(pullDrag.frame);
      pullDrag.frame = 0;
    }
    if (pullDrag.renderer?.frame) {
      cancelAnimationFrame(pullDrag.renderer.frame);
      pullDrag.renderer.frame = 0;
    }
    if (pullDrag.returnTimer) {
      clearTimeout(pullDrag.returnTimer);
      pullDrag.returnTimer = 0;
    }
  }

  function restorePullDrag() {
    stopPullAnimation();
    const slide = pullDrag.slide;
    if (slide) resetPullTransform(slide);
    const parts = getPullParts(slide);
    if (parts) {
      parts.isDefault = true;
      parts.eyeIndex = -1;
      parts.mouthIndex = -1;
    }
    const renderer = pullDrag.renderer || getPullParts(slide)?.renderer;
    if (renderer) {
      resetPullMesh(renderer);
      renderPullMesh(renderer);
    }
    pullDrag.slide = null;
    pullDrag.config = null;
    pullDrag.renderer = null;
    pullDrag.pointerId = null;
    pullDrag.active = false;
    pullDrag.moved = false;
    pullDrag.eyeIndex = -1;
    pullDrag.eyeSector = 0;
    pullDrag.eyeStrong = false;
    pullDrag.mouthIndex = -1;
  }

  function beginPullDrag(event, slide) {
    stopPullAnimation();
    const parts = getPullParts(slide);
    const config = parts?.config || null;
    if (config && !isPullCheekPoint(event, slide, config)) return false;
    const renderer = parts?.renderer || null;
    pullDrag.slide = slide;
    pullDrag.config = config;
    pullDrag.renderer = renderer;
    pullDrag.pointerId = event.pointerId;
    pullDrag.active = true;
    pullDrag.moved = false;
    pullDrag.startX = event.clientX;
    pullDrag.startY = event.clientY;
    pullDrag.eyeIndex = -1;
    pullDrag.eyeSector = 0;
    pullDrag.eyeStrong = false;
    pullDrag.mouthIndex = -1;
    pullDrag.lastAt = performance.now();
    if (renderer) {
      resizePullRenderer(renderer);
      pullDrag.origin = getPullSpritePoint(event, slide, config);
      resetPullMesh(renderer);
      renderPullMesh(renderer);
    }
    if (parts) {
      parts.isDefault = true;
      parts.eyeIndex = -1;
      parts.mouthIndex = -1;
      slide.classList.add('is-pull-ready');
      if (parts.eye && config.eyes?.length) {
        parts.eye.src = config.defaultEye || config.eyes[config.defaultEye || 0];
      }
      if (parts.mouth && config.mouths) {
        parts.mouth.src = config.mouths[config.defaultMouth || 0];
      }
      layoutPullParts(slide);
    }
    setPullTransform(slide, 0, 0, 1, 1, 0);
    slide.classList.add('is-hero-pulling');
    if (carousel.setPointerCapture) carousel.setPointerCapture(event.pointerId);
    event.preventDefault();
    return true;
  }

  function applyPullDragUpdate(event) {
    if (!pullDrag.active || pullDrag.pointerId !== event.pointerId) return;
    const dx = event.clientX - pullDrag.startX;
    const dy = event.clientY - pullDrag.startY;
    const distance = Math.hypot(dx, dy);
    pullDrag.moved = pullDrag.moved || distance >= 4;
    const parts = getPullParts(pullDrag.slide);
    if (pullDrag.renderer) {
      setPullMeshTarget(pullDrag.renderer, dx, dy);
      startPullMeshAnimation(pullDrag.renderer);
    }
    if (parts && pullDrag.moved) {
      const nextEyeIndex = parts.eye
        ? selectPullEye(dx, dy, Math.max(pullDrag.slide.clientWidth, 1))
        : -1;
      const nextMouthIndex = parts.mouth ? selectPullMouth() : -1;
      if (nextEyeIndex !== pullDrag.eyeIndex || nextMouthIndex !== pullDrag.mouthIndex) {
        pullDrag.eyeIndex = nextEyeIndex;
        pullDrag.mouthIndex = nextMouthIndex;
        parts.eyeIndex = nextEyeIndex;
        parts.mouthIndex = nextMouthIndex;
        if (parts.eye && pullDrag.config.eyes?.[nextEyeIndex]) {
          parts.isDefault = false;
          parts.eye.src = pullDrag.config.eyes[nextEyeIndex];
        }
        if (parts.mouth && pullDrag.config.mouths && nextMouthIndex >= 0) {
          parts.isDefault = false;
          parts.mouth.src = pullDrag.config.mouths[nextMouthIndex];
        }
        if (parts.eye || parts.mouth) {
          pullDrag.slide.classList.add('is-pull-reaction');
          layoutPullParts(pullDrag.slide);
        }
      }
    }
    // The touch canvas keeps its centre in place and stretches around the
    // grabbed cheek.  The carousel uses a restrained equivalent so the
    // character does not fly away while still visibly following the pull.
    const pullX = pullDrag.renderer ? 0 : (parts ? clampPull(dx * 0.28, -72, 72) : clampPull(dx * 0.82, -150, 150));
    const pullY = pullDrag.renderer ? 0 : (parts ? clampPull(dy * 0.22, -52, 52) : clampPull(dy * 0.62, -105, 105));
    const horizontalStretch = pullDrag.renderer ? 0 : Math.min(parts ? 0.18 : 0.3, Math.abs(dx) / (parts ? 820 : 520));
    const verticalStretch = pullDrag.renderer ? 0 : Math.min(parts ? 0.14 : 0.24, Math.abs(dy) / (parts ? 860 : 560));
    const scaleX = 1 + horizontalStretch - verticalStretch * 0.22;
    const scaleY = 1 + verticalStretch - horizontalStretch * 0.18;
    const rotation = pullDrag.renderer ? 0 : clampPull(dx * (parts ? 0.022 : 0.055), parts ? -4 : -9, parts ? 4 : 9);
    setPullTransform(pullDrag.slide, pullX, pullY, scaleX, scaleY, rotation);
  }

  function flushPullInput() {
    if (pullDrag.inputFrame) {
      cancelAnimationFrame(pullDrag.inputFrame);
      pullDrag.inputFrame = 0;
    }
    const pendingEvent = pullDrag.pendingEvent;
    pullDrag.pendingEvent = null;
    if (pendingEvent && pullDrag.active && pullDrag.pointerId === pendingEvent.pointerId) {
      applyPullDragUpdate(pendingEvent);
    }
  }

  function updatePullDrag(event) {
    if (!pullDrag.active || pullDrag.pointerId !== event.pointerId) return;
    if (!PULL_COARSE_POINTER) {
      applyPullDragUpdate(event);
      event.preventDefault();
      return;
    }
    pullDrag.pendingEvent = {
      pointerId: event.pointerId,
      clientX: event.clientX,
      clientY: event.clientY,
    };
    if (!pullDrag.inputFrame) {
      pullDrag.inputFrame = requestAnimationFrame(() => {
        pullDrag.inputFrame = 0;
        const pendingEvent = pullDrag.pendingEvent;
        pullDrag.pendingEvent = null;
        if (pendingEvent && pullDrag.active && pullDrag.pointerId === pendingEvent.pointerId) {
          applyPullDragUpdate(pendingEvent);
        }
      });
    }
    event.preventDefault();
  }

  function finishPullDrag(event) {
    if (!pullDrag.active) return false;
    if (PULL_COARSE_POINTER) flushPullInput();
    const slide = pullDrag.slide;
    const moved = pullDrag.moved;
    const parts = getPullParts(slide);
    pullDrag.active = false;
    pullDrag.pointerId = null;
    if (event?.pointerId != null && carousel.releasePointerCapture && carousel.hasPointerCapture?.(event.pointerId)) {
      carousel.releasePointerCapture(event.pointerId);
    }
    if (!slide || !moved) {
      restorePullDrag();
      return true;
    }
    setPullTransform(slide, 0, 0, 1, 1, 0);
    if (pullDrag.renderer) {
      resetPullMesh(pullDrag.renderer);
      startPullMeshAnimation(pullDrag.renderer);
    }
    slide.classList.remove('is-hero-pulling');
    if (parts) {
      slide.classList.add('is-pull-reaction');
      parts.isDefault = false;
      layoutPullParts(slide);
    }
    pullDrag.returnTimer = setTimeout(() => {
      if (parts) {
        parts.isDefault = true;
        parts.eyeIndex = -1;
        parts.mouthIndex = -1;
        if (parts.eye && parts.config.eyes?.length) {
          parts.eye.src = parts.config.defaultEye || parts.config.eyes[parts.config.defaultEye || 0];
        }
        if (parts.mouth && parts.config.mouths) {
          parts.mouth.src = parts.config.mouths[parts.config.defaultMouth || 0];
        }
        slide.classList.remove('is-pull-reaction');
        layoutPullParts(slide);
      }
      restorePullDrag();
    }, 550);
    return true;
  }

  function cancelPullDrag(event) {
    if (!pullDrag.active) return false;
    if (event?.pointerId != null && carousel.releasePointerCapture && carousel.hasPointerCapture?.(event.pointerId)) {
      carousel.releasePointerCapture(event.pointerId);
    }
    restorePullDrag();
    return true;
  }
  // Reuse a single active expression mesh. Neighbours only need a still image.
  const carousel = document.getElementById('heroModelCarousel');
  const name = document.getElementById('heroCharacterName');
  const hint = document.getElementById('hint');
  let current = 0;
  let gesture;
  const slides = items.map(item => {
    const slide = document.createElement('div');
    slide.className = 'hero-model-slide';
    const img = new Image();
    img.alt = item.name;
    img.className = 'hero-model-viewer';
    img.draggable = false;
    slide.append(img);
    return slide;
  });
  carousel.replaceChildren(...slides);

  function preparePull(slide, item) {
    const pullConfig = PULL_CHARACTER_CONFIG[item?.id];
    if (!pullConfig) return;
    slide.classList.toggle('has-clipped-overlays', Boolean(pullConfig.clipOverlays));

    const body = document.createElement('img');
    body.className = 'hero-model-pull-body';
    body.alt = '';
    body.fetchPriority = 'low';
      body.src = pullConfig.body;
    const eye = pullConfig.eyes?.length || pullConfig.defaultEye
      ? document.createElement('img')
      : null;
    if (eye) {
      eye.className = 'hero-model-pull-eye';
      eye.alt = '';
      eye.src = pullConfig.defaultEye || pullConfig.eyes[pullConfig.defaultEye || 0];
    }
    const mouth = pullConfig.mouths ? document.createElement('img') : null;
    if (mouth) {
      mouth.className = 'hero-model-pull-mouth';
      mouth.alt = '';
      mouth.src = pullConfig.mouths[pullConfig.defaultMouth || 0];
      slide.append(body, ...(eye ? [eye] : []), mouth);
    } else {
      slide.append(body, ...(eye ? [eye] : []));
    }
    const renderer = createPullRenderer(slide, pullConfig, body);
    slide._pullParts = {
      config: pullConfig,
      body,
      eye,
      mouth,
      renderer,
      isDefault: true,
      enabled: false,
      eyeIndex: -1,
      mouthIndex: -1,
    };
    body.addEventListener('load', () => layoutPullParts(slide), { once: false });
    eye?.addEventListener('load', () => layoutPullParts(slide), { once: false });
    mouth?.addEventListener('load', () => layoutPullParts(slide), { once: false });

  }

  function change(step) {
    if (pullDrag.slide) restorePullDrag();
    gesture = null;
    current = (current + step + items.length) % items.length;
    name.textContent = items[current].name;
    slides.forEach((slide, i) => {
      let delta = (i - current + items.length) % items.length;
      if (delta > items.length / 2) delta -= items.length;
      const distance = Math.abs(delta);
      slide.setAttribute('aria-hidden', String(distance !== 0));
      slide.dataset.position = delta === 0 ? 'center' : delta < 0 ? 'left' : 'right';
      slide.classList.toggle('offstage', distance > 1);
      if (distance <= 1 && !slide.firstChild.hasAttribute('src')) slide.firstChild.src = items[i].image;
      if (slide._pullParts && distance) {
        while (slide.childElementCount > 1) slide.lastChild.remove();
        slide._pullParts = null;
      }
    });
    // Load the high resolution mesh only for the settled character.
    const active = slides[current];
    clearTimeout(change.timer);
    change.timer = setTimeout(() => {
      if (!active._pullParts) preparePull(active, items[current]);
    }, step ? 400 : 200);
  }

  window.addEventListener('resize', () => {
    const slide = slides[current];
    const parts = getPullParts(slide);
    if (!parts) return;
    layoutPullParts(slide);
    resizePullRenderer(parts.renderer);
    renderPullMesh(parts.renderer);
  }, { passive: true });

  document.getElementById('next').addEventListener('click', () => change(1));
  document.getElementById('prev').addEventListener('click', () => change(-1));
  document.querySelector('.cast').addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft') change(-1);
    if (event.key === 'ArrowRight') change(1);
  });

  carousel.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    const slide = slides[current];
    const parts = getPullParts(slide);
    if (slide.contains(event.target) && parts?.body.naturalWidth && parts.eye?.naturalWidth && beginPullDrag(event, slide)) {
      hint.style.visibility = 'hidden';
      return;
    }
    const side = event.target.closest('.hero-model-slide')?.dataset.position;
    gesture = { id: event.pointerId, x: event.clientX, y: event.clientY, side };
    carousel.setPointerCapture(event.pointerId);
  });
  carousel.addEventListener('pointermove', event => {
    if (pullDrag.active) updatePullDrag(event);
  });
  carousel.addEventListener('pointerup', event => {
    if (event.pointerId === pullDrag.pointerId) return finishPullDrag(event);
    if (gesture?.id !== event.pointerId) return;
    const {x,y,side} = gesture;
    gesture = null;
    const dx = event.clientX - x;
    const dy = event.clientY - y;
    if (Math.abs(dx) > Math.max(25, Math.abs(dy))) change(dx > 0 ? -1 : 1);
    else if (Math.hypot(dx,dy) < 10 && (side === 'left' || side === 'right')) change(side === 'left' ? -1 : 1);
  });
  carousel.addEventListener('pointercancel', event => {
    if (gesture?.id === event.pointerId) gesture = null;
    if (event.pointerId === pullDrag.pointerId) cancelPullDrag(event);
  });
  change(0);

})();
