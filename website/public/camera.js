const PALETTE = ['#71503a', '#a16b47', '#cf9560', '#e7aa64', '#f9cc7c'];

function makePointCloud() {
  let seed = 127;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  const points = [];
  for (let index = 0; index < 2800; index++) {
    const z = random() * 27 - 8;
    const y = random() * 9 - 2.6;
    const side = index % 2 ? 1 : -1;
    const x = side * (4.7 + Math.sin(z * .45) * .75 + Math.cos(y * 1.1 + z) * .33 + random() * 1.55);
    points.push({ x, y, z, color: index % 3 });
  }
  for (let index = 0; index < 1200; index++) {
    const angle = random() * Math.PI * 2;
    const radius = 2.62 + random() * .28;
    points.push({ x: Math.cos(angle) * radius, y: Math.sin(angle) * radius + .26, z: 8 + random() * .55, color: 2 + index % 3 });
  }
  for (let index = 0; index < 1050; index++) {
    const x = random() * 12 - 6;
    const z = random() * 26 - 8;
    points.push({ x, y: -2.57 + Math.sin(x + z) * .12 + random() * .14, z, color: index % 3 });
  }
  return points;
}

function pathPoint(t) {
  return { x: -3.2 + t * 5.7, y: -.9 + Math.sin(t * Math.PI) * .8, z: -5.8 + t * 7.6 };
}

const cloud = makePointCloud();
const path = Array.from({ length: 41 }, (_, index) => pathPoint(index / 40));

window.mountUltraPrompterCamera = function (root, { downloadJson, setPlaybackButton }) {
  const canvas = root.querySelector('#environment-view');
  const position = root.querySelector('#camera-position');
  const readout = root.querySelector('#camera-readout');
  const play = root.querySelector('#play-camera');
  const context = canvas.getContext('2d');
  if (!context) {
    canvas.replaceWith('Camera preview requires Canvas support. You can still export the sample path.');
    position.disabled = true;
    play.disabled = true;
  }

  let animation = 0;
  let startedAt;
  let startPosition = 0;

  function draw() {
    if (!context) return;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    const density = Math.min(window.devicePixelRatio || 1, 2);
    const pixelWidth = Math.round(width * density);
    const pixelHeight = Math.round(height * density);
    if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
    if (canvas.height !== pixelHeight) canvas.height = pixelHeight;
    context.setTransform(density, 0, 0, density, 0, 0);
    const t = Number(position.value) / 100;
    const current = pathPoint(t);
    const orbit = .62 - 1.12 * t;
    const cos = Math.cos(orbit);
    const sin = Math.sin(orbit);
    const sky = context.createRadialGradient(width * .55, height * .38, 0, width * .55, height * .38, Math.max(width, 1) * .64);
    sky.addColorStop(0, '#231d22');
    sky.addColorStop(1, '#101319');
    context.fillStyle = sky;
    context.fillRect(0, 0, width, height);

    function project(point) {
      const localZ = point.z - 3.2;
      const x = point.x * cos - localZ * sin;
      const depth = point.x * sin + localZ * cos + 17;
      const scale = Math.min(width * .94, height * 2.4) / Math.max(depth, 1);
      return { x: width / 2 + x * scale, y: height * .48 + (-point.y + .24 * localZ) * scale, depth, scale };
    }

    for (const point of cloud) {
      const projected = project(point);
      if (projected.depth < 3 || projected.x < -2 || projected.x > width + 2 || projected.y < -2 || projected.y > height + 2) continue;
      const size = Math.min(2.4, Math.max(.55, projected.scale * .045));
      context.globalAlpha = projected.depth > 18 ? .46 : .74;
      context.fillStyle = PALETTE[point.color];
      context.fillRect(projected.x, projected.y, size, size);
    }

    context.globalAlpha = .9;
    context.beginPath();
    path.forEach((point, index) => {
      const projected = project(point);
      if (index === 0) context.moveTo(projected.x, projected.y);
      else context.lineTo(projected.x, projected.y);
    });
    context.strokeStyle = '#00aeef';
    context.lineWidth = 2;
    context.stroke();

    const marker = project(current);
    context.globalAlpha = 1;
    context.fillStyle = '#fff200';
    context.beginPath();
    context.arc(marker.x, marker.y, 4.5, 0, Math.PI * 2);
    context.fill();
    context.font = '12px monospace';
    context.fillText('CAM', Math.min(marker.x + 9, width - 25), marker.y - 7);
  }

  function update() {
    readout.value = `${position.value}%`;
    position.setAttribute('aria-valuetext', `${position.value}% along the camera path`);
    draw();
  }

  function pause() {
    cancelAnimationFrame(animation);
    animation = 0;
    startedAt = undefined;
    setPlaybackButton(play, false, 'camera path');
  }

  function tick(now) {
    startedAt ??= now;
    position.value = String(Math.min(100, Math.floor(startPosition + (now - startedAt) / 60)));
    update();
    if (Number(position.value) < 100) animation = requestAnimationFrame(tick);
    else pause();
  }

  play.addEventListener('click', () => {
    if (animation) {
      pause();
      return;
    }
    startPosition = Number(position.value) === 100 ? 0 : Number(position.value);
    setPlaybackButton(play, true, 'camera path');
    animation = requestAnimationFrame(tick);
  });
  position.addEventListener('input', () => {
    if (animation) pause();
    update();
  });
  root.querySelector('#export-camera').addEventListener('click', () => {
    downloadJson('ion-drift-camera-path.json', {
      preview: true,
      scene: 'Basalt Gate',
      durationSeconds: 6,
      keyframes: path.map(({ x, y, z }, index) => ({
        timeSeconds: index * 6 / (path.length - 1),
        position: [x, y, z],
        target: [0, .26, 8],
      })),
    });
  });

  const resize = new ResizeObserver(draw);
  if (context) resize.observe(canvas);
  update();
  return () => {
    resize.disconnect();
    pause();
  };
};
