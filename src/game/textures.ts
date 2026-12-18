import * as THREE from 'three';

export interface ProceduralTextureSet {
  gachBong: THREE.CanvasTexture;
  kitchenTile: THREE.CanvasTexture;
  woodFloor: THREE.CanvasTexture;
  terracottaTile: THREE.CanvasTexture;
  plasterWall: THREE.CanvasTexture;
  hallwayWall: THREE.CanvasTexture;
  darkWood: THREE.CanvasTexture;
  altarWood: THREE.CanvasTexture;
  basementFloor: THREE.CanvasTexture;
  basementPillarStripe: THREE.CanvasTexture;
  exitSign: THREE.CanvasTexture;
  fireRulesPoster: THREE.CanvasTexture;
  fireParticle: THREE.CanvasTexture;
  smokeParticle: THREE.CanvasTexture;
  sparkParticle: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  maxAnisotropy: number,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.min(8, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextureSet {
  // 1. Vietnamese Encaustic Cement Tile (Gạch bông truyền thống)
  const [gbCanvas, gb] = makeCanvas(512, 512);
  gb.fillStyle = '#e7dfcf';
  gb.fillRect(0, 0, 512, 512);

  // 2x2 tiles inside 512px
  for (let ty = 0; ty < 2; ty++) {
    for (let tx = 0; tx < 2; tx++) {
      const ox = tx * 256;
      const oy = ty * 256;
      const cx = ox + 128;
      const cy = oy + 128;

      // Subtle warm cement variation
      gb.fillStyle = (tx + ty) % 2 === 0 ? '#ede5d6' : '#e5dccb';
      gb.fillRect(ox + 2, oy + 2, 252, 252);

      // Outer slate-teal border frame
      gb.strokeStyle = '#335c67';
      gb.lineWidth = 6;
      gb.strokeRect(ox + 16, oy + 16, 224, 224);

      // Corner ochre quarter-circles
      gb.fillStyle = '#b97a3d';
      const corners = [
        [ox, oy],
        [ox + 256, oy],
        [ox, oy + 256],
        [ox + 256, oy + 256],
      ];
      for (const [kx, ky] of corners) {
        gb.beginPath();
        gb.arc(kx, ky, 44, 0, Math.PI * 2);
        gb.fill();
      }

      // Central Vietnamese 8-petal floral rosette
      gb.save();
      gb.translate(cx, cy);
      for (let i = 0; i < 8; i++) {
        gb.rotate(Math.PI / 4);
        gb.fillStyle = i % 2 === 0 ? '#2f5d62' : '#7f4f24';
        gb.beginPath();
        gb.moveTo(0, -14);
        gb.quadraticCurveTo(22, -46, 0, -82);
        gb.quadraticCurveTo(-22, -46, 0, -14);
        gb.fill();
      }
      // Inner diamond
      gb.fillStyle = '#e9d8a6';
      gb.beginPath();
      gb.arc(0, 0, 22, 0, Math.PI * 2);
      gb.fill();
      gb.fillStyle = '#9b2226';
      gb.beginPath();
      gb.arc(0, 0, 10, 0, Math.PI * 2);
      gb.fill();
      gb.restore();

      // Grout lines
      gb.strokeStyle = '#9c9284';
      gb.lineWidth = 4;
      gb.strokeRect(ox, oy, 256, 256);
    }
  }
  const gachBong = finalizeTexture(gbCanvas, maxAnisotropy, 7, 6);

  // 2. Kitchen Ceramic Tile
  const [ktCanvas, kt] = makeCanvas(256, 256);
  kt.fillStyle = '#d9dedc';
  kt.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 4; x++) {
      kt.fillStyle = (x + y) % 2 === 0 ? '#eceeea' : '#cfd7d4';
      kt.fillRect(x * 64 + 2, y * 64 + 2, 60, 60);
    }
  }
  const kitchenTile = finalizeTexture(ktCanvas, maxAnisotropy, 5, 5);

  // 3. Bedroom Warm Wood Planks
  const [wdCanvas, wd] = makeCanvas(512, 512);
  wd.fillStyle = '#7c5335';
  wd.fillRect(0, 0, 512, 512);
  const plankH = 64;
  for (let row = 0; row < 8; row++) {
    const shade = 110 + ((row * 17) % 28);
    wd.fillStyle = `rgb(${shade + 25}, ${Math.floor(shade * 0.72)}, ${Math.floor(shade * 0.44)})`;
    wd.fillRect(0, row * plankH + 1, 512, plankH - 2);
    // Grain streaks
    wd.strokeStyle = 'rgba(42, 24, 12, 0.16)';
    wd.lineWidth = 2;
    for (let g = 0; g < 6; g++) {
      wd.beginPath();
      wd.moveTo(0, row * plankH + 8 + g * 9);
      wd.bezierCurveTo(
        170,
        row * plankH + 4 + g * 9,
        340,
        row * plankH + 13 + g * 9,
        512,
        row * plankH + 8 + g * 9,
      );
      wd.stroke();
    }
    const splitX = ((row * 183) % 360) + 60;
    wd.fillStyle = '#3b2415';
    wd.fillRect(splitX, row * plankH, 3, plankH);
  }
  const woodFloor = finalizeTexture(wdCanvas, maxAnisotropy, 4, 4);

  // 4. Balcony Terracotta Tiles
  const [tcCanvas, tc] = makeCanvas(256, 256);
  tc.fillStyle = '#7d736a';
  tc.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 4; x++) {
      const tone = (x + y) % 2 === 0 ? '#a85a3a' : '#9c5133';
      tc.fillStyle = tone;
      tc.fillRect(x * 64 + 3, y * 64 + 3, 58, 58);
    }
  }
  const terracottaTile = finalizeTexture(tcCanvas, maxAnisotropy, 4, 4);

  // 5. Vietnamese Apartment Painted Plaster Wall (Kem vàng ấm + chân tường)
  const [pwCanvas, pw] = makeCanvas(512, 512);
  const grad = pw.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#f4efe3');
  grad.addColorStop(0.82, '#ebe2ce');
  grad.addColorStop(0.84, '#b8a991');
  grad.addColorStop(1, '#5a3b28');
  pw.fillStyle = grad;
  pw.fillRect(0, 0, 512, 512);
  // Subtle plaster grain
  for (let i = 0; i < 1600; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 420;
    pw.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(120,100,80,0.05)';
    pw.fillRect(x, y, 4, 4);
  }
  const plasterWall = finalizeTexture(pwCanvas, maxAnisotropy, 2, 1);

  // 6. Corridor / Hallway Wall (Cool mint-grey lower dado + cream upper)
  const [hwCanvas, hw] = makeCanvas(512, 512);
  hw.fillStyle = '#e5e3dc';
  hw.fillRect(0, 0, 512, 300);
  hw.fillStyle = '#c5ccc8';
  hw.fillRect(0, 300, 512, 212);
  hw.fillStyle = '#9aa59f';
  hw.fillRect(0, 296, 512, 8);
  hw.fillStyle = '#5f6763';
  hw.fillRect(0, 476, 512, 36);
  const hallwayWall = finalizeTexture(hwCanvas, maxAnisotropy, 4, 1);

  // 7. Dark Vietnamese Wood (Doors & Furniture)
  const [dwCanvas, dw] = makeCanvas(256, 256);
  dw.fillStyle = '#53301c';
  dw.fillRect(0, 0, 256, 256);
  dw.strokeStyle = 'rgba(26, 12, 5, 0.35)';
  dw.lineWidth = 3;
  for (let i = 0; i < 24; i++) {
    dw.beginPath();
    dw.moveTo(0, i * 11);
    dw.bezierCurveTo(80, i * 11 + 5, 170, i * 11 - 5, 256, i * 11);
    dw.stroke();
  }
  const darkWood = finalizeTexture(dwCanvas, maxAnisotropy, 1, 1);

  // 8. Carved Vietnamese Altar Wood (Sơn son thếp vàng)
  const [awCanvas, aw] = makeCanvas(256, 256);
  aw.fillStyle = '#6e1612';
  aw.fillRect(0, 0, 256, 256);
  aw.strokeStyle = '#d4a338';
  aw.lineWidth = 6;
  aw.strokeRect(14, 14, 228, 228);
  aw.lineWidth = 3;
  aw.strokeRect(28, 28, 200, 200);
  // Central gold emblem
  aw.beginPath();
  aw.arc(128, 128, 42, 0, Math.PI * 2);
  aw.stroke();
  aw.fillStyle = '#e0b341';
  aw.font = 'bold 42px serif';
  aw.textAlign = 'center';
  aw.textBaseline = 'middle';
  aw.fillText('福', 128, 130);
  const altarWood = finalizeTexture(awCanvas, maxAnisotropy, 1, 1);

  // 9. Basement Concrete Floor with Parking Lines
  const [bfCanvas, bf] = makeCanvas(512, 512);
  bf.fillStyle = '#474b4f';
  bf.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2200; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const v = 58 + Math.floor(Math.random() * 34);
    bf.fillStyle = `rgb(${v},${v + 2},${v + 4})`;
    bf.fillRect(x, y, 5, 5);
  }
  bf.strokeStyle = '#d8b22e';
  bf.lineWidth = 10;
  bf.strokeRect(6, 6, 500, 500);
  const basementFloor = finalizeTexture(bfCanvas, maxAnisotropy, 5, 5);

  // 10. Basement Pillar Yellow-Black Safety Stripes
  const [bpCanvas, bp] = makeCanvas(256, 512);
  bp.fillStyle = '#6c7278';
  bp.fillRect(0, 0, 256, 512);
  bp.fillStyle = '#eab308';
  bp.fillRect(0, 320, 256, 150);
  bp.fillStyle = '#18181b';
  for (let i = -256; i < 512; i += 44) {
    bp.beginPath();
    bp.moveTo(i, 320);
    bp.lineTo(i + 22, 320);
    bp.lineTo(i + 100, 470);
    bp.lineTo(i + 78, 470);
    bp.closePath();
    bp.fill();
  }
  const basementPillarStripe = finalizeTexture(bpCanvas, maxAnisotropy, 1, 1);

  // 11. Illuminated Green EXIT Sign
  const [exCanvas, ex] = makeCanvas(256, 128);
  ex.fillStyle = '#065f46';
  ex.fillRect(0, 0, 256, 128);
  ex.strokeStyle = '#6ee7b7';
  ex.lineWidth = 8;
  ex.strokeRect(8, 8, 240, 112);
  ex.fillStyle = '#ecfdf5';
  ex.font = 'bold 54px sans-serif';
  ex.textAlign = 'center';
  ex.textBaseline = 'middle';
  ex.fillText('LỐI RA', 128, 52);
  ex.font = 'bold 26px sans-serif';
  ex.fillText('EXIT ➔', 128, 96);
  const exitSign = finalizeTexture(exCanvas, maxAnisotropy, 1, 1);

  // 12. Vietnamese Fire Safety Poster (Nội quy PCCC 114)
  const [fpCanvas, fp] = makeCanvas(256, 320);
  fp.fillStyle = '#b91c1c';
  fp.fillRect(0, 0, 256, 320);
  fp.strokeStyle = '#facc15';
  fp.lineWidth = 10;
  fp.strokeRect(10, 10, 236, 300);
  fp.fillStyle = '#fef08a';
  fp.font = 'bold 28px sans-serif';
  fp.textAlign = 'center';
  fp.fillText('TIÊU LỆNH PCCC', 128, 56);
  fp.fillStyle = '#ffffff';
  fp.font = 'bold 56px sans-serif';
  fp.fillText('114', 128, 125);
  fp.font = 'bold 17px sans-serif';
  fp.fillText('1. Báo động khẩn cấp', 128, 178);
  fp.fillText('2. Cắt cầu dao điện', 128, 210);
  fp.fillText('3. Dùng bình chữa cháy', 128, 242);
  fp.fillText('4. Gọi cảnh sát 114', 128, 274);
  const fireRulesPoster = finalizeTexture(fpCanvas, maxAnisotropy, 1, 1);

  // 13. Fire Particle Sprite
  const [fiCanvas, fi] = makeCanvas(128, 128);
  const fiGrad = fi.createRadialGradient(64, 72, 6, 64, 64, 58);
  fiGrad.addColorStop(0, 'rgba(255, 255, 220, 1)');
  fiGrad.addColorStop(0.28, 'rgba(255, 200, 50, 0.95)');
  fiGrad.addColorStop(0.62, 'rgba(235, 75, 15, 0.7)');
  fiGrad.addColorStop(1, 'rgba(180, 20, 0, 0)');
  fi.fillStyle = fiGrad;
  fi.fillRect(0, 0, 128, 128);
  const fireParticle = finalizeTexture(fiCanvas, 1, 1, 1);

  // 14. Smoke Particle Sprite
  const [smCanvas, sm] = makeCanvas(128, 128);
  const smGrad = sm.createRadialGradient(64, 64, 8, 64, 64, 60);
  smGrad.addColorStop(0, 'rgba(210, 214, 218, 0.72)');
  smGrad.addColorStop(0.5, 'rgba(130, 136, 144, 0.38)');
  smGrad.addColorStop(1, 'rgba(60, 64, 70, 0)');
  sm.fillStyle = smGrad;
  sm.fillRect(0, 0, 128, 128);
  const smokeParticle = finalizeTexture(smCanvas, 1, 1, 1);

  // 15. Spark Particle Sprite
  const [spCanvas, sp] = makeCanvas(64, 64);
  const spGrad = sp.createRadialGradient(32, 32, 2, 32, 32, 30);
  spGrad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  spGrad.addColorStop(0.35, 'rgba(120, 220, 255, 0.95)');
  spGrad.addColorStop(0.7, 'rgba(255, 210, 60, 0.5)');
  spGrad.addColorStop(1, 'rgba(255, 160, 0, 0)');
  sp.fillStyle = spGrad;
  sp.fillRect(0, 0, 64, 64);
  const sparkParticle = finalizeTexture(spCanvas, 1, 1, 1);

  const all = [
    gachBong,
    kitchenTile,
    woodFloor,
    terracottaTile,
    plasterWall,
    hallwayWall,
    darkWood,
    altarWood,
    basementFloor,
    basementPillarStripe,
    exitSign,
    fireRulesPoster,
    fireParticle,
    smokeParticle,
    sparkParticle,
  ];

  return {
    gachBong,
    kitchenTile,
    woodFloor,
    terracottaTile,
    plasterWall,
    hallwayWall,
    darkWood,
    altarWood,
    basementFloor,
    basementPillarStripe,
    exitSign,
    fireRulesPoster,
    fireParticle,
    smokeParticle,
    sparkParticle,
    dispose: () => {
      all.forEach((t) => t.dispose());
    },
  };
}
