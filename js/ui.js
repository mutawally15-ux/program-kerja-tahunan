/* ui.js — potongan tampilan yang dipakai semua halaman */
'use strict';
function esc(s) { return String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function ik(n, k) { return '<svg class="ik' + (k ? ' ' + k : '') + '" viewBox="0 0 24 24" aria-hidden="true">' + (IKON[n] || '') + '</svg>'; }
function $(s, r) { return (r || document).querySelector(s); }
function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
function rb(n) { return Number(n).toLocaleString('id-ID'); }
function debounce(f, ms) { var t; return function () { var a = arguments, s = this; clearTimeout(t); t = setTimeout(function () { f.apply(s, a); }, ms); }; }
function unik(a) { var o = {}; return a.filter(function (x) { return x && !o[x] && (o[x] = 1); }); }
function kelasStatus(s) { return 'st st-' + s.toLowerCase().replace(/ /g, '-'); }
function lencana(s) { return '<span class="' + kelasStatus(s) + '">' + esc(s) + '</span>'; }
function lencanaAgenda(j) { return '<span class="st st-agenda">' + esc(j) + '</span>'; }
function inisial(n) { var a = String(n).replace(/\b(Drs|Dra|Dr|Prof|Hj|H|Ir|KH)\.?\s+/gi, '').split(',')[0].trim().split(/\s+/); return ((a[0] || '?')[0] + (a.length > 1 ? a[a.length - 1][0] : '')).toUpperCase(); }
function waktuTeks(s) { return s ? Aturan.tglPanjang(s.slice(0, 10)) + (s.length > 10 ? ' pukul ' + s.slice(11, 16).replace(':', '.') : '') : ''; }
function kosong(ikon, judul, teks, tombol) { return '<div class="kosong">' + ik(ikon) + (judul ? '<b>' + esc(judul) + '</b>' : '') + (teks ? '<p>' + esc(teks) + '</p>' : '') + (tombol || '') + '</div>'; }
function kotak(warna, ikon, html) { return '<div class="kotak ' + warna + '">' + ik(ikon) + '<div>' + html + '</div></div>'; }

/* ---------- pemberitahuan singkat ---------- */
function roti(pesan, gagal) {
  var w = document.getElementById('roti'), d = document.createElement('div');
  if (gagal) d.className = 'gagal'; d.innerHTML = ik(gagal ? 'awas' : 'cekBulat') + '<span></span>'; d.lastChild.textContent = pesan;
  while (w.children.length > 1) w.firstChild.remove();
  w.appendChild(d);
  if (w.showPopover) { w.setAttribute('popover', 'manual'); try { w.hidePopover(); } catch (e) { } try { w.showPopover(); } catch (e) { } }     // tampil di atas lembar yang terbuka
  setTimeout(function () { d.remove(); if (!w.children.length && w.hidePopover) try { w.hidePopover(); } catch (e) { } }, gagal ? 5000 : 2800);
}
function galatRoti(e) { if (e && (e.kode === 'AUTH_REQUIRED' || e.kode === 'BATAL')) return; roti(e && e.message || 'Terjadi kesalahan. Coba lagi.', true); }

/* ---------- lembar: dari bawah di HP, di tengah pada laptop ---------- */
var Lembar = {
  el: null,
  buka: function (o) {
    this.tutup();
    var d = document.createElement('dialog'); d.className = 'lembar'; d.setAttribute('aria-labelledby', 'lembar-judul');
    d.innerHTML = '<div class="lembar-kepala"><div><h2 id="lembar-judul">' + esc(o.judul) + '</h2>' + (o.sub ? '<p class="kecil">' + esc(o.sub) + '</p>' : '') + '</div><button class="bulat" type="button" data-a="tutupLembar" aria-label="Tutup">' + ik('tutup') + '</button></div><div class="lembar-isi">' + o.isi + '</div>';
    document.body.appendChild(d); this.el = d;
    d.addEventListener('close', function () { d.remove(); if (Lembar.el === d) Lembar.el = null; if (o.saatTutup) o.saatTutup(); });
    d.addEventListener('mousedown', function (e) { if (e.target === d) d._luar = true; }); d.addEventListener('click', function (e) { if (e.target === d && d._luar) d.close(); d._luar = false; });
    d.showModal(); if (o.pasang) o.pasang(d);
    if (!o.fokus) { var h = $('#lembar-judul', d); h.tabIndex = -1; h.style.outline = 'none'; h.focus(); } else { var f = $(o.fokus, d); if (f) f.focus(); }
    return d;
  },
  isi: function (html) { if (this.el) $('.lembar-isi', this.el).innerHTML = html; },
  tutup: function () { if (this.el) { var d = this.el; this.el = null; d.close(); } }
};
function konfirmasi(o) {
  return new Promise(function (ok) {
    var ya = false;
    Lembar.buka({ judul: o.judul, isi: '<p>' + esc(o.isi) + '</p><div class="lembar-kaki"><button class="tb lembut" type="button" data-a="tutupLembar">' + esc(o.batal || 'Batal') + '</button><button class="tb ' + (o.bahaya ? 'merah' : '') + '" type="button" id="ya">' + esc(o.ya) + '</button></div>',
      pasang: function (d) { $('#ya', d).onclick = function () { ya = true; Lembar.tutup(); ok(true); }; }, saatTutup: function () { if (!ya) ok(false); } });
  });
}

/* ---------- tombol sibuk: dinonaktifkan selama proses agar tidak terkirim dua kali (PRD 7.8) ---------- */
function sibuk(btn, janji, teks) {
  if (!btn) return janji;
  var asli = btn.innerHTML, induk = btn.closest('form') || btn.closest('.lembar') || btn.parentNode, lain = $$('button[type=submit], .tb', induk).filter(function (b) { return !b.disabled; });
  lain.forEach(function (b) { b.disabled = true; }); btn.disabled = true; btn.classList.add('sibuk'); btn.innerHTML = '<span class="putar"></span><span>' + esc(teks || 'Menyimpan…') + '</span>';
  var pulih = function () { lain.forEach(function (b) { b.disabled = false; }); btn.disabled = false; btn.classList.remove('sibuk'); btn.innerHTML = asli; };
  return janji.then(function (r) { pulih(); return r; }, function (e) { pulih(); throw e; });
}

/* ---------- isian formulir ---------- */
function isian(o) {
  var id = o.id, a = ' id="' + id + '" name="' + id + '"' + (o.maks ? ' maxlength="' + o.maks + '"' : '') + (o.ph ? ' placeholder="' + esc(o.ph) + '"' : '') + (o.attr ? ' ' + o.attr : '') + ' aria-describedby="' + id + '-p"', v = o.nilai === undefined || o.nilai === null ? '' : o.nilai, h;
  if (o.tipe === 'area') h = '<textarea class="input" rows="' + (o.baris || 3) + '"' + a + '>' + esc(v) + '</textarea>';
  else if (o.tipe === 'pilih') h = '<select class="input"' + a + '>' + opsi(o.opsi, v) + '</select>';
  else h = '<input class="input" type="' + (o.tipe || 'text') + '" value="' + esc(v) + '"' + a + '>';
  if (o.ikon) h = '<div class="dgn-ikon">' + ik(o.ikon) + h + (o.ujung || '') + '</div>';
  else if (o.ujung) h = '<div class="dgn-ikon">' + h + o.ujung + '</div>';
  return '<div class="isian" data-isian="' + id + '"><label for="' + id + '"' + (o.halus ? ' class="kecil" style="font-weight:400"' : '') + '>' + (o.no ? '<span class="no">' + o.no + '</span>' : '') + esc(o.label) + (o.wajib ? ' <span class="wajib" aria-hidden="true">*</span>' : '<span class="wajib" data-wajib hidden> *</span>') + '</label>' + h +
    (o.hitung ? '<span class="kecil hitung angka" data-hitung="' + id + '">' + rb(String(v).length) + ' / ' + rb(o.maks) + '</span>' : '') + '<span class="pesan" id="' + id + '-p" role="alert"></span>' + (o.bantu ? '<span class="bantu">' + ik('info') + '<span>' + esc(o.bantu) + '</span></span>' : '') + '</div>';
}
function opsi(daftar, nilai) { return daftar.map(function (x) { var a = Array.isArray(x) ? x : [x, x]; return '<option value="' + esc(a[0]) + '"' + (String(a[0]) === String(nilai) ? ' selected' : '') + '>' + esc(a[1]) + '</option>'; }).join(''); }
function tampilSalah(f, salah, peta) {
  $$('.isian.salah', f).forEach(function (x) { x.classList.remove('salah'); }); $$('.pesan', f).forEach(function (x) { x.textContent = ''; });
  var pertama = null;
  Object.keys(salah || {}).forEach(function (k) {
    var w = $('[data-isian="' + ((peta && peta[k]) || k) + '"]', f); if (!w) return;
    w.classList.add('salah'); $('.pesan', w).textContent = salah[k]; var i = $('.input, input', w); if (i && (!pertama || (w.compareDocumentPosition(pertama) & 4))) pertama = w;
  });
  if (pertama) { var i = $('.input, input', pertama); i.focus({ preventScroll: true }); pertama.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
  return !!pertama;
}
function nilaiForm(f) { var o = {}; $$('input[name], select[name], textarea[name]', f).forEach(function (x) { if (x.type === 'radio') { if (x.checked) o[x.name] = x.value; else if (!(x.name in o)) o[x.name] = ''; } else o[x.name] = x.type === 'checkbox' ? x.checked : x.value; }); return o; }
/* Simpan dari formulir: tampilkan galat per kolom bila server menolak */
function kirimForm(f, btn, janji, teks, peta) {
  return sibuk(btn, janji, teks).catch(function (e) { if (!(e.isian && tampilSalah(f, e.isian, peta))) galatRoti(e); if (e.kode === 'CONFLICT') Data.segarkan(); return Promise.reject(e); });
}
function salinTeks(t) {
  var ok = function () { roti('Tersalin'); }, manual = function () { roti('Tekan lama teksnya untuk menyalin.', true); };
  try { navigator.clipboard.writeText(t).then(ok, manual); } catch (e) { manual(); }
}

/* ---------- cincin & kerangka memuat ---------- */
function cincin(nilai, total, warna, besar, isi) {
  var r = besar ? 35 : 34, k = 2 * Math.PI * r, p = total ? nilai / total : 0;
  return '<div class="cincin' + (besar ? ' besar' : '') + '"><svg viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="' + r + '"/>' + (p > 0 ? '<circle class="isi-c" cx="40" cy="40" r="' + r + '" style="stroke:' + warna + '" stroke-dasharray="' + (k * p).toFixed(1) + ' ' + k.toFixed(1) + '"/>' : '') + '</svg><b>' + isi + '</b></div>';
}
function tulang() { var k = function (t) { return '<div class="kartu"><div class="tulang" style="width:45%;margin-bottom:14px"></div><div class="tulang" style="height:' + t + 'px"></div></div>'; }; return '<div class="grid bento" aria-busy="true" aria-label="Memuat">' + '<div class="kartu hero l2"><div style="height:110px"></div></div><div class="kartu l2"><div class="tulang" style="height:110px"></div></div>' + k(260).replace('kartu', 'kartu l2') + k(120) + k(120) + '</div>'; }
function layarGagal(pesan) { return '<div class="kartu">' + kosong('putus', 'Data belum bisa dimuat', pesan, '<button class="tb" type="button" data-a="cobaLagi">' + ik('segar') + 'Coba Lagi</button>') + '</div>'; }
