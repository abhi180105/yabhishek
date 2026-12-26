import * as THREE from 'three';

export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    size * 0.08,
    size / 2,
    size / 2,
    size * 0.5
  );
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.52)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.2)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createPedestalSurfaceTexture(isDark: boolean, maxAniso: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = isDark ? '#181818' : '#E7E7E4';
  ctx.fillRect(0, 0, size, size);

  // Concentric fine architectural rings
  const cx = size / 2;
  const cy = size / 2;
  for (let r = 28; r < size * 0.49; r += 18) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = isDark
      ? 'rgba(255,255,255,0.035)'
      : 'rgba(0,0,0,0.045)';
    ctx.lineWidth = r % 54 === 0 ? 1.5 : 0.75;
    ctx.stroke();
  }

  // Subtle surface grain
  const imgData = ctx.getImageData(0, 0, size, size);
  const data = imgData.data;
  for (let i = 0; i < data.length; i += 4) {
    const n = ((Math.sin(i * 12.9898) * 43758.5453) % 1) * 7;
    data[i] = Math.min(255, Math.max(0, data[i] + n));
    data[i + 1] = Math.min(255, Math.max(0, data[i + 1] + n));
    data[i + 2] = Math.min(255, Math.max(0, data[i + 2] + n));
  }
  ctx.putImageData(imgData, 0, 0);

  // Outer rim hairline
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.486, 0, Math.PI * 2);
  ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.28)' : 'rgba(0,0,0,0.22)';
  ctx.lineWidth = 2;
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

export function createPanelTexture(
  title: string,
  lines: string[],
  isDark: boolean,
  accentTag?: string,
  width = 512,
  height = 320,
  maxAniso = 4
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  const bg = isDark ? '#101010' : '#FFFFFF';
  const fg = isDark ? '#F5F5F2' : '#0E0E0D';
  const muted = isDark ? '#A0A09C' : '#4A4A46';
  const border = isDark ? 'rgba(255,255,255,0.42)' : 'rgba(0,0,0,0.68)';

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Subtle grid background
  ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.07)';
  ctx.lineWidth = 1;
  for (let x = 24; x < width; x += 24) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let y = 24; y < height; y += 24) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  // Border frame
  ctx.strokeStyle = border;
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, width - 4, height - 4);

  // Top bar rule
  ctx.beginPath();
  ctx.moveTo(0, 52);
  ctx.lineTo(width, 52);
  ctx.strokeStyle = border;
  ctx.lineWidth = 2;
  ctx.stroke();

  // Accent corner square
  ctx.fillStyle = '#E47A35';
  ctx.fillRect(20, 20, 12, 12);

  // Header title
  ctx.fillStyle = fg;
  ctx.font = '600 20px "IBM Plex Mono", monospace';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 44, 27);

  if (accentTag) {
    ctx.fillStyle = isDark ? '#E47A35' : '#C85E1E';
    ctx.font = '600 14px "IBM Plex Mono", monospace';
    ctx.textAlign = 'right';
    ctx.fillText(accentTag, width - 20, 27);
    ctx.textAlign = 'left';
  }

  // Body lines
  ctx.font = '500 20px "IBM Plex Mono", monospace';
  let y = 92;
  for (const line of lines) {
    if (line.startsWith('>>')) {
      ctx.fillStyle = isDark ? '#E47A35' : '#C85E1E';
      ctx.fillText(line, 24, y);
    } else if (line.startsWith('//')) {
      ctx.fillStyle = muted;
      ctx.fillText(line, 24, y);
    } else {
      ctx.fillStyle = fg;
      ctx.fillText(line, 24, y);
    }
    y += 35;
  }

  // Corner registration ticks
  ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.45)' : 'rgba(0,0,0,0.4)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(width - 28, height - 12);
  ctx.lineTo(width - 12, height - 12);
  ctx.lineTo(width - 12, height - 28);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

export function createPhotoPlaceholderTexture(
  index: string,
  title: string,
  aspect: 'portrait' | 'landscape' | 'square',
  maxAniso = 4
): THREE.CanvasTexture {
  const width = aspect === 'landscape' ? 640 : aspect === 'square' ? 512 : 440;
  const height = aspect === 'landscape' ? 400 : aspect === 'square' ? 512 : 580;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  // Matte museum mount board background
  ctx.fillStyle = '#EAEAE6';
  ctx.fillRect(0, 0, width, height);

  const pad = 28;
  // Inner recessed field
  ctx.fillStyle = '#DEDED8';
  ctx.fillRect(pad, pad, width - pad * 2, height - pad * 2 - 42);

  // Subtle architectural crosshairs indicating reserved photography slot
  ctx.strokeStyle = 'rgba(16,16,16,0.16)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([8, 8]);
  ctx.beginPath();
  ctx.moveTo(pad, pad);
  ctx.lineTo(width - pad, height - pad - 42);
  ctx.moveTo(width - pad, pad);
  ctx.lineTo(pad, height - pad - 42);
  ctx.stroke();
  ctx.setLineDash([]);

  // Minimal viewfinder corners
  const cx = width / 2;
  const cy = (height - 42) / 2;
  ctx.strokeStyle = '#101010';
  ctx.lineWidth = 2;
  const s = 42;
  ctx.beginPath();
  ctx.moveTo(cx - s, cy - s + 12);
  ctx.lineTo(cx - s, cy - s);
  ctx.lineTo(cx - s + 12, cy - s);
  ctx.moveTo(cx + s - 12, cy - s);
  ctx.lineTo(cx + s, cy - s);
  ctx.lineTo(cx + s, cy - s + 12);
  ctx.moveTo(cx - s, cy + s - 12);
  ctx.lineTo(cx - s, cy + s);
  ctx.lineTo(cx - s + 12, cy + s);
  ctx.moveTo(cx + s - 12, cy + s);
  ctx.lineTo(cx + s, cy + s);
  ctx.lineTo(cx + s, cy + s - 12);
  ctx.stroke();

  // Accent dot at center
  ctx.fillStyle = '#E47A35';
  ctx.beginPath();
  ctx.arc(cx, cy, 4, 0, Math.PI * 2);
  ctx.fill();

  // Clean placeholder typography
  ctx.fillStyle = '#333331';
  ctx.font = '500 13px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('PERSONAL PHOTO SLOT', cx, cy + s + 28);
  ctx.fillStyle = '#6A6A66';
  ctx.font = '400 11px "IBM Plex Mono", monospace';
  ctx.fillText('AWAITING USER IMAGE', cx, cy + s + 48);

  // Outer museum caption strip
  ctx.textAlign = 'left';
  ctx.fillStyle = '#101010';
  ctx.font = '500 14px "IBM Plex Mono", monospace';
  ctx.fillText(`${index}  ${title.toUpperCase()}`, pad, height - 26);

  ctx.strokeStyle = 'rgba(16,16,16,0.22)';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, width - 2, height - 2);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

export function createSocialGlyphTexture(
  contactId: 'email' | 'linkedin' | 'github' | 'resume',
  sublabel: string,
  isAccent = false
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = isAccent ? '#E47A35' : '#F4F4F2';
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = isAccent ? '#F5F5F5' : '#111111';
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, size - 20, size - 20);

  // Subtle corner exhibition ticks
  ctx.strokeStyle = isAccent ? 'rgba(8,8,8,0.38)' : 'rgba(16,16,16,0.22)';
  ctx.lineWidth = 3;
  const t = 22;
  const o = 24;
  ctx.beginPath();
  ctx.moveTo(o, o + t);
  ctx.lineTo(o, o);
  ctx.lineTo(o + t, o);
  ctx.moveTo(size - o - t, o);
  ctx.lineTo(size - o, o);
  ctx.lineTo(size - o, o + t);
  ctx.moveTo(o, size - o - t);
  ctx.lineTo(o, size - o);
  ctx.lineTo(o + t, size - o);
  ctx.moveTo(size - o - t, size - o);
  ctx.lineTo(size - o, size - o);
  ctx.lineTo(size - o, size - o - t);
  ctx.stroke();

  // Draw crisp centered 24x24 vector brand logo scaled up to 112px
  ctx.save();
  const logoSize = 112;
  const scale = logoSize / 24;
  ctx.translate((size - logoSize) / 2, (size - logoSize) / 2 - 20);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#080808';
  ctx.strokeStyle = '#080808';

  if (contactId === 'email') {
    ctx.lineWidth = 1.9;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    const x = 2.5;
    const y = 4.5;
    const w = 19;
    const h = 15;
    const r = 2.4;
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(3.4, 6.2);
    ctx.lineTo(12, 12.6);
    ctx.lineTo(20.6, 6.2);
    ctx.stroke();
  } else if (contactId === 'linkedin') {
    const p = new Path2D(
      'M19.44 3H4.56C3.7 3 3 3.68 3 4.52v14.96C3 20.32 3.7 21 4.56 21h14.88c.86 0 1.56-.68 1.56-1.52V4.52C21 3.68 20.3 3 19.44 3ZM8.34 18.34H5.67V9.75h2.67v8.59ZM7 8.58a1.55 1.55 0 1 1 0-3.1 1.55 1.55 0 0 1 0 3.1Zm11.34 9.76h-2.67v-4.18c0-1-.02-2.28-1.39-2.28-1.39 0-1.6 1.09-1.6 2.21v4.25h-2.67V9.75h2.56v1.17h.04c.36-.67 1.23-1.39 2.53-1.39 2.7 0 3.2 1.78 3.2 4.09v4.72Z'
    );
    ctx.fill(p);
  } else if (contactId === 'github') {
    const p = new Path2D(
      'M12 2.2C6.59 2.2 2.2 6.59 2.2 12c0 4.33 2.81 8 6.7 9.3.49.09.67-.21.67-.47 0-.23-.01-.85-.01-1.66-2.73.59-3.3-1.31-3.3-1.31-.45-1.13-1.09-1.43-1.09-1.43-.89-.61.07-.6.07-.6.98.07 1.5 1.01 1.5 1.01.87 1.5 2.29 1.06 2.85.81.09-.63.34-1.06.62-1.31-2.18-.25-4.47-1.09-4.47-4.85 0-1.07.38-1.95 1.01-2.63-.1-.25-.44-1.25.1-2.6 0 0 .82-.26 2.7 1.01a9.42 9.42 0 0 1 4.92 0c1.87-1.27 2.69-1.01 2.69-1.01.54 1.35.2 2.35.1 2.6.63.68 1.01 1.56 1.01 2.63 0 3.77-2.3 4.6-4.48 4.84.35.3.66.9.66 1.82 0 1.31-.01 2.37-.01 2.69 0 .26.18.57.68.47A9.8 9.8 0 0 0 21.8 12c0-5.41-4.39-9.8-9.8-9.8Z'
    );
    ctx.fill(p, 'evenodd');
  } else {
    ctx.lineWidth = 1.85;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    const doc = new Path2D(
      'M14 2.75H7.2A2.2 2.2 0 0 0 5 4.95v14.1a2.2 2.2 0 0 0 2.2 2.2h9.6a2.2 2.2 0 0 0 2.2-2.2V7.75L14 2.75Z'
    );
    ctx.stroke(doc);
    ctx.beginPath();
    ctx.moveTo(13.6, 2.9);
    ctx.lineTo(13.6, 8);
    ctx.lineTo(18.7, 8);
    ctx.moveTo(8.6, 12.6);
    ctx.lineTo(15.4, 12.6);
    ctx.moveTo(8.6, 16);
    ctx.lineTo(13.2, 16);
    ctx.stroke();
  }
  ctx.restore();

  ctx.fillStyle = '#080808';
  ctx.font = '600 24px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(sublabel, size / 2, size - 44);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export function createGlowHaloTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const half = size / 2;
  const grad = ctx.createRadialGradient(half, half, 18, half, half, half);
  grad.addColorStop(0, 'rgba(228,122,53,0.72)');
  grad.addColorStop(0.45, 'rgba(228,122,53,0.28)');
  grad.addColorStop(1, 'rgba(228,122,53,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function drawSchematicDiagram(
  ctx: CanvasRenderingContext2D,
  projectId: string,
  x: number,
  y: number,
  w: number,
  h: number
) {
  ctx.fillStyle = '#F5F5F1';
  ctx.fillRect(x, y, w, h);

  // Subtle millimeter architectural drafting grid
  ctx.strokeStyle = 'rgba(16,16,16,0.065)';
  ctx.lineWidth = 1;
  for (let gx = x + 26; gx < x + w; gx += 26) {
    ctx.beginPath();
    ctx.moveTo(gx, y);
    ctx.lineTo(gx, y + h);
    ctx.stroke();
  }
  for (let gy = y + 26; gy < y + h; gy += 26) {
    ctx.beginPath();
    ctx.moveTo(x, gy);
    ctx.lineTo(x + w, gy);
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(16,16,16,0.22)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x, y, w, h);

  // Small caption tag
  ctx.fillStyle = '#585852';
  ctx.font = '600 11px "IBM Plex Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillText('SYSTEM ARCHITECTURE', x + 14, y + 22);

  const cx = x + w / 2;
  const cy = y + h / 2 + 12;

  const drawBox = (
    bx: number,
    by: number,
    bw: number,
    bh: number,
    label: string,
    accent = false
  ) => {
    ctx.fillStyle = accent ? '#E47A35' : '#161614';
    ctx.fillRect(bx - bw / 2, by - bh / 2, bw, bh);
    ctx.fillStyle = accent ? '#080808' : '#F4F4F0';
    ctx.font = '600 11px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, bx, by);
  };

  if (projectId === 'netscythe') {
    // Wireless hub radiating to probe nodes
    ctx.strokeStyle = 'rgba(228,122,53,0.45)';
    ctx.lineWidth = 1.5;
    [52, 92, 128].forEach((r) => {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    });
    const nodes: [number, number, string][] = [
      [cx - 115, cy - 52, 'SCAN'],
      [cx + 115, cy - 52, 'SNIFF'],
      [cx - 108, cy + 72, 'MAP'],
      [cx + 108, cy + 72, 'AUDIT'],
    ];
    ctx.strokeStyle = '#181816';
    ctx.lineWidth = 1.8;
    nodes.forEach(([nx, ny]) => {
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(nx, ny);
      ctx.stroke();
    });
    drawBox(cx, cy, 108, 34, 'PYQT CORE', true);
    nodes.forEach(([nx, ny, lbl]) => drawBox(nx, ny, 76, 26, lbl));
  } else if (projectId === 'digital-twin') {
    // Mirrored network replica -> AI evaluator -> policy feedback loop
    ctx.strokeStyle = '#181816';
    ctx.lineWidth = 1.8;
    ctx.strokeRect(cx - 122, cy - 56, 244, 118);
    ctx.strokeStyle = '#E47A35';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - 118, cy - 56);
    ctx.lineTo(cx, cy - 92);
    ctx.lineTo(cx + 118, cy - 56);
    ctx.stroke();
    drawBox(cx - 118, cy - 56, 98, 30, 'LIVE STATE');
    drawBox(cx + 118, cy - 56, 98, 30, 'TWIN MODEL', true);
    drawBox(cx, cy + 62, 128, 30, 'DEFENSE LOOP');
    drawBox(cx, cy - 6, 110, 28, 'THREAT SIM');
  } else if (projectId === 'growthstack') {
    // Client -> Express 77 API -> Prisma/PG + Bunny Stream
    ctx.strokeStyle = '#181816';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 82);
    ctx.lineTo(cx, cy - 16);
    ctx.moveTo(cx, cy + 16);
    ctx.lineTo(cx - 88, cy + 72);
    ctx.moveTo(cx, cy + 16);
    ctx.lineTo(cx + 88, cy + 72);
    ctx.stroke();
    drawBox(cx, cy - 82, 134, 30, 'REACT CLIENT');
    drawBox(cx, cy, 174, 34, '77 REST ENDPOINTS', true);
    drawBox(cx - 88, cy + 72, 130, 30, '15 PG TABLES');
    drawBox(cx + 88, cy + 72, 130, 30, 'BUNNY STREAM');
  } else if (projectId === 'anpr') {
    // Recorded Video -> YOLO -> DeepSORT -> EasyOCR -> Results
    ctx.strokeStyle = '#181816';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(cx - 120, cy - 64);
    ctx.lineTo(cx, cy - 64);
    ctx.lineTo(cx + 120, cy - 64);
    ctx.moveTo(cx + 120, cy - 64);
    ctx.lineTo(cx + 120, cy + 44);
    ctx.lineTo(cx - 60, cy + 44);
    ctx.stroke();
    drawBox(cx - 110, cy - 64, 92, 28, 'YOLO BOX');
    drawBox(cx, cy - 64, 96, 28, 'DEEPSORT');
    drawBox(cx + 110, cy - 64, 96, 28, 'PLATE CROP', true);
    drawBox(cx + 76, cy + 44, 110, 30, 'EASYOCR');
    drawBox(cx - 72, cy + 44, 122, 30, 'DEMO LOG');
  } else if (projectId === 'secure-file-transfer') {
    // Selection -> Sender -> Socket Tunnel -> Check -> Receiver
    ctx.strokeStyle = '#E47A35';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - 112, cy);
    ctx.lineTo(cx + 112, cy);
    ctx.stroke();
    drawBox(cx - 112, cy - 62, 102, 28, 'FILE SELECT');
    drawBox(cx - 112, cy, 98, 32, 'SENDER');
    drawBox(cx, cy, 96, 32, 'TUNNEL', true);
    drawBox(cx + 112, cy, 98, 32, 'RECEIVER');
    drawBox(cx + 112, cy + 62, 106, 28, 'VERIFY CHECK');
    ctx.strokeStyle = '#181816';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx - 112, cy - 48);
    ctx.lineTo(cx - 112, cy - 16);
    ctx.moveTo(cx + 112, cy + 16);
    ctx.lineTo(cx + 112, cy + 48);
    ctx.stroke();
  } else if (projectId === 'gyanbooster') {
    // 6 Roles -> OTP/RBAC -> 219 FastAPI / 29 Modules -> 33 PG Tables (SQLAlchemy + Alembic)
    ctx.strokeStyle = '#181816';
    ctx.lineWidth = 1.8;
    const roleGroups: [number, string][] = [
      [cx - 112, 'STU / FAC'],
      [cx, 'ADMIN'],
      [cx + 112, 'PAR/DRV/GRD'],
    ];
    roleGroups.forEach(([rx]) => {
      ctx.beginPath();
      ctx.moveTo(rx, cy - 72);
      ctx.lineTo(cx, cy + 4);
      ctx.stroke();
    });
    ctx.strokeStyle = '#E47A35';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy + 18);
    ctx.lineTo(cx, cy + 72);
    ctx.stroke();
    roleGroups.forEach(([rx, lbl]) => drawBox(rx, cy - 72, 100, 28, lbl));
    drawBox(cx, cy + 4, 198, 34, '219 FASTAPI · 29 MODS', true);
    drawBox(cx, cy + 72, 224, 30, '33 PG · SQLALCHEMY · ALEMBIC');
  } else if (projectId === 'nivan') {
    // Quiet concentric focus loop + 4 pillars
    ctx.strokeStyle = 'rgba(228,122,53,0.5)';
    ctx.lineWidth = 1.6;
    [54, 92].forEach((r) => {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    });
    drawBox(cx, cy, 114, 34, 'FOCUS TIMER', true);
    drawBox(cx - 110, cy - 58, 92, 26, 'GOALS');
    drawBox(cx + 110, cy - 58, 92, 26, 'JOURNAL');
    drawBox(cx, cy + 78, 114, 28, 'HABITS');
  } else if (projectId === 'br-public-school') {
    // Admin Dashboard -> No-Code CMS -> Dynamic Website hosted on Azure
    ctx.strokeStyle = '#181816';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(cx - 98, cy - 64);
    ctx.lineTo(cx + 98, cy - 64);
    ctx.moveTo(cx - 98, cy - 48);
    ctx.lineTo(cx, cy + 6);
    ctx.moveTo(cx + 98, cy - 48);
    ctx.lineTo(cx, cy + 6);
    ctx.stroke();
    ctx.strokeStyle = '#E47A35';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy + 20);
    ctx.lineTo(cx, cy + 72);
    ctx.stroke();
    drawBox(cx - 98, cy - 64, 134, 30, 'ADMIN DASHBOARD');
    drawBox(cx + 98, cy - 64, 134, 30, 'PUBLIC WEBSITE');
    drawBox(cx, cy + 6, 170, 32, 'NO-CODE CMS FLOW', true);
    drawBox(cx, cy + 72, 186, 30, 'MICROSOFT AZURE');
  } else {
    // PPF Cafe: Serverless routers (Public/Staff/Admin) -> RLS DB -> Tests
    ctx.strokeStyle = '#181816';
    ctx.lineWidth = 1.8;
    const routers: [number, string][] = [
      [cx - 108, 'PUBLIC'],
      [cx, 'STAFF'],
      [cx + 108, 'ADMIN'],
    ];
    routers.forEach(([rx]) => {
      ctx.beginPath();
      ctx.moveTo(rx, cy - 68);
      ctx.lineTo(cx, cy + 6);
      ctx.stroke();
    });
    ctx.strokeStyle = '#E47A35';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy + 20);
    ctx.lineTo(cx, cy + 72);
    ctx.stroke();
    routers.forEach(([rx, lbl]) => drawBox(rx, cy - 68, 86, 28, lbl));
    drawBox(cx, cy + 6, 170, 32, '59 SERVERLESS', true);
    drawBox(cx, cy + 72, 198, 30, '20 PG TABLES · RLS');
  }

  ctx.textAlign = 'left';
}

export function createProjectPreviewTexture(
  index: string,
  title: string,
  status: string,
  previewLines: string[],
  maxAniso = 4,
  projectId = 'netscythe'
): THREE.CanvasTexture {
  const width = 768;
  const height = 480;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  // Clean light architectural gallery frame
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);

  // Outer crisp rule
  ctx.strokeStyle = '#141413';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, width - 4, height - 4);

  // Exhibit header strip
  ctx.fillStyle = '#F2F2EE';
  ctx.fillRect(4, 4, width - 8, 52);
  ctx.beginPath();
  ctx.moveTo(4, 56);
  ctx.lineTo(width - 4, 56);
  ctx.strokeStyle = '#141413';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Accent square + title
  ctx.fillStyle = '#E47A35';
  ctx.fillRect(22, 23, 12, 12);
  ctx.fillStyle = '#101010';
  ctx.font = '600 18px "IBM Plex Mono", monospace';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${index} / ${title.toUpperCase()}`, 46, 30);

  // Status tag right-aligned
  ctx.fillStyle = '#C85E1E';
  ctx.font = '600 13px "IBM Plex Mono", monospace';
  ctx.textAlign = 'right';
  ctx.fillText(status.toUpperCase(), width - 22, 30);
  ctx.textAlign = 'left';

  // Left side: crisp schematic architecture blueprint (never a fake screenshot)
  drawSchematicDiagram(ctx, projectId, 28, 82, 392, 314);

  // Right side: concise technical specification index
  const infoX = 448;
  ctx.fillStyle = '#C85E1E';
  ctx.font = '600 13px "IBM Plex Mono", monospace';
  ctx.fillText('TECHNICAL SPEC', infoX, 102);

  ctx.beginPath();
  ctx.moveTo(infoX, 120);
  ctx.lineTo(width - 28, 120);
  ctx.strokeStyle = 'rgba(16,16,16,0.22)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  let y = 162;
  ctx.font = '500 16px "IBM Plex Mono", monospace';
  for (const line of previewLines) {
    ctx.fillStyle = '#141413';
    ctx.fillText(line, infoX, y);
    ctx.strokeStyle = 'rgba(16,16,16,0.08)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(infoX, y + 24);
    ctx.lineTo(width - 28, y + 24);
    ctx.stroke();
    y += 52;
  }

  // Bottom editorial footer strip
  ctx.fillStyle = '#F7F7F4';
  ctx.fillRect(4, height - 56, width - 8, 52);
  ctx.beginPath();
  ctx.moveTo(4, height - 56);
  ctx.lineTo(width - 4, height - 56);
  ctx.strokeStyle = 'rgba(16,16,16,0.18)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = '#4B4B47';
  ctx.font = '500 13px "IBM Plex Mono", monospace';
  ctx.fillText('ABHISHEK YADAV — PROJECT EXHIBIT', 24, height - 29);

  ctx.fillStyle = '#E47A35';
  ctx.textAlign = 'right';
  ctx.fillText(`EX.${index}`, width - 24, height - 29);
  ctx.textAlign = 'left';

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

export function createCodeScreenTexture(maxAniso = 4): THREE.CanvasTexture {
  const width = 768;
  const height = 432;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  // Deep matte obsidian editor backdrop
  ctx.fillStyle = '#0D0D0C';
  ctx.fillRect(0, 0, width, height);

  // Top chrome bar
  ctx.fillStyle = '#171715';
  ctx.fillRect(0, 0, width, 40);
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 40);
  ctx.lineTo(width, 40);
  ctx.stroke();

  // Minimal window dots
  ['#E47A35', '#555550', '#383834'].forEach((col, i) => {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(24 + i * 20, 20, 5, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.fillStyle = '#DCDCD6';
  ctx.font = '500 14px "IBM Plex Mono", monospace';
  ctx.textBaseline = 'middle';
  ctx.fillText('eval_pipeline.py  —  abhishek@workstation', 98, 20);

  // Left gutter line numbers
  ctx.fillStyle = '#111110';
  ctx.fillRect(0, 41, 56, height - 41);

  const lines: { text: string; color: string }[] = [
    { text: 'from fastapi import FastAPI', color: '#E47A35' },
    { text: 'from models import IndicConformer', color: '#F0F0EB' },
    { text: '', color: '#555' },
    { text: 'app = FastAPI(title="ASR Eval")', color: '#F0F0EB' },
    { text: 'LANGS = ["hi", "bn", "ta"]', color: '#B4B4AE' },
    { text: '', color: '#555' },
    { text: 'def benchmark(model, audio):', color: '#E47A35' },
    { text: '    hyp = model.transcribe(audio)', color: '#F0F0EB' },
    { text: '    return {"wer": calc_wer(hyp),', color: '#DCDCD6' },
    { text: '            "cer": calc_cer(hyp),', color: '#DCDCD6' },
    { text: '            "rtf": measure_rtf()}', color: '#E47A35' },
  ];

  ctx.font = '500 17px "IBM Plex Mono", monospace';
  let y = 76;
  lines.forEach((line, idx) => {
    ctx.fillStyle = '#585852';
    ctx.textAlign = 'right';
    ctx.fillText(String(idx + 1).padStart(2, '0'), 42, y);
    ctx.textAlign = 'left';
    if (line.text) {
      ctx.fillStyle = line.color;
      ctx.fillText(line.text, 74, y);
    }
    y += 27;
  });

  // Bottom status bar
  ctx.fillStyle = '#161614';
  ctx.fillRect(0, height - 34, width, 34);
  ctx.fillStyle = '#E47A35';
  ctx.fillRect(0, height - 34, 6, 34);
  ctx.fillStyle = '#A8A8A2';
  ctx.font = '500 12px "IBM Plex Mono", monospace';
  ctx.fillText('PYTHON 3.11  ·  PYTORCH  ·  POSTGRESQL  ·  FASTAPI', 20, height - 17);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}
