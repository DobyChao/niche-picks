import { fromGrid, project, type Camera, type Size, type Streets } from '@/lib/map-data';

const FONT = '"PingFang SC", "Microsoft YaHei", "Noto Sans SC Variable", sans-serif';
const landmarks: [string, number, number, number][] = [
  ['黄浦区', 450, 445, 0],
  ['静安区', -2860, -210, 0],
  ['虹口区', 1200, -2740, 0],
  ['徐汇区', -3990, 3730, 0],
  ['浦东新区', 4770, 1020, 0],
  ['长宁区', -6000, 1600, 0],
  ['普陀区', -5720, -2450, 0],
  ['黄 浦 江', 2000, 565, 0.68],
  ['苏 州 河', -665, -910, 0.1],
];

const bounds = new WeakMap<number[], number[]>();
function visible(coords: number[], scale: number, ox: number, oy: number, width: number, height: number) {
  let box = bounds.get(coords);
  if (!box) {
    box = [Infinity, Infinity, -Infinity, -Infinity];
    for (let i = 0; i < coords.length; i += 2) {
      box[0] = Math.min(box[0], coords[i]);
      box[1] = Math.min(box[1], coords[i + 1]);
      box[2] = Math.max(box[2], coords[i]);
      box[3] = Math.max(box[3], coords[i + 1]);
    }
    bounds.set(coords, box);
  }
  return (
    ox + box[0] * scale <= width + 20 &&
    oy + box[1] * scale <= height + 20 &&
    ox + box[2] * scale >= -20 &&
    oy + box[3] * scale >= -20
  );
}

function roadLabel(coords: number[], scale: number, ox: number, oy: number, width: number, height: number) {
  let longest = 0,
    x = 0,
    y = 0,
    angle = 0;
  for (let i = 2; i < coords.length; i += 2) {
    const a = coords[i - 2],
      b = coords[i - 1],
      dx = coords[i] - a,
      dy = coords[i + 1] - b;
    const cx = ox + (a + dx / 2) * scale,
      cy = oy + (b + dy / 2) * scale;
    if (cx < 0 || cx > width || cy < 0 || cy > height) continue;
    const length = dx * dx + dy * dy;
    if (length > longest) {
      x = cx;
      y = cy;
      longest = length;
      angle = Math.atan2(dx < 0 ? -dy : dy, Math.abs(dx));
    }
  }
  return { x, y, angle, length: Math.sqrt(longest) * scale };
}

export function drawStreets(
  canvas: HTMLCanvasElement,
  data: Streets,
  camera: Camera,
  size: Size,
  labelsOn: boolean,
  pins: { x: number; y: number }[],
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const dpr = Math.min(2.5, window.devicePixelRatio || 1);
  const { width, height } = size;
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  ctx.scale(dpr, dpr);
  ctx.fillStyle = '#edede9';
  ctx.fillRect(0, 0, width, height);
  const { x: ox, y: oy } = project(fromGrid(0, 0), camera, size);
  const scale = (256 * 2 ** camera.zoom) / (360 * 95200);
  const level = Math.max(0.55, Math.min(2.6, (scale / 0.115) ** 0.6));
  const streets: { name: string; x: number; y: number; angle: number; length: number; kind: number }[] = [];
  const paths = Array.from({ length: 7 }, () => new Path2D());

  for (const [kind, name, coords] of data.lines) {
    const x = coords[0] * scale + ox,
      y = coords[1] * scale + oy;
    if (!visible(coords, scale, ox, oy, width, height)) continue;
    const path = paths[kind + 1];
    path.moveTo(x, y);
    for (let i = 2; i < coords.length; i += 2)
      path.lineTo(coords[i] * scale + ox, coords[i + 1] * scale + oy);
    if (kind < 1) path.closePath();
    if (labelsOn && kind >= (level > 1.4 ? 1 : 2) && name && name.length <= 8) {
      const center = roadLabel(coords, scale, ox, oy, width, height);
      if (center.length > 15) streets.push({ name, kind, ...center });
    }
  }

  ctx.fillStyle = '#c5e5c4';
  ctx.fill(paths[0]);
  ctx.fillStyle = '#a9dafa';
  ctx.fill(paths[1]);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  function stroke(i: number, w: number, color: string) {
    if (!ctx) return;
    ctx.lineWidth = w * level;
    ctx.strokeStyle = color;
    ctx.stroke(paths[i + 1]);
  }
  stroke(1, 1.7, '#fafaf9');
  stroke(2, 3.2, '#fff');
  stroke(3, 4.6, '#fff');
  stroke(4, 7.8, '#e5e5dc');
  stroke(4, 6.2, '#fff');
  stroke(5, 9.2, '#e5e3d6');
  stroke(5, 7.4, '#fffdf3');
  if (!labelsOn) return;

  const small = width < 580 || height < 460;
  const used: [number, number, number, number][] = pins.map(({ x, y }) => [
    x,
    y + 8,
    small ? 20 : 31,
    small ? 22 : 35,
  ]);
  used.push(
    [width / 2, height - 50, 70, 24],
    [width - 40, height - 95, 25, 65],
    [width - 65, 40, 56, 25],
    [65, 40, 60, 25],
    [72, height - 18, 68, 18],
  );
  const names = new Set<string>();
  function label(
    name: string,
    x: number,
    y: number,
    angle: number,
    fontSize: number,
    color: string,
    type: 'road' | 'metro' | 'park' | 'district' | 'water',
  ) {
    if (!ctx || x < 0 || x > width || y < 0 || y > height || names.has(name)) return;
    const w = (fontSize * name.length) / 2;
    const halfWidth = Math.abs(Math.cos(angle)) * w + (type === 'metro' ? 24 : 14);
    const halfHeight = Math.abs(Math.sin(angle)) * w + (type === 'district' ? 24 : 16);
    if (used.some(([a, b, c, d]) => Math.abs(x - a) < halfWidth + c && Math.abs(y - b) < halfHeight + d))
      return;
    used.push([x, y, halfWidth, halfHeight]);
    names.add(name);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = (type === 'district' ? 650 : 500) + ' ' + fontSize + 'px ' + FONT;
    if (type === 'metro') {
      ctx.fillStyle = '#93a8c2';
      ctx.beginPath();
      ctx.roundRect(-w - 16, -6, 12, 12, 3);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.fillRect(-w - 13, -3.5, 6, 6);
      ctx.fillStyle = '#93a8c2';
      ctx.fillRect(-w - 12, -2.5, 4, 2.5);
      ctx.fillStyle = '#fff';
      ctx.fillRect(-w - 13, 3, 1.5, 1);
      ctx.fillRect(-w - 8.5, 3, 1.5, 1);
    }
    ctx.lineWidth = type === 'district' ? 3 : 2.5;
    ctx.strokeStyle = type === 'water' ? '#bce1fa' : type === 'park' ? '#dcf1d9' : '#ffffffcc';
    ctx.strokeText(name, 0, 0);
    ctx.fillStyle = color;
    ctx.fillText(name, 0, 0);
    ctx.restore();
  }

  for (const [name, x, y, angle] of landmarks) {
    if (angle && (level < 0.8 || level > 1.6)) continue;
    label(
      name,
      ox + x * scale,
      oy + y * scale,
      angle,
      angle ? 13 : 17,
      angle ? '#569ac2' : '#9a9e9b',
      angle ? 'water' : 'district',
    );
  }
  for (const [name, x, y, area] of data.labels) {
    if (!area || area * scale * scale < 420 || name.length > 7) continue;
    label(name, ox + x * scale, oy + y * scale, 0, 12, '#6a9c72', 'park');
  }
  for (const [name, x, y, area] of data.labels) {
    if (area || name.length > 6 || level < 0.7 || name === '上海') continue;
    label(name.replace('一大会址·', ''), ox + x * scale, oy + y * scale, 0, 12, '#818e9d', 'metro');
  }
  streets.sort((a, b) => b.length - a.length);
  for (const { name, x, y, angle, length } of streets) {
    if (length > Math.min(50, 25 / level)) label(name, x, y, angle, 11.5, '#a1a29e', 'road');
  }
}
