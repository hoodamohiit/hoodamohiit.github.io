(() => {
  const canvas = document.querySelector('.brand canvas');
  if (!canvas) return;

  const context = canvas.getContext('2d');
  if (!context) return;

  const width = canvas.width;
  const height = canvas.height;
  const pixelRatio = Math.min(window.devicePixelRatio || 1, 3);
  canvas.width = Math.round(width * pixelRatio);
  canvas.height = Math.round(height * pixelRatio);
  context.scale(canvas.width / width, canvas.height / height);

  const turn = 2 * Math.PI;
  const lengthSteps = 40;
  const ringSteps = 16;
  const vertices = [];
  const faces = [];

  // Classical Klein bottle immersion described at https://www.ams.org/notices/201208/rtx120801076p.pdf#page=5.
  for (let i = 0; i <= lengthSteps; i++) {
    const u = (i / lengthSteps) * turn;
    const cosU = Math.cos(u);
    const sinU = Math.sin(u);
    const radius = 4 - 2 * cosU;

    for (let j = 0; j < ringSteps; j++) {
      const v = (j / ringSteps) * turn;
      const ringX = radius * Math.cos(v);
      vertices.push({
        x: 6 * cosU * (1 + sinU) + (u < Math.PI ? cosU * ringX : -ringX),
        y: 16 * sinU + (u < Math.PI ? sinU * ringX : 0),
        z: radius * Math.sin(v),
        screen: { x: 0, y: 0, z: 0 },
      });
    }
  }

  for (let i = 0; i < lengthSteps; i++) {
    for (let j = 0; j < ringSteps; j++) {
      const next = (j + 1) % ringSteps;
      faces.push({
        a: vertices[i * ringSteps + j].screen,
        b: vertices[(i + 1) * ringSteps + j].screen,
        c: vertices[(i + 1) * ringSteps + next].screen,
        d: vertices[i * ringSteps + next].screen,
        depth: 0,
      });
    }
  }

  const minY = Math.min(...vertices.map(vertex => vertex.y));
  const maxY = Math.max(...vertices.map(vertex => vertex.y));
  const centerY = (minY + maxY) / 2;
  const scale = (height - 11) / (maxY - minY + 2);

  function draw(phase) {
    const angle = phase - 0.46;
    const tilt = -0.17 - 0.10 * Math.sin(phase);
    const cosAngle = Math.cos(angle);
    const sinAngle = Math.sin(angle);
    const cosTilt = Math.cos(tilt);
    const sinTilt = Math.sin(tilt);

    for (const vertex of vertices) {
      const depth = -vertex.x * sinAngle + vertex.z * cosAngle;
      const y = vertex.y - centerY;
      vertex.screen.x = vertex.x * cosAngle + vertex.z * sinAngle;
      vertex.screen.y = y * cosTilt - depth * sinTilt;
      vertex.screen.z = y * sinTilt + depth * cosTilt;
    }

    for (const face of faces) {
      const { a, b, c, d } = face;
      face.depth = (a.z + b.z + c.z + d.z) / 4;
    }
    faces.sort((left, right) => left.depth - right.depth);

    context.clearRect(0, 0, width, height);
    context.save();
    context.translate(width / 2, height / 2);
    context.scale(scale, scale);
    context.lineWidth = 0.2;
    context.lineJoin = 'round';
    context.strokeStyle = 'rgb(0 0 0 / 65%)';

    for (const { a, b, c, d } of faces) {
      context.beginPath();
      context.moveTo(a.x, a.y);
      context.lineTo(b.x, b.y);
      context.lineTo(c.x, c.y);
      context.lineTo(d.x, d.y);
      context.closePath();
      context.stroke();
    }

    context.restore();
  }

  const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
  let frame;
  let epoch;
  let lastDraw;

  function animate(now) {
    epoch ??= now;
    if (lastDraw === undefined || now - lastDraw >= 1000 / 30) {
      draw((((now - epoch) % 14000) / 14000) * turn);
      lastDraw = now;
    }
    frame = requestAnimationFrame(animate);
  }

  function updateMotion() {
    cancelAnimationFrame(frame);
    epoch = undefined;
    lastDraw = undefined;
    if (motionPreference.matches) {
      draw(0);
    } else {
      frame = requestAnimationFrame(animate);
    }
  }

  draw(0);
  canvas.closest('.brand').classList.add('brand-rendered');
  motionPreference.addEventListener('change', updateMotion);
  updateMotion();
})();
