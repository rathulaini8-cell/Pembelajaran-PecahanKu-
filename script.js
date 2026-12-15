'use strict';
const $ = s => document.querySelector(s);
const rnd = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
const shuffle = a => a.map(v => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map(x => x[1]);
const fr = (n, d) => `<span class="frac"><i>${n}</i><i>${d}</i></span>`;
const COL = ['#f28a1e', '#2f7fd8', '#35a156', '#c9569a'];

/* ---------- Penyimpanan (aman bila diblokir) ---------- */
const store = {
  get(k, def) { try { const v = localStorage.getItem('pk_' + k); return v ? JSON.parse(v) : def; } catch (e) { return def; } },
  set(k, v) { try { localStorage.setItem('pk_' + k, JSON.stringify(v)); } catch (e) {} }
};
let stars = store.get('stars', 0), badges = store.get('badges', 0), visited = store.get('visited', []);
function showStars() {
  ['#starTotal', '#starHome'].forEach(s => $(s).textContent = stars);
  $('#badgeHome').textContent = badges;
}

/* ---------- Gambar pecahan (SVG) ---------- */
function pie(n, d, color = COL[0], clickable = false, filled) {
  const cx = 110, cy = 110, r = 100;
  let s = `<svg viewBox="0 0 220 220" role="img" aria-label="Lingkaran dibagi ${d}, ${n} bagian diwarnai">`;
  for (let i = 0; i < d; i++) {
    const on = filled ? filled.has(i) : i < n;
    const fill = on ? color : '#fff';
    if (d === 1) { s += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" stroke="#1f2d4a" stroke-width="3" data-i="0"/>`; continue; }
    const a1 = i * 2 * Math.PI / d - Math.PI / 2, a2 = (i + 1) * 2 * Math.PI / d - Math.PI / 2;
    const p = a => [cx + r * Math.cos(a), cy + r * Math.sin(a)].map(v => v.toFixed(1)).join(' ');
    s += `<path d="M${cx} ${cy} L${p(a1)} A${r} ${r} 0 ${d === 2 ? 0 : 0} 1 ${p(a2)} Z" fill="${fill}" stroke="#1f2d4a" stroke-width="3" stroke-linejoin="round" data-i="${i}"${clickable ? ' tabindex="0"' : ''}/>`;
  }
  return s + '</svg>';
}

/* ---------- Navigasi ---------- */
function show(view) {
  document.querySelectorAll('.view').forEach(v => v.classList.toggle('on', v.id === view));
  document.querySelectorAll('#menu button').forEach(b => b.classList.toggle('on', b.dataset.view === view));
  window.scrollTo({ top: 0 });
  if (view === 'game') newGame();
}
document.addEventListener('click', e => {
  const v = e.target.closest('[data-view]'); if (v) return show(v.dataset.view);
  const g = e.target.closest('[data-go]'); if (!g) return;
  const [view, arg] = g.dataset.go.split(':');
  if (view === 'materi') openMateri(+arg);
  if (view === 'latihan') { show('latihan'); if (arg === 'quiz') startQuiz(4); else resetLatihan(); }
});

/* ---------- Materi ---------- */
const MATERI = [
  { t: 'Mengenal Pecahan', short: 'Mengenal', goal: 'Siswa dapat menyebutkan pembilang dan penyebut.',
    text: `<h4>Pecahan ${fr(1, 4)}</h4><p>${fr(1, 4)} artinya 1 dari 4 bagian yang sama besar.</p><p><b>Pembilang</b> ada di atas garis. <b>Penyebut</b> ada di bawah garis.</p><p>Ubah angkanya dengan tombol di bawah gambar.</p>`,
    eg: 'Contoh: Sebuah pizza dipotong menjadi 8 bagian sama besar. Dina makan 3 potong, jadi Dina makan 3/8 pizza.',
    sum: 'Rangkuman: pembilang = bagian yang diambil, penyebut = jumlah bagian seluruhnya.', vis: 'interactive' },
  { t: 'Membandingkan Pecahan', short: 'Membandingkan', goal: 'Siswa dapat menentukan pecahan yang lebih besar atau lebih kecil.',
    text: `<h4>Mana yang lebih besar?</h4><p>Jika penyebutnya sama, bandingkan pembilangnya. ${fr(3, 4)} lebih besar dari ${fr(1, 4)}.</p><p>Jika pembilangnya sama, penyebut yang lebih kecil berarti potongannya lebih besar. ${fr(1, 2)} lebih besar dari ${fr(1, 4)}.</p>`,
    eg: 'Contoh: Ali makan 1/2 roti. Budi makan 1/4 roti yang sama. Ali makan lebih banyak.',
    sum: 'Rangkuman: gunakan gambar atau samakan penyebut untuk membandingkan.', vis: [[3, 4, '>', 1, 4], [1, 2, '>', 1, 4]] },
  { t: 'Pecahan Senilai', short: 'Pecahan Senilai', goal: 'Siswa dapat menemukan pecahan yang nilainya sama.',
    text: `<h4>${fr(1, 2)} = ${fr(2, 4)} = ${fr(4, 8)}</h4><p>Kalikan pembilang dan penyebut dengan bilangan yang sama. Bagian yang diwarnai tetap sama luasnya.</p>`,
    eg: 'Contoh: 1/2 × 2/2 = 2/4. Setengah pizza sama dengan 2 dari 4 potong.',
    sum: 'Rangkuman: pecahan senilai punya nilai sama walau angkanya berbeda.', vis: [[1, 2, '=', 2, 4], [2, 4, '=', 4, 8]] },
  { t: 'Tambah & Kurang Pecahan', short: 'Tambah & Kurang', goal: 'Siswa dapat menjumlah dan mengurangi pecahan berpenyebut sama.',
    text: `<h4>${fr(1, 4)} + ${fr(2, 4)} = ${fr(3, 4)}</h4><p>Jika penyebut sama, jumlahkan atau kurangkan pembilangnya saja. Penyebut tidak berubah.</p>`,
    eg: 'Contoh: Ibu punya 3/5 kue, lalu dimakan 1/5. Sisa kue 3/5 − 1/5 = 2/5.',
    sum: 'Rangkuman: penyebut sama → hitung pembilangnya, penyebut tetap.', vis: [[1, 4, '+', 2, 4, '=', 3, 4]] }
];
let cur = 0;

function renderCards() {
  $('#homeCards').innerHTML = MATERI.map((m, i) => `<div class="card">${pie(i + 1, i + 3, COL[i % 4])}${m.t}<button class="btn green" data-go="materi:${i}">Buka</button></div>`).join('');
  $('#heroPie').innerHTML = pie(3, 4, COL[0]);
}
function renderProgress() {
  const p = Math.round(visited.length / MATERI.length * 100);
  $('#progBar').style.width = p + '%'; $('#progPct').textContent = p + '%';
}
function openMateri(i) {
  cur = i; const m = MATERI[i];
  if (!visited.includes(i)) { visited.push(i); store.set('visited', visited); }
  show('materi');
  $('#crumbTitle').textContent = m.t; $('#mTitle').textContent = m.t.toUpperCase();
  $('#mGoal').textContent = 'Tujuan: ' + m.goal;
  $('#mText').innerHTML = m.text + `<button class="btn lblue" id="anim">▶ Putar Animasi</button>`;
  $('#mEg').textContent = m.eg; $('#mSum').textContent = m.sum;
  $('#sideList').innerHTML = MATERI.map((x, j) => `<button class="btn${j === i ? ' active' : ''}" data-go="materi:${j}">${x.short}${visited.includes(j) ? ' ✓' : ''}</button>`).join('');
  $('#prevBtn').disabled = i === 0;
  $('#toLatihan').textContent = i === MATERI.length - 1 ? 'Kuis Akhir ▶' : 'Latihan Soal ▶';
  renderProgress(); drawVis(m);
  $('#anim').onclick = () => drawVis(m, true);
}
function drawVis(m, animate) {
  const v = $('#mVis'); v.className = 'vis';
  if (m.vis === 'interactive') {
    let n = 1, d = 4;
    const draw = () => {
      v.innerHTML = pie(n, d, COL[0]) + `<div style="font-size:1.8rem">${fr(n, d)}</div>
      <div class="ctrl"><span>Pembilang <button data-a="n-">−</button><button data-a="n+">+</button></span><span>Penyebut <button data-a="d-">−</button><button data-a="d+">+</button></span></div>`;
    };
    v.onclick = e => {
      const a = e.target.dataset.a; if (!a) return;
      if (a === 'n+' && n < d) n++; if (a === 'n-' && n > 0) n--;
      if (a === 'd+' && d < 12) d++; if (a === 'd-' && d > 2) { d--; if (n > d) n = d; }
      draw();
    };
    draw();
    if (animate) { let k = 0; const t = setInterval(() => { n = k; draw(); if (++k > d) { clearInterval(t); n = 1; draw(); } }, 350); }
    return;
  }
  v.onclick = null; v.classList.add('multi');
  const rows = m.vis.map(r => {
    let h = '';
    for (let i = 0; i < r.length; i += 3) {
      if (r[i + 1] === undefined) break;
    }
    // r: n,d,op,n,d[,op,n,d]
    h += pie(r[0], r[1], COL[0]);
    h += `<span class="op">${r[2]}</span>` + pie(r[3], r[4], COL[1]);
    if (r[5]) h += `<span class="op">${r[5]}</span>` + pie(r[6], r[7], COL[2]);
    return `<div class="vis multi" style="width:100%">${h}</div>`;
  });
  v.innerHTML = rows.join('');
  if (animate) { v.style.opacity = 0; setTimeout(() => { v.style.transition = 'opacity .8s'; v.style.opacity = 1; }, 50); }
}
$('#prevBtn').onclick = () => cur > 0 && openMateri(cur - 1);
$('#toLatihan').onclick = () => { show('latihan'); startQuiz(cur); };

/* ---------- Soal latihan ---------- */
function opts4(correct, makeWrong) {
  const set = new Set([correct]); let g = 0;
  while (set.size < 4 && g++ < 60) set.add(makeWrong());
  return shuffle([...set]);
}
const GEN = [
  () => { // Mengenal
    const d = rnd(3, 8), n = rnd(1, d - 1), c = `${n}/${d}`;
    return { q: 'Berapa pecahan bagian yang diwarnai?', vis: pie(n, d, COL[rnd(0, 3)]), ans: c,
      opts: opts4(c, () => `${rnd(1, d)}/${rnd(2, 9)}`.replace(/^(\d+)\/(\d+)$/, (m, a, b) => +a >= +b ? `${d}/${n}` : m)),
      hint: 'Pembilang = bagian yang diwarnai. Penyebut = jumlah seluruh bagian.' };
  },
  () => { // Membandingkan
    const d = rnd(5, 10), ns = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9].filter(x => x < d)).slice(0, 4);
    const big = Math.max(...ns), c = `${big}/${d}`;
    return { q: 'Manakah pecahan yang paling besar?', vis: '', ans: c, opts: ns.map(n => `${n}/${d}`),
      hint: 'Penyebutnya sama, jadi lihat pembilang yang paling besar.' };
  },
  () => { // Senilai
    const d = rnd(2, 5), n = rnd(1, d - 1), k = rnd(2, 4), c = `${n * k}/${d * k}`;
    return { q: `Pecahan manakah yang senilai dengan ${n}/${d}?`, vis: pie(n, d, COL[1]), ans: c,
      opts: opts4(c, () => `${n * rnd(2, 4) + rnd(1, 2)}/${d * rnd(2, 4)}`),
      hint: `Kalikan pembilang dan penyebut dengan bilangan yang sama.` };
  },
  () => { // Tambah kurang
    const d = rnd(4, 10), plus = Math.random() < .55;
    let a, b, c;
    if (plus) { a = rnd(1, d - 2); b = rnd(1, d - 1 - a); c = a + b; } else { a = rnd(3, d - 1); b = rnd(1, a - 1); c = a - b; }
    const ans = `${c}/${d}`;
    return { q: `${a}/${d} ${plus ? '+' : '−'} ${b}/${d} = …`, vis: '', ans,
      opts: opts4(ans, () => `${Math.max(1, c + rnd(-2, 2))}/${d}`),
      hint: 'Penyebut sama, jadi hanya pembilang yang dihitung. Penyebut tetap.' };
  }
];
const TOPIC_NAMES = [...MATERI.map(m => m.t), 'Kuis Akhir (campuran)'];
let Q = null;

function resetLatihan() {
  $('#pickTopic').hidden = false; $('#quizArea').hidden = true; $('#resultArea').hidden = true;
  $('#topicBtns').innerHTML = TOPIC_NAMES.map((t, i) => `<button class="btn ${i === 4 ? 'orange' : 'blue'}" data-topic="${i}">${t}</button>`).join('');
}
$('#topicBtns').onclick = e => { const t = e.target.dataset.topic; if (t !== undefined) startQuiz(+t); };

function startQuiz(topic) {
  if (topic === 'quiz') topic = 4;
  Q = { topic, i: 0, ok: 0, done: false, tries: 0, sel: null };
  $('#pickTopic').hidden = true; $('#resultArea').hidden = true; $('#quizArea').hidden = false;
  $('#qName').textContent = 'Latihan: ' + TOPIC_NAMES[topic];
  nextQ(true);
}
function nextQ(first) {
  if (!first) Q.i++;
  if (Q.i >= 10) return finish();
  const g = Q.topic === 4 ? rnd(0, 3) : Q.topic;
  Q.cur = GEN[g](); Q.done = false; Q.sel = null; Q.tries = 0;
  $('#qNo').textContent = `Soal ${Q.i + 1} dari 10`;
  $('#qStars').textContent = Q.ok * 10;
  $('#qBar').style.width = (Q.i / 10 * 100) + '%';
  $('#qText').textContent = Q.cur.q; $('#qVis').innerHTML = Q.cur.vis;
  $('#qOpts').innerHTML = Q.cur.opts.map((o, i) => `<button class="opt" data-o="${o}"><b>${'ABCD'[i]}.</b> ${o}</button>`).join('');
  setFb('', ''); $('#nextBtn').disabled = true; $('#checkBtn').disabled = false;
}
function setFb(t, c) { const f = $('#qFb'); f.textContent = t; f.className = 'fb ' + c; }
$('#qOpts').onclick = e => {
  const b = e.target.closest('.opt'); if (!b || Q.done) return;
  document.querySelectorAll('.opt').forEach(x => x.classList.remove('sel'));
  b.classList.add('sel'); Q.sel = b.dataset.o;
};
$('#hintBtn').onclick = () => Q && !Q.done && setFb('Petunjuk: ' + Q.cur.hint, 'hint');
$('#checkBtn').onclick = () => {
  if (!Q || Q.done) return;
  if (!Q.sel) return setFb('Pilih satu jawaban dulu.', 'bad');
  const right = Q.sel === Q.cur.ans; Q.tries++;
  if (right) {
    Q.done = true; Q.ok++; stars += 10; store.set('stars', stars); showStars();
    setFb('Hebat! Jawabanmu benar. +10 ★', 'ok'); $('#qStars').textContent = Q.ok * 10;
    $('#nextBtn').disabled = false; $('#checkBtn').disabled = true;
  } else {
    Q.done = true; setFb(`Belum tepat. Jawaban yang benar: ${Q.cur.ans}`, 'bad');
    $('#nextBtn').disabled = false; $('#checkBtn').disabled = true;
  }
  document.querySelectorAll('.opt').forEach(x => {
    if (x.dataset.o === Q.cur.ans) x.classList.add('right');
    else if (x.dataset.o === Q.sel && !right) x.classList.add('wrong');
    x.disabled = true;
  });
};
$('#nextBtn').onclick = () => nextQ();

function finish() {
  $('#quizArea').hidden = true; const r = $('#resultArea'); r.hidden = false;
  const pass = Q.ok >= 8; if (pass) { badges++; store.set('badges', badges); showStars(); }
  const msg = Q.ok >= 8 ? 'Luar biasa! Kamu mendapat lencana.' : Q.ok >= 5 ? 'Bagus! Ulangi sekali lagi supaya makin lancar.' : 'Ayo baca materinya lagi, lalu coba lagi.';
  r.innerHTML = `<h2>Hasil &amp; Pembahasan</h2><p style="font-size:1.3rem">Benar <b>${Q.ok}</b> dari 10 soal. ★ ${Q.ok * 10}</p><p>${msg}</p>
    ${pass ? '<span class="badge">🏅 Lencana ' + TOPIC_NAMES[Q.topic] + '</span>' : ''}
    <div class="qacts" style="justify-content:flex-start"><button class="btn orange" id="again">Ulangi Latihan</button><button class="btn blue" data-view="materi">Baca Materi</button><button class="btn green" id="other">Pilih Topik Lain</button></div>`;
  $('#again').onclick = () => startQuiz(Q.topic); $('#other').onclick = resetLatihan;
}

/* ---------- Permainan: Susun Pecahan ---------- */
let G = null;
function newGame() {
  const d = rnd(3, 8), n = rnd(1, d - 1);
  G = { n, d, set: new Set() };
  $('#gTarget').innerHTML = `Warnai ${fr(n, d)} pizza`;
  drawG(); $('#gFb').textContent = ''; $('#gFb').className = 'fb';
}
function drawG() { $('#gPie').innerHTML = pie(0, G.d, COL[0], true, G.set); }
$('#gPie').onclick = e => {
  const p = e.target.closest('[data-i]'); if (!p) return;
  const i = +p.dataset.i; G.set.has(i) ? G.set.delete(i) : G.set.add(i); drawG();
};
$('#gCheck').onclick = () => {
  const f = $('#gFb');
  if (G.set.size === G.n) { stars += 5; store.set('stars', stars); showStars(); f.textContent = 'Tepat! +5 ★ Klik "Soal Baru" untuk lanjut.'; f.className = 'fb ok'; }
  else { f.textContent = `Kamu mewarnai ${G.set.size} dari ${G.d} potong. Coba lagi.`; f.className = 'fb bad'; }
};
$('#gNext').onclick = newGame;

/* ---------- Kamus ---------- */
const KAMUS = [
  ['Pecahan', 'Bilangan yang menyatakan bagian dari suatu keseluruhan.'],
  ['Pembilang', 'Bilangan di atas garis pecahan. Menunjukkan bagian yang diambil.'],
  ['Penyebut', 'Bilangan di bawah garis pecahan. Menunjukkan jumlah bagian seluruhnya.'],
  ['Pecahan senilai', 'Pecahan dengan angka berbeda tetapi nilainya sama, misalnya 1/2 dan 2/4.'],
  ['Membandingkan', 'Menentukan mana yang lebih besar, lebih kecil, atau sama.'],
  ['Penyebut sama', 'Pecahan yang bagian seluruhnya sama banyak, misalnya 1/5 dan 3/5.'],
  ['Menjumlah', 'Menggabungkan dua pecahan. Jika penyebut sama, jumlahkan pembilangnya.'],
  ['Mengurang', 'Mengambil sebagian dari pecahan. Jika penyebut sama, kurangkan pembilangnya.']
];
function renderKamus() {
  const q = $('#kSearch').value.toLowerCase();
  const r = KAMUS.filter(k => (k[0] + k[1]).toLowerCase().includes(q));
  $('#kList').innerHTML = r.length ? r.map(k => `<dt>${k[0]}</dt><dd>${k[1]}</dd>`).join('') : '<p>Istilah tidak ditemukan. Coba kata lain.</p>';
}
$('#kSearch').oninput = renderKamus;

/* ---------- Mulai ---------- */
renderCards(); renderKamus(); resetLatihan(); showStars(); renderProgress();
