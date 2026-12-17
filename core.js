// Semua perhitungan (tanpa DOM), dipakai peramban dan Node.
const VARS = ['temp', 'wt', 'sm', 'rf'];
const LEVELS = [
  { name: 'Rendah',  color: '#2e7d4f', action: 'Pantau rutin dan rawat sekat kanal.' },
  { name: 'Sedang',  color: '#a87b00', action: 'Tambah frekuensi patroli, periksa sekat kanal, ingatkan warga tidak membakar.' },
  { name: 'Tinggi',  color: '#c4540f', action: 'Siagakan regu dan pompa, lakukan pembasahan di blok kering.' },
  { name: 'Ekstrem', color: '#b3261e', action: 'Aktifkan posko siaga, patroli harian, pembasahan segera, koordinasi dengan BPBD.' }
];

function parseCSV(text) {
  return text.split(/[\r\n]+/).slice(1).filter(Boolean).map(line => {
    const c = line.split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/).map(s => {
      s = s.replace(/"/g, '').trim().replace(',', '.'); // desimal koma
      return s === '' || isNaN(s) ? null : Number(s);
    });
    return { day: c[0], temp: c[1], wt: c[2], sm: c[3], rf: c[4] };
  });
}

const known = a => a.map((v, i) => [i, v]).filter(p => p[1] !== null);

function linear(a) {
  const k = known(a);
  return a.map((v, i) => {
    if (v !== null) return v;
    const hi = k.findIndex(p => p[0] > i);
    if (hi === 0) return k[0][1];
    if (hi < 0) return k[k.length - 1][1];
    const [x0, y0] = k[hi - 1], [x1, y1] = k[hi];
    return y0 + (y1 - y0) * (i - x0) / (x1 - x0);
  });
}

// Spline kubik natural (algoritma Thomas)
function spline(a) {
  const k = known(a), n = k.length, x = k.map(p => p[0]), y = k.map(p => p[1]);
  const m = Array(n).fill(0), c = Array(n).fill(0), d = Array(n).fill(0);
  for (let i = 1; i < n - 1; i++) {
    const h0 = x[i] - x[i-1], h1 = x[i+1] - x[i];
    const piv = 2 * (h0 + h1) - h0 * c[i-1];
    c[i] = h1 / piv;
    d[i] = (6 * ((y[i+1] - y[i]) / h1 - (y[i] - y[i-1]) / h0) - h0 * d[i-1]) / piv;
  }
  for (let i = n - 2; i > 0; i--) m[i] = d[i] - c[i] * m[i+1];
  return a.map((v, t) => {
    if (v !== null) return v;
    if (t < x[0]) return y[0];
    if (t > x[n-1]) return y[n-1];
    const i = x.findIndex(q => q > t) - 1, h = x[i+1] - x[i];
    const A = (x[i+1] - t) / h, B = 1 - A;
    return A*y[i] + B*y[i+1] + ((A**3 - A) * m[i] + (B**3 - B) * m[i+1]) * h*h / 6;
  });
}

const mean = a => a.reduce((s, v) => s + v, 0) / a.length;

function movingAvg(a) {
  return a.map((v, i) => {
    if (v !== null) return v;
    for (let w = 3; ; w++) {
      const near = a.slice(Math.max(0, i - w), i + w + 1).filter(q => q !== null);
      if (near.length) return mean(near);
    }
  });
}

const METHODS = { 'Linier': linear, 'Spline kubik': spline, 'Rata-rata bergerak': movingAvg };

// Sembunyikan 10% data yang diketahui, 30 ulangan, acakan berbenih tetap
function evaluate(a) {
  let seed = 42;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const idx = known(a).map(p => p[0]), sum = {};
  for (let r = 0; r < 30; r++) {
    const hide = new Set();
    while (hide.size < Math.round(idx.length * 0.1)) hide.add(idx[Math.floor(rand() * idx.length)]);
    const masked = a.map((v, i) => hide.has(i) ? null : v);
    for (const [name, fn] of Object.entries(METHODS)) {
      const out = fn(masked), s = sum[name] ??= { se: 0, n: 0, ape: 0, m: 0 };
      for (const i of hide) {
        s.se += (out[i] - a[i]) ** 2; s.n++;
        if (a[i] !== 0) { s.ape += Math.abs((out[i] - a[i]) / a[i]); s.m++; }
      }
    }
  }
  return Object.entries(sum).map(([name, s]) =>
    ({ name, rmse: Math.sqrt(s.se / s.n), mape: 100 * s.ape / s.m }))
    .sort((p, q) => p.rmse - q.rmse);
}

// Regresi linier pada n titik terakhir, diproyeksikan h langkah
function forecast(a, n = 7, h = 4) {
  const y = a.slice(-n), xm = (y.length - 1) / 2, ym = mean(y);
  let num = 0, den = 0;
  y.forEach((v, i) => { num += (i - xm) * (v - ym); den += (i - xm) ** 2; });
  const b = den ? num / den : 0;
  return Array.from({ length: h }, (_, k) => ym + b * (y.length + k - xm));
}

function classify(wt, sm, rain7) {
  let level = wt >= -0.4 ? 0 : wt >= -0.7 ? 1 : wt >= -1.0 ? 2 : 3;
  if (sm < 40) level++;
  if (rain7 >= 0.01) level--;
  return Math.max(0, Math.min(3, level));
}

if (typeof module !== 'undefined') module.exports = { parseCSV, linear, evaluate, forecast, METHODS, VARS };
