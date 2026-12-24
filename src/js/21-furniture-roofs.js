function furnArt(c, p, z, ox, oy, lx, ly, lk) {
  const a = p.a || 0,
    s = p.s,
    ca = Math.cos(a),
    sa = Math.sin(a),
    Lx = lx * ca + ly * sa,
    Ly = -lx * sa + ly * ca,
    ink = th.ink,
    ow = (LWm(z) * 0.7 * POW()) / (z * s),
    t = p.t,
    L = p.L || 1,
    rg = k => hash(p.sd, k, 97),
    wd = mixX('#8a6748', th.t[1], 0.12),
    dk = mixX(wd, '#24180f', 0.4),
    stn = mixX('#8f8a82', th.t[2], 0.3),
    CL = ['#8e3e38', '#3d5d80', '#557440', '#93763e', '#6a4e82', '#3b6d69', '#a05a2c'],
    cloth = CL[Math.floor(rg(1) * CL.length)],
    shc = `rgba(${th.sh},.34)`,
    rr = (x, y, w, h, r2) => {
      const P = new Path2D();
      if (r2 && P.roundRect) P.roundRect(x, y, w, h, r2);
      else P.rect(x, y, w, h);
      return P;
    },
    ln = (x0, y0, x1, y1) => {
      c.beginPath();
      c.moveTo(x0, y0);
      c.lineTo(x1, y1);
      c.stroke();
    },
    dot = (x, y, R, col) => {
      c.fillStyle = col;
      c.beginPath();
      c.arc(x, y, R, 0, 7);
      c.fill();
    },
    shadow = (P, o) => {
      c.save();
      c.translate(-Lx * (o || 0.07), -Ly * (o || 0.07));
      c.fillStyle = shc;
      c.fill(P);
      c.restore();
    },
    // a lit top with a shaded rim on the side away from the sun, inked
    body = (P, col, o, w2) => {
      c.fillStyle = litC(col, -0.5, lk);
      c.fill(P);
      c.save();
      c.clip(P);
      c.translate(Lx * (o || 0.05), Ly * (o || 0.05));
      c.fillStyle = litC(col, 0.3, lk);
      c.fill(P);
      c.restore();
      c.lineWidth = ow * (w2 || 1.5);
      c.strokeStyle = ink;
      c.stroke(P);
    };
  c.save();
  c.translate(ox + p.x * z, oy + p.y * z);
  c.rotate(a);
  c.scale(z * s, z * s);
  c.lineJoin = 'round';
  c.lineCap = 'round';
  if (t === 'Fb') {
    // bed: head toward local -y; v 1 double, 2 bunk
    const w = p.v === 1 ? 0.88 : 0.7,
      P = rr(-w / 2, -0.92, w, 1.84, 0.07);
    shadow(P, 0.09);
    body(P, wd, 0.04);
    const m = rr(-w / 2 + 0.06, -0.62, w - 0.12, 1.48, 0.06);
    c.fillStyle = litC(cloth, 0.1, lk);
    c.fill(m);
    c.lineWidth = ow;
    c.strokeStyle = ink;
    c.stroke(m);
    const fo = rr(-w / 2 + 0.06, -0.62, w - 0.12, 0.2, 0.03);
    c.fillStyle = '#ece5d3';
    c.fill(fo);
    c.stroke(fo);
    const np = p.v === 1 ? 2 : 1,
      pw = (w - 0.18) / np;
    for (let k = 0; k < np; k++) {
      const pl = rr(-w / 2 + 0.09 + k * pw + 0.02, -0.86, pw - 0.04, 0.22, 0.07);
      c.fillStyle = '#f3eee2';
      c.fill(pl);
      c.lineWidth = ow * 0.8;
      c.stroke(pl);
    }
    c.strokeStyle = mixX(cloth, '#000000', 0.35);
    c.globalAlpha = 0.5;
    c.lineWidth = ow * 0.7;
    for (let k = 0; k < 2; k++) {
      const yy = -0.1 + k * 0.35 + rg(3 + k) * 0.1;
      ln(-w / 2 + 0.12, yy, w / 2 - 0.15, yy + (rg(5 + k) - 0.5) * 0.1);
    }
    c.globalAlpha = 1;
    c.fillStyle = dk;
    c.fillRect(-w / 2, -0.95, w, 0.09);
    if (p.v === 2) {
      c.strokeStyle = dk;
      c.lineWidth = 0.05;
      ln(-w / 2, -0.92, -w / 2, 0.92);
      ln(w / 2, -0.92, w / 2, 0.92);
    }
  } else if (t === 'Ft') {
    if (L === 1 && p.v === 1) {
      const P = new Path2D();
      P.arc(0, 0, 0.36, 0, 7);
      shadow(P);
      body(P, wd);
    } else {
      const P = rr(-L / 2 + 0.1, -0.36, L - 0.2, 0.72, 0.05);
      shadow(P);
      body(P, wd);
      c.strokeStyle = dk;
      c.globalAlpha = 0.55;
      c.lineWidth = ow * 0.8;
      ln(-L / 2 + 0.13, -0.12, L / 2 - 0.13, -0.12);
      ln(-L / 2 + 0.13, 0.12, L / 2 - 0.13, 0.12);
      c.globalAlpha = 1;
    }
    const n = 1 + Math.floor(rg(7) * (1 + L));
    for (let k = 0; k < n; k++) {
      const x = (rg(10 + k) - 0.5) * (L - 0.55),
        y = (rg(20 + k) - 0.5) * 0.36,
        ty = rg(30 + k);
      c.lineWidth = ow * 0.6;
      c.strokeStyle = ink;
      if (ty < 0.45) {
        dot(x, y, 0.07, '#d9d2c0');
        c.stroke();
      } else if (ty < 0.8) {
        dot(x, y, 0.045, '#6b4a30');
        c.stroke();
      } else {
        dot(x, y, 0.05, '#efe6c8');
        dot(x, y, 0.022, '#ffc94d');
      }
    }
  } else if (t === 'Fc') {
    const P = rr(-0.19, -0.17, 0.38, 0.36, 0.04);
    shadow(P, 0.05);
    body(P, wd, 0.03, 1.2);
    const B = rr(-0.21, -0.26, 0.42, 0.09, 0.03);
    c.fillStyle = dk;
    c.fill(B);
    c.lineWidth = ow;
    c.strokeStyle = ink;
    c.stroke(B);
  } else if (t === 'Fn') {
    const P = rr(-L / 2 + 0.08, -0.12, L - 0.16, 0.3, 0.04);
    shadow(P);
    body(P, wd, 0.03, 1.3);
    if (p.v === 1) {
      const B = rr(-L / 2 + 0.06, -0.27, L - 0.12, 0.1, 0.03);
      c.fillStyle = dk;
      c.fill(B);
      c.lineWidth = ow;
      c.strokeStyle = ink;
      c.stroke(B);
    }
  } else if (t === 'Fs') {
    // shelf, seen from above: v 0 jars and boxes, 1 books, 2 bottles
    const P = rr(-L / 2 + 0.05, -0.2, L - 0.1, 0.4, 0.03);
    shadow(P);
    body(P, dk, 0.03);
    const n = Math.round(L * (p.v === 1 ? 9 : 5));
    for (let k = 0; k < n; k++) {
      const x = -L / 2 + 0.1 + ((k + 0.5) * (L - 0.2)) / n,
        col = CL[Math.floor(rg(40 + k) * CL.length)];
      if (p.v === 1) {
        c.fillStyle = col;
        c.fillRect(x - 0.035, -0.15 + rg(60 + k) * 0.05, 0.06, 0.24);
      } else if (p.v === 2) dot(x, -0.02 + (rg(60 + k) - 0.5) * 0.14, 0.045, rg(80 + k) < 0.5 ? '#3f6b4a' : '#6d3b2e');
      else if (rg(60 + k) < 0.5) {
        c.fillStyle = mixX(wd, '#c8b48a', 0.4);
        c.fillRect(x - 0.06, -0.11, 0.12, 0.2);
      } else dot(x, 0, 0.06, rg(70 + k) < 0.5 ? '#b07a4c' : '#cfc4aa');
    }
    c.lineWidth = ow * 0.6;
    c.strokeStyle = ink;
    c.globalAlpha = 0.5;
    c.stroke(P);
    c.globalAlpha = 1;
  } else if (t === 'Fh') {
    // hearth: back to the wall, fire in a stone surround, a hearthstone in front
    const P = rr(-L / 2 + 0.04, -0.3, L - 0.08, 0.52, 0.05);
    shadow(P, 0.06);
    body(P, stn, 0.04);
    c.strokeStyle = mixX(stn, '#000000', 0.35);
    c.globalAlpha = 0.5;
    c.lineWidth = ow * 0.6;
    for (let k = 1; k < 4; k++) ln(-L / 2 + 0.06, -0.3 + k * 0.13, L / 2 - 0.06, -0.3 + k * 0.13);
    c.globalAlpha = 1;
    const F = rr(-L / 2 + 0.2, -0.27, L - 0.4, 0.3, 0.05);
    c.fillStyle = '#2a2320';
    c.fill(F);
    const g = c.createRadialGradient(0, -0.1, 0, 0, -0.1, 0.22 + L * 0.12);
    g.addColorStop(0, '#ffe08a');
    g.addColorStop(0.45, '#f08a2c');
    g.addColorStop(1, 'rgba(160,40,10,0)');
    c.save();
    c.clip(F);
    c.fillStyle = g;
    c.fillRect(-L / 2, -0.3, L, 0.36);
    c.restore();
    c.lineWidth = ow;
    c.strokeStyle = ink;
    c.stroke(F);
    const A = rr(-L / 2 + 0.1, 0.22, L - 0.2, 0.12, 0.03);
    c.fillStyle = litC(stn, 0.25, lk);
    c.fill(A);
    c.lineWidth = ow * 0.8;
    c.stroke(A);
  } else if (t === 'Fk') {
    const P = rr(-L / 2 + 0.04, -0.24, L - 0.08, 0.48, 0.04);
    shadow(P);
    body(P, dk, 0.04);
    const T = rr(-L / 2 + 0.09, -0.19, L - 0.18, 0.38, 0.03);
    c.fillStyle = litC(wd, 0.15, lk);
    c.fill(T);
    for (let k = 0; k < Math.round(L * 1.5); k++) {
      dot((rg(10 + k) - 0.5) * (L - 0.4), (rg(20 + k) - 0.5) * 0.2, 0.055, rg(30 + k) < 0.6 ? '#cfc6b0' : '#7a5a38');
      c.lineWidth = ow * 0.5;
      c.strokeStyle = ink;
      c.stroke();
    }
  } else if (t === 'Fr') {
    const D2 = p.D || 1.6,
      P = rr(-L / 2, -D2 / 2, L, D2, 0.06),
      c2 = mixX(cloth, '#f0dfb0', 0.45);
    c.fillStyle = cloth;
    c.fill(P);
    c.strokeStyle = c2;
    c.lineWidth = 0.06;
    c.stroke(rr(-L / 2 + 0.12, -D2 / 2 + 0.12, L - 0.24, D2 - 0.24, 0.04));
    c.lineWidth = 0.025;
    c.stroke(rr(-L / 2 + 0.26, -D2 / 2 + 0.26, L - 0.52, D2 - 0.52, 0.03));
    c.fillStyle = mixX(cloth, '#000000', 0.22);
    const nd = Math.max(1, Math.round(L - 0.6));
    for (let k = 0; k < nd; k++) {
      const x = -L / 2 + 0.3 + ((k + 0.5) * (L - 0.6)) / nd,
        hh = Math.min(0.32, (D2 - 0.6) / 2);
      c.beginPath();
      c.moveTo(x, -hh);
      c.lineTo(x + 0.18, 0);
      c.lineTo(x, hh);
      c.lineTo(x - 0.18, 0);
      c.closePath();
      c.fill();
    }
    c.strokeStyle = c2;
    c.lineWidth = 0.02;
    const nf = Math.round(D2 * 8);
    for (let k = 0; k < nf; k++) {
      const y = -D2 / 2 + 0.05 + (k * (D2 - 0.1)) / Math.max(1, nf - 1);
      ln(-L / 2 - 0.06, y, -L / 2, y);
      ln(L / 2, y, L / 2 + 0.06, y);
    }
    c.globalAlpha = 0.4;
    c.lineWidth = ow * 0.8;
    c.strokeStyle = ink;
    c.stroke(P);
    c.globalAlpha = 1;
  } else if (t === 'Fa') {
    const P = rr(-L / 2 + 0.08, -0.3, L - 0.16, 0.56, 0.04);
    shadow(P, 0.09);
    body(P, mixX(stn, '#ffffff', 0.15), 0.05);
    c.fillStyle = p.v === 1 ? '#5a2d6b' : '#8e2f2f';
    c.fillRect(-L / 2 + 0.08, -0.08, L - 0.16, 0.16);
    c.fillStyle = '#d8b54a';
    c.fillRect(-L / 2 + 0.08, -0.085, L - 0.16, 0.025);
    c.fillRect(-L / 2 + 0.08, 0.06, L - 0.16, 0.025);
    for (const sx of [-1, 1]) {
      dot(sx * (L / 2 - 0.2), -0.18, 0.05, '#efe6c8');
      dot(sx * (L / 2 - 0.2), -0.18, 0.025, '#ffcc55');
    }
    const Bk = rr(-0.12, -0.25, 0.24, 0.15, 0.02);
    c.fillStyle = '#5b3a22';
    c.fill(Bk);
    c.lineWidth = ow * 0.6;
    c.strokeStyle = ink;
    c.stroke(Bk);
  } else if (t === 'Fd') {
    const P = rr(-0.42, -0.28, 0.84, 0.5, 0.04);
    shadow(P);
    body(P, wd);
    c.fillStyle = '#ede4cf';
    c.save();
    c.translate(-0.1, -0.04);
    c.rotate((rg(3) - 0.5) * 0.5);
    c.fillRect(-0.14, -0.1, 0.28, 0.2);
    c.restore();
    dot(0.24, -0.12, 0.045, '#1f1a2a');
    c.strokeStyle = '#e8e0d0';
    c.lineWidth = 0.02;
    ln(0.24, -0.12, 0.33, -0.24);
  } else if (t === 'Fw') {
    const P = rr(-0.44, -0.24, 0.88, 0.48, 0.03);
    shadow(P, 0.1);
    body(P, dk, 0.05);
    c.strokeStyle = ink;
    c.lineWidth = ow * 0.8;
    ln(0, -0.22, 0, 0.22);
    dot(-0.06, 0.12, 0.025, '#c9b27a');
    dot(0.06, 0.12, 0.025, '#c9b27a');
  } else if (t === 'Fx') {
    const P = rr(-0.32, -0.2, 0.64, 0.4, 0.06);
    shadow(P);
    body(P, wd, 0.04);
    c.strokeStyle = '#3a3530';
    c.lineWidth = 0.05;
    ln(-0.18, -0.2, -0.18, 0.2);
    ln(0.18, -0.2, 0.18, 0.2);
    c.fillStyle = '#c4a24a';
    c.fillRect(-0.05, 0.12, 0.1, 0.08);
  } else if (t === 'Fo') {
    const P = new Path2D();
    P.arc(0, 0, 0.3, 0, 7);
    shadow(P);
    body(P, wd, 0.03);
    c.strokeStyle = dk;
    c.lineWidth = ow * 0.6;
    c.beginPath();
    c.arc(0, 0, 0.18, 0, 7);
    c.stroke();
    const A = new Path2D();
    A.moveTo(-0.28, -0.1);
    A.lineTo(0.12, -0.1);
    A.quadraticCurveTo(0.36, -0.06, 0.4, 0);
    A.quadraticCurveTo(0.36, 0.06, 0.12, 0.1);
    A.lineTo(-0.28, 0.1);
    A.closePath();
    body(A, '#4a4d52', 0.03);
  } else if (t === 'Fg') {
    const P = rr(-L / 2 + 0.04, -0.42, L - 0.08, 0.78, 0.06);
    shadow(P, 0.08);
    body(P, mixX(stn, '#6b4a3a', 0.35), 0.05);
    const C = new Path2D();
    C.ellipse(0, -0.02, L * 0.28, 0.22, 0, 0, 7);
    c.fillStyle = '#231a17';
    c.fill(C);
    const g = c.createRadialGradient(0, -0.02, 0, 0, -0.02, L * 0.3);
    g.addColorStop(0, '#ffd27a');
    g.addColorStop(0.5, '#e8641e');
    g.addColorStop(1, 'rgba(90,20,8,.2)');
    c.save();
    c.clip(C);
    c.fillStyle = g;
    c.fillRect(-L / 2, -0.3, L, 0.6);
    c.restore();
    c.lineWidth = ow;
    c.strokeStyle = ink;
    c.stroke(C);
    const B = new Path2D();
    B.moveTo(L / 2 - 0.04, 0.08);
    B.lineTo(L / 2 + 0.3, -0.06);
    B.lineTo(L / 2 + 0.3, 0.24);
    B.closePath();
    body(B, '#6e4a32', 0.02);
  } else if (t === 'Fq') {
    const n = 2 + Math.floor(rg(2) * 3);
    for (let k = 0; k < n; k++) {
      const x = (rg(10 + k) - 0.5) * 0.4,
        y = (rg(20 + k) - 0.5) * 0.4,
        R = 0.15 + rg(30 + k) * 0.06,
        P = new Path2D();
      P.ellipse(x, y, R, R * 0.85, rg(40 + k) * 3, 0, 7);
      shadow(P, 0.05);
      body(P, '#b59d6c', 0.03, 1.2);
      c.strokeStyle = mixX('#b59d6c', '#000000', 0.4);
      c.lineWidth = ow * 0.7;
      ln(x - 0.03, y - R * 0.4, x + 0.04, y - R * 0.2);
    }
  } else if (t === 'Fm') {
    const P = rr(-0.42, -0.12, 0.84, 0.14, 0.02);
    shadow(P);
    body(P, dk, 0.02);
    c.strokeStyle = '#7d7a75';
    c.lineWidth = 0.035;
    for (let k = 0; k < 4; k++) {
      const x = -0.32 + k * 0.21;
      ln(x, -0.18, x + (rg(k) - 0.5) * 0.06, 0.12);
    }
    c.lineWidth = ow;
    dot(-0.22, 0.17, 0.11, '#8b3a2e');
    c.strokeStyle = ink;
    c.stroke();
    dot(0.2, 0.17, 0.11, '#3e5a7a');
    c.stroke();
  } else if (t === 'Fl') {
    // a length of tramway: sleepers and two rails
    const n = Math.max(1, Math.round(L / 0.42));
    c.strokeStyle = litC(dk, -0.05, lk);
    c.lineWidth = 0.12;
    c.lineCap = 'butt';
    for (let k = 0; k < n; k++) {
      const x = -L / 2 + ((k + 0.5) * L) / n;
      ln(x, -0.34 + rg(k) * 0.05, x + (rg(k + 9) - 0.5) * 0.05, 0.34 - rg(k + 5) * 0.05);
    }
    for (const y of [-0.21, 0.21]) {
      c.strokeStyle = shc;
      c.lineWidth = 0.1;
      ln(-L / 2 - Ly * 0, y + 0.03, L / 2, y + 0.03);
      c.strokeStyle = '#5d5a57';
      c.lineWidth = 0.07;
      ln(-L / 2, y, L / 2, y);
      c.strokeStyle = '#9a958c';
      c.lineWidth = 0.022;
      ln(-L / 2, y - 0.015, L / 2, y - 0.015);
    }
  } else if (t === 'Fj') {
    // a treadwheel crane: a framed post and wheel, its arm out along +x, a load on the rope
    const J = rr(-0.2, -0.09, L + 0.1, 0.18, 0.03);
    c.save();
    c.translate(-Lx * 0.3, -Ly * 0.3);
    c.fillStyle = shc;
    c.fill(J);
    c.restore();
    const B = rr(-0.72, -0.6, 1.2, 1.2, 0.05);
    shadow(B, 0.16);
    body(B, wd, 0.05);
    c.strokeStyle = dk;
    c.lineWidth = 0.05;
    for (const y of [-0.3, 0, 0.3]) ln(-0.7, y, 0.46, y);
    const Wh = rr(-0.6, -0.5, 0.5, 1, 0.06);
    shadow(Wh, 0.12);
    body(Wh, mixX(wd, '#c9a56b', 0.35), 0.05);
    c.lineWidth = 0.035;
    for (let k = 1; k < 8; k++) ln(-0.6, -0.5 + k * 0.125, -0.1, -0.5 + k * 0.125);
    body(J, dk, 0.03);
    c.strokeStyle = ink;
    c.lineWidth = ow;
    ln(0.05, -0.5, L * 0.5, -0.05);
    ln(0.05, 0.5, L * 0.5, 0.05);
    c.lineWidth = 0.03;
    c.strokeStyle = '#cdbb92';
    ln(0.1, 0, L - 0.1, 0);
    const X = rr(L - 0.34, -0.27, 0.54, 0.54, 0.03);
    c.save();
    c.translate(-Lx * 0.35, -Ly * 0.35);
    c.fillStyle = shc;
    c.fill(X);
    c.restore();
    body(X, mixX(wd, '#b58a55', 0.5), 0.05);
    c.strokeStyle = '#cdbb92';
    c.lineWidth = 0.03;
    ln(L - 0.34, 0, L + 0.2, 0);
    ln(L - 0.07, -0.27, L - 0.07, 0.27);
  } else if (t === 'Fi') {
    // a water wheel seen from above, turning along x, its axle in to the mill on -y
    const A = rr(-0.07, -0.75, 0.14, 0.8, 0.02);
    body(A, dk, 0.02);
    const P = rr(-L / 2, -0.3, L, 0.6, 0.05);
    shadow(P, 0.12);
    body(P, mixX(wd, '#5e6b58', 0.25), 0.05);
    c.strokeStyle = dk;
    c.lineWidth = 0.05;
    const n = Math.round(L / 0.24);
    for (let k = 1; k < n; k++) {
      const x = (L / 2) * Math.sin((k / n - 0.5) * Math.PI);
      ln(x, -0.29, x, 0.29);
    }
    c.strokeStyle = ink;
    c.lineWidth = ow;
    ln(-L / 2, -0.2, L / 2, -0.2);
    ln(-L / 2, 0.2, L / 2, 0.2);
  }
  c.restore();
}
function furnProps(c, z, ox, oy, list, lx, ly, lk, zq) {
  if (!list.length) return;
  list.sort((a, b) => (a.t === 'Fr' ? 0 : 1) - (b.t === 'Fr' ? 0 : 1) || a.y - b.y);
  for (const p of list) {
    const E = furnE(p) * p.s * z + 3,
      n = Math.ceil((2 * E * zq) / z);
    if (!zq || n > 1024) {
      furnArt(c, p, z, ox, oy, lx, ly, lk);
      continue;
    }
    const key = [p.t, p.sd, Math.round(p.s * 100), (p.a || 0).toFixed(3), p.L, p.D, p.v, $('#pol').value].join('|');
    propPic(c, p, z, ox, oy, key, E, n, th, lx, ly, (g, x, y) => furnArt(g, p, z, x, y, lx, ly, lk));
  }
}

// ----- Which buildings have their roof on, and their footprints as rectangles (the roofs are drawn in 21b-roof-art) -----
const RRC = new Map();
const roofOn = b => {
    const m = $('#rfm').value;
    return m === 'a' || (m === 'p' && !!b.roof);
  },
  bRoofed = id => {
    const b = bById(id);
    return !!b && roofOn(b);
  },
  roofHash = () => {
    let h = $('#rfm').value === 'a' ? 11 : 7;
    for (const b of BL)
      if (roofOn(b)) h = (h * 31 + b.x0 * 7 + b.y0 * 13 + b.x1 * 3 + b.y1 * 5 + (b.mk ? b.mk.length : 0)) | 0;
    return h;
  };
// the footprint as rectangles, biggest first (an L gives two, a T three)
function bRects(b) {
  const w = b.x1 - b.x0 + 1,
    h = b.y1 - b.y0 + 1,
    m = b.mk && b.mk.length === w * h ? b.mk : '1'.repeat(w * h),
    key = b.x0 + ',' + b.y0 + ',' + w + ',' + m;
  let o = RRC.get(key);
  if (o) return o;
  const av = Uint8Array.from(m, ch => (ch === '1' ? 1 : 0));
  o = [];
  for (let it = 0; it < 8; it++) {
    let best = null,
      ba = 0;
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        if (!av[y * w + x]) continue;
        let mw = w - x;
        for (let yy = y; yy < h; yy++) {
          let ww = 0;
          while (ww < mw && av[yy * w + x + ww]) ww++;
          if (!ww) break;
          mw = ww;
          const A = ww * (yy - y + 1);
          if (A > ba) {
            ba = A;
            best = [x, y, x + ww - 1, yy];
          }
        }
      }
    if (!best) break;
    for (let y = best[1]; y <= best[3]; y++) for (let x = best[0]; x <= best[2]; x++) av[y * w + x] = 0;
    o.push([best[0] + b.x0, best[1] + b.y0, best[2] + b.x0, best[3] + b.y0]);
  }
  if (RRC.size > 2000) RRC.clear();
  RRC.set(key, o);
  return o;
}

// ----- Buildings tool: Draw, Edit and Street -----
const BT = new Set(['bdraw', 'bedit', 'bstreet']),
  bScr = (x, y) => [view.x + x * view.z, view.y + y * view.z];
function bCorner(b, sx, sy) {
  const P = [
    [b.x0, b.y0],
    [b.x1 + 1, b.y0],
    [b.x1 + 1, b.y1 + 1],
    [b.x0, b.y1 + 1]
  ];
  for (let k = 0; k < 4; k++) {
    const [X, Y] = bScr(P[k][0], P[k][1]);
    if (Math.hypot(sx - X, sy - Y) < 11) return k;
  }
  return -1;
}
function bDown(e, q) {
  const r = cv.getBoundingClientRect(),
    sx = e.clientX - r.left,
    sy = e.clientY - r.top;
  if (tool !== 'bedit') {
    BDR = {m: tool === 'bdraw' ? 'draw' : 'street', q0: q, q};
    renderOv();
    return;
  }
  const sel = bById(BSEL);
  if (sel) {
    const k = bCorner(sel, sx, sy);
    if (k >= 0) {
      BDR = {m: 'rs', k, q0: q, q, r0: [sel.x0, sel.y0, sel.x1, sel.y1]};
      return;
    }
  }
  const h = bldAt(q);
  BSEL = h ? h.id : null;
  if (h) BDR = {m: 'move', q0: q, q, r0: [h.x0, h.y0, h.x1, h.y1]};
  bUI();
  renderOv();
}
// the rectangle that drag D_ (the one in progress) gives
function bDrag(D_ = BDR) {
  const f = Math.floor;
  if (!D_) return null;
  if (D_.m === 'draw')
    return [
      Math.min(f(D_.q0.x), f(D_.q.x)),
      Math.min(f(D_.q0.y), f(D_.q.y)),
      Math.max(f(D_.q0.x), f(D_.q.x)),
      Math.max(f(D_.q0.y), f(D_.q.y))
    ];
  if (!D_.r0) return null;
  const [a, b, c2, d] = D_.r0;
  if (D_.m === 'move') {
    const dx = Math.round(D_.q.x - D_.q0.x),
      dy = Math.round(D_.q.y - D_.q0.y);
    return [a + dx, b + dy, c2 + dx, d + dy];
  }
  const X = Math.round(D_.q.x),
    Y = Math.round(D_.q.y);
  let x0 = a,
    y0 = b,
    x1 = c2,
    y1 = d;
  if (D_.k === 0 || D_.k === 3) x0 = Math.min(X, c2 - 3);
  else x1 = Math.max(X - 1, a + 3);
  if (D_.k < 2) y0 = Math.min(Y, d - 3);
  else y1 = Math.max(Y - 1, b + 3);
  return [x0, y0, x1, y1];
}
const bBad = (R, ex) => R[0] < 0 || R[1] < 0 || R[2] >= W || R[3] >= H || bHits(R[0], R[1], R[2], R[3], ex);
function bMove(e, q) {
  if (!BDR) {
    let cu = '';
    if (tool === 'bedit') {
      const r = cv.getBoundingClientRect(),
        sel = bById(BSEL),
        k = sel ? bCorner(sel, e.clientX - r.left, e.clientY - r.top) : -1;
      cu = k >= 0 ? (k % 2 ? 'nesw-resize' : 'nwse-resize') : bldAt(q) ? 'move' : '';
    } else cu = 'crosshair';
    cv.style.cursor = cu;
    renderOv();
    return;
  }
  BDR.q = q;
  renderOv();
}
function bUp() {
  const D_ = BDR;
  BDR = null;
  if (!D_) return;
  if (D_.m === 'street') {
    if (Math.hypot(D_.q.x - D_.q0.x, D_.q.y - D_.q0.y) < 3) {
      renderOv();
      return;
    }
    push();
    const n = bStreet(D_.q0, D_.q);
    render();
    autosave();
    flash('Street laid' + (n ? ', with ' + n + ' building' + (n > 1 ? 's' : '') : '') + '.');
    return;
  }
  const R = bDrag(D_);
  if (!R) {
    renderOv();
    return;
  }
  const [x0, y0, x1, y1] = R;
  if (D_.m === 'draw') {
    const w = x1 - x0 + 1,
      h = y1 - y0 + 1;
    if (w < 4 || h < 4) {
      if (w > 1 || h > 1) flash('A building needs at least 4×4 squares.');
      renderOv();
      return;
    }
    if (bBad(R, null)) {
      flash(bHits(x0, y0, x1, y1, null) ? 'That overlaps another building.' : 'Keep the building on the map.');
      renderOv();
      return;
    }
    push();
    const k = $('#bkind').value === 'auto' ? bAutoKind(w, h, Math.random()) : $('#bkind').value,
      b = bNew({k, x0, y0, x1, y1, fu: +$('#bfur').value});
    BL.push(b);
    bBuild(b);
    BSEL = b.id;
    render();
    autosave();
    setTool('bedit');
    return;
  }
  const b = bById(BSEL);
  if (!b || (x0 === b.x0 && y0 === b.y0 && x1 === b.x1 && y1 === b.y1)) {
    renderOv();
    return;
  }
  if (bBad(R, b.id)) {
    flash(bHits(x0, y0, x1, y1, b.id) ? 'That overlaps another building.' : 'Keep the building on the map.');
    renderOv();
    return;
  }
  push();
  bRestore(b);
  Object.assign(b, {x0, y0, x1, y1});
  bBuild(b);
  render();
  autosave();
  bUI();
}
function bPrev(c) {
  const z = view.z;
  c.save();
  c.lineJoin = 'round';
  const box = (R, col, w, dash) => {
      const [X, Y] = bScr(R[0], R[1]),
        [X2, Y2] = bScr(R[2] + 1, R[3] + 1);
      c.setLineDash(dash || []);
      c.strokeStyle = 'rgba(0,0,0,.55)';
      c.lineWidth = w + 2;
      c.strokeRect(X, Y, X2 - X, Y2 - Y);
      c.strokeStyle = col;
      c.lineWidth = w;
      c.strokeRect(X, Y, X2 - X, Y2 - Y);
      c.setLineDash([]);
    },
    label = (tx, X, Y) => {
      c.font = 'bold 13px system-ui,sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.lineWidth = 3;
      c.strokeStyle = 'rgba(0,0,0,.75)';
      c.strokeText(tx, X, Y);
      c.fillStyle = '#fff';
      c.fillText(tx, X, Y);
    };
  if (tool === 'bedit') {
    for (const b of BL) if (b.id !== BSEL) box([b.x0, b.y0, b.x1, b.y1], 'rgba(255,255,255,.55)', 1, [4, 4]);
    if (hv && !BDR) {
      const h = bldAt(hv);
      if (h && h.id !== BSEL) box([h.x0, h.y0, h.x1, h.y1], '#fff', 1.5, [6, 3]);
    }
    const s = bById(BSEL);
    if (s && !BDR) {
      box([s.x0, s.y0, s.x1, s.y1], '#ffd24a', 2);
      for (const [x, y] of [
        [s.x0, s.y0],
        [s.x1 + 1, s.y0],
        [s.x1 + 1, s.y1 + 1],
        [s.x0, s.y1 + 1]
      ]) {
        const [X, Y] = bScr(x, y);
        c.fillStyle = '#fff';
        c.strokeStyle = '#1b1b1b';
        c.lineWidth = 2;
        c.beginPath();
        c.rect(X - 5, Y - 5, 10, 10);
        c.fill();
        c.stroke();
      }
    }
  }
  if (BDR && BDR.m !== 'street') {
    const R = bDrag();
    if (R) {
      const small = BDR.m === 'draw' && (R[2] - R[0] < 3 || R[3] - R[1] < 3),
        bad = small || bBad(R, BDR.m === 'draw' ? null : BSEL),
        [X, Y] = bScr(R[0], R[1]),
        [X2, Y2] = bScr(R[2] + 1, R[3] + 1),
        w = R[2] - R[0] + 1,
        h = R[3] - R[1] + 1;
      c.fillStyle = bad ? 'rgba(220,60,40,.18)' : 'rgba(255,210,74,.15)';
      c.fillRect(X, Y, X2 - X, Y2 - Y);
      box(R, bad ? '#ff6a50' : '#ffd24a', 2, [6, 3]);
      label(w + '×' + h + '  (' + w * 5 + '×' + h * 5 + ' ft)', (X + X2) / 2, (Y + Y2) / 2);
    }
  }
  if (BDR && BDR.m === 'street') {
    const [X, Y] = bScr(BDR.q0.x, BDR.q0.y),
      [X2, Y2] = bScr(BDR.q.x, BDR.q.y);
    c.lineCap = 'round';
    c.strokeStyle = 'rgba(255,210,74,.35)';
    c.lineWidth = +$('#swd').value * z;
    c.beginPath();
    c.moveTo(X, Y);
    c.lineTo(X2, Y2);
    c.stroke();
    c.strokeStyle = '#ffd24a';
    c.lineWidth = 2;
    c.setLineDash([6, 4]);
    c.stroke();
    c.setLineDash([]);
    label(Math.round(Math.hypot(BDR.q.x - BDR.q0.x, BDR.q.y - BDR.q0.y) * 5) + ' ft', (X + X2) / 2, (Y + Y2) / 2 - 16);
  }
  c.restore();
}
function bUI() {
  if (tool !== 'bedit') return;
  const b = bById(BSEL);
  $('#bdo').hidden = !b;
  if (!b) {
    $('#bdsel').textContent = BL.length
      ? 'Click a building to select it.'
      : 'No buildings yet. Draw one, lay a street, or generate a Village or Town quarter scene.';
    return;
  }
  const Dk = BKD[b.k] || BKD.house,
    w = b.x1 - b.x0 + 1,
    h = b.y1 - b.y0 + 1,
    n = b.nr || 1;
  $('#bdsel').textContent =
    Dk.n + ': ' + w + '×' + h + ' squares (' + w * 5 + '×' + h * 5 + ' ft), ' + n + ' room' + (n > 1 ? 's' : '') + '.';
  $('#bdk').value = b.k;
  $('#bdr').value = b.rooms == null ? '' : b.rooms;
  $('#bdd').value = b.door;
  $('#bdm').value = b.mat || '';
  $('#bdfl').value = b.fl == null ? '' : b.fl;
  $('#bdfu').value = b.fu;
  $('#bdrt').value = b.rt || '';
  $('#bdro').checked = !!b.roof;
  $('#bdrn').checked = !!b.ruin;
}
const bEdit = (f, rb) => {
  const b = bById(BSEL);
  if (!b) return;
  const l = lookGet();
  push();
  f(b);
  lookOn(l);
  if (rb !== false) bBuild(b);
  render();
  autosave();
  bUI();
};
function bDel() {
  const b = bById(BSEL);
  if (!b) return;
  push();
  bRestore(b);
  BL = BL.filter(q => q !== b);
  BSEL = null;
  render();
  autosave();
  bUI();
}
BKO.forEach(k => {
  for (const id of ['bkind', 'bdk']) {
    const o = document.createElement('option');
    o.value = k;
    o.textContent = BKD[k].n;
    $('#' + id).append(o);
  }
});
const nv = v => (v === '' ? null : +v);
$('#bdl').onclick = () =>
  bEdit(b => {
    b.sd = (Math.random() * 1e6) | 0;
  });
$('#bdf2').onclick = () =>
  bEdit(b => {
    b.fs = (Math.random() * 1e6) | 0;
    if (!+b.fu) b.fu = 1;
  });
$('#bdx').onclick = bDel;
$('#bdk').onchange = () =>
  bEdit(b => {
    b.k = $('#bdk').value;
  });
$('#bdr').onchange = () =>
  bEdit(b => {
    b.rooms = nv($('#bdr').value);
  });
$('#bdd').onchange = () =>
  bEdit(b => {
    b.door = +$('#bdd').value;
  });
$('#bdm').onchange = () =>
  bEdit(b => {
    b.mat = nv($('#bdm').value);
  });
$('#bdfl').onchange = () =>
  bEdit(b => {
    b.fl = nv($('#bdfl').value);
  });
$('#bdfu').onchange = () =>
  bEdit(b => {
    b.fu = +$('#bdfu').value;
  });
$('#bdrn').onchange = () =>
  bEdit(b => {
    b.ruin = $('#bdrn').checked ? 1 : 0;
  });
$('#bdrt').onchange = () =>
  bEdit(b => {
    const v = $('#bdrt').value;
    if (v) b.rt = v;
    else delete b.rt;
    b.roof = 1;
    if ($('#rfm').value === 'n') $('#rfm').value = 'p';
  }, false);
$('#bdro').onchange = () =>
  bEdit(b => {
    b.roof = $('#bdro').checked ? 1 : 0;
    if ($('#rfm').value !== 'p') {
      $('#rfm').value = 'p';
      flash('Roofs are now set per building (Look ▸ Buildings).');
    }
  }, false);
const allRoofs = v => {
  if (!BL.length) {
    flash('No buildings yet.');
    return;
  }
  const l = lookGet();
  push();
  BL.forEach(b => (b.roof = v));
  $('#rfm').value = 'p';
  lookOn(l);
  render();
  autosave();
  bUI();
};
$('#brA').onclick = () => allRoofs(1);
$('#brN').onclick = () => allRoofs(0);
$('#rfm').oninput = () => {
  render();
  autosave();
};
