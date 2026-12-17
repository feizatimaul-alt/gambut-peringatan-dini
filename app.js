const $ = id => document.getElementById(id);
const fmt = (v, d = 3) => v === null ? 'hilang' : v.toFixed(d).replace('.', ',');
const row = (cells, tag = 'td') => '<tr>' + cells.map(c => `<${tag}>${c}</${tag}>`).join('') + '</tr>';
let data, cols, best, filled;

function load(text) {
  const parsed = parseCSV(text);
  if (parsed.length < 14 || VARS.some(v => parsed.filter(r => typeof r[v] === 'number').length < 10))
    return alert('CSV tidak cocok. Urutan kolom: hari, suhu, muka air, kelembapan, hujan.');
  data = parsed; cols = {}; best = {}; filled = {};
  const scores = [];
  for (const v of VARS) {
    cols[v] = data.map(r => r[v] ?? null);
    const res = evaluate(cols[v]);
    best[v] = METHODS[res[0].name];
    filled[v] = best[v](cols[v]);
    res.forEach((s, i) => scores.push(row([v.toUpperCase(), s.name + (i ? '' : ' (terbaik)'),
      fmt(s.rmse, 4), v === 'rf' ? 'tidak bermakna (nilai dekat 0)' : fmt(s.mape, 2) + '%'])));
  }
  $('eval').innerHTML = row(['Variabel', 'Metode', 'RMSE', 'MAPE'], 'th') + scores.join('');
  $('data').innerHTML = row(['Hari', 'Suhu', 'WT', 'SM', 'Hujan'], 'th') + data.map((r, i) =>
    '<tr><td>' + r.day + '</td>' + VARS.map(v =>
      `<td class="${cols[v][i] === null ? 'miss' : ''}">${fmt(cols[v][i])}</td>`).join('') + '</tr>').join('');
  $('origin').max = $('origin').value = data.length;
  warn(); chart();
}

function warn() {
  const t = +$('origin').value;
  const [wt, sm, rf] = ['wt', 'sm', 'rf'].map(v => best[v](cols[v].slice(0, t))); // tanpa data masa depan
  const rain = mean(rf.slice(-7));
  const fw = forecast(wt), fs = forecast(sm);
  const steps = [[wt[t-1], sm[t-1]], ...fw.map((w, i) => [w, fs[i]])]
    .map(([w, s], i) => ({ i, w, s, level: classify(w, s, rain) }));
  const top = Math.max(...steps.slice(1).map(s => s.level)), L = LEVELS[top];
  const first = steps.slice(1).find(s => s.level === top).i;
  $('day').value = data[t-1].day;
  $('banner').style.background = L.color;
  $('banner').innerHTML = `<b>Peringatan ${L.name}</b> mulai langkah ${first} dari 4.<br>${L.action}`;
  $('timeline').innerHTML = steps.map(s => {
    const l = LEVELS[s.level], real = s.i ? cols.wt[t - 1 + s.i] : null;
    return `<li style="border-color:${l.color}">${s.i ? 'Hari +' + s.i : 'Hari ini'}<b>${l.name}</b>
      WT ${fmt(s.w, 2)} m<br>SM ${fmt(s.s, 1)}<br><small>${l.action}</small>
      ${typeof real === 'number' ? `<br><small>WT aktual: ${fmt(real, 2)} m</small>` : ''}</li>`;
  }).join('');
}

function chart() {
  const v = $('variable').value, raw = cols[v], out = METHODS[$('method').value](raw);
  const all = v === 'wt' ? [...out, -0.4, 0] : out;
  const lo = Math.min(...all), hi = Math.max(...all);
  const x = i => 45 + i * 645 / (raw.length - 1), y = q => 230 - (q - lo) / (hi - lo || 1) * 215;
  let svg = [0, .25, .5, .75, 1].map(f => { const q = lo + f * (hi - lo);
    return `<text x="4" y="${y(q) + 4}">${fmt(q, 2)}</text>`; }).join('');
  raw.forEach((q, i) => { if (q === null) svg += `<path d="M${x(i)} 15V230" stroke="#d6336c" opacity=".45" stroke-width="3"/>`; });
  svg += `<polyline fill="none" stroke="#2b8ab0" stroke-width="2" points="${out.map((q, i) => x(i) + ',' + y(q))}"/>`;
  raw.forEach((q, i) => { if (q === null) svg += `<circle cx="${x(i)}" cy="${y(out[i])}" r="4" fill="#f08c00"><title>Hari ${data[i].day}: ${fmt(out[i])}</title></circle>`; });
  if (v === 'wt') svg += `<path d="M45 ${y(-0.4)}H690" stroke="#e03131" stroke-dasharray="6 4"/>`;
  $('chart').innerHTML = svg + `<text x="45" y="250">Hari ${data[0].day}</text><text x="640" y="250">Hari ${data.at(-1).day}</text>`;
}

$('method').innerHTML = Object.keys(METHODS).map(m => `<option>${m}</option>`).join('');
$('rules').innerHTML = row(['Kelas', 'Dasar WT (m)', 'Tindakan'], 'th') + LEVELS.map((l, i) =>
  row([`<b style="color:${l.color}">${l.name}</b>`, ['≥ −0,4', '−0,7 sampai < −0,4', '−1,0 sampai < −0,7', '< −1,0'][i], l.action])).join('');
$('origin').oninput = warn;
$('variable').onchange = $('method').onchange = chart;
$('upload').onchange = async e => e.target.files[0] && load(await e.target.files[0].text());
$('export').onclick = () => {
  const csv = ['hari,' + VARS.join(','), ...data.map((r, i) => [r.day, ...VARS.map(v => filled[v][i])].join(','))].join('\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
  a.download = 'hasil_imputasi.csv'; a.click();
};
fetch('data/sabangau_sample.csv').then(r => { if (!r.ok) throw 0; return r.text(); }).then(load)
  .catch(() => $('banner').textContent = 'Data gagal dimuat. Jalankan lewat server lokal, lihat README.');
