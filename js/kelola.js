/* kelola.js — menu Admin: kegiatan RKT, tempel dari Excel, kalender akademik, tahun, pengguna, pengaturan */
'use strict';
var AD = ['Admin'];
/* Simpan + baca ulang data terkait dalam SATU panggilan ke server */
function simpanLalu(action, payload, baca) {
  return API.panggil(action, Object.assign({}, payload, { _sesudah: baca }), { lengkap: true }).then(function (res) {
    var lengkap = res.sesudah && res.sesudah.every(function (r) { return r.ok; });
    (res.sesudah || []).forEach(function (r, i) { if (!r.ok) return; var a = baca[i][0]; if (a === 'auth.boot') Data.pasangBoot(r.data); else if (a === 'data.tahun') Data.pasangTahun(r.data); else if (a === 'pengguna.daftar') Data.pasangPengguna(r.data); });
    Data.simpan(); if (!lengkap) Data.segarkan(); return res.data;
  });
}
function terkunci() { var t = Data.tahunIni(); return t && t.status === 'Arsip' ? kotak('abu', 'gembok', 'Tahun ' + esc(t.nama) + ' sudah diarsipkan. Kegiatan dan kalendernya terkunci; hanya laporan yang masih bisa dilengkapi.') : t && t.status === 'Draf' ? kotak('biru', 'info', 'Tahun ' + esc(t.nama) + ' masih <b>Draf</b> dan hanya terlihat oleh Admin. <a href="#/kelola/tahun">Aktifkan</a> setelah tanggalnya diperiksa.') : ''; }

HAL.kelola = {
  nav: 'kelola', judul: 'Kelola', peran: AD,
  isi: function () {
    var m = [['kegiatan', 'daftar', 'Kegiatan RKT', 'Daftar program kerja'], ['agenda', 'kalenderHari', 'Kalender Akademik', 'Ujian, libur, dan agenda'], ['tahun', 'agenda', 'Tahun', 'Periode RKT'], ['pengguna', 'orang2', 'Pengguna', 'Akun guru dan staf'], ['pengaturan', 'setelan', 'Pengaturan', 'Identitas sekolah dan zona waktu']];
    return '<h2 style="font-size:24px;line-height:32px;font-weight:700">Kelola</h2><p style="color:var(--teks2);margin:2px 0 14px">Isi RKT, kalender, dan akun pengguna</p><nav class="menu2">' + m.map(function (x) { return '<a class="kartu" href="#/kelola/' + x[0] + '"><span class="lk">' + ik(x[1]) + '</span><b>' + x[2] + '</b><span class="kecil">' + x[3] + '</span></a>'; }).join('') + '</nav>';
  }
};

/* ================= KEGIATAN RKT (F-07) ================= */
HAL.kKegiatan = {
  nav: 'kelola', judul: 'Kegiatan RKT', anak: '#/kelola', peran: AD,
  alat: function () { return pilTahun('dalam'); },
  isi: function () {
    if (!S.idTahun) return tanpaTahun(); var t = Data.tahunIni(), d = Data.ini(), buka = t.status !== 'Arsip';
    var prg = unik(d.kegiatan.map(function (k) { return k.program; })).sort();
    return '<div class="tumpuk">' + terkunci() + '<div class="dgn-ikon">' + ik('cari') + '<input class="input" type="search" id="cariKgt" value="' + esc(Ingat.cariKgt) + '" placeholder="Cari kegiatan, program, atau orang" aria-label="Cari kegiatan" autocomplete="off"></div>' +
      '<div class="dua"><select class="input" data-u="saringKgt" name="blnKgt" aria-label="Bulan">' + opsi([['', 'Semua bulan']].concat(Aturan.daftarBulan(t.mulai).map(function (b) { return [b, Aturan.namaBulan(b)]; })), Ingat.blnKgt) + '</select><select class="input" data-u="saringKgt" name="prgKgt" aria-label="Program">' + opsi([['', 'Semua program']].concat(prg), Ingat.prgKgt) + '</select></div>' +
      (buka ? '<div class="baris-pil"><a class="tb kecilan" href="#/kelola/kegiatan/baru">' + ik('tambah', 'k') + 'Tambah Kegiatan</a><a class="tb garis kecilan" href="#/kelola/tempel">' + ik('tempel', 'k') + 'Tempel dari Excel</a></div>' : '') + '<div id="daftarKgt">' + this.daftar() + '</div></div>';
  },
  daftar: function () {
    var q = Ingat.cariKgt.trim().toLowerCase(), buka = !arsip(), a = (Ingat.blnKgt ? dalamBulan(Data.ini().kegiatan, Ingat.blnKgt) : Data.ini().kegiatan.slice().sort(urutTgl)).filter(function (k) { return (!Ingat.prgKgt || k.program === Ingat.prgKgt) && (!q || (k.nama + ' ' + k.program + ' ' + namaOrang(k.pj)).toLowerCase().indexOf(q) >= 0); });
    if (!a.length) return '<div class="kartu">' + (Data.ini().kegiatan.length ? kosong('cari', '', 'Tidak ada kegiatan yang cocok.') : kosong('daftar', 'Belum ada kegiatan', 'Tambah satu per satu, atau tempel seluruh tabel RKT dari Excel.')) + '</div>';
    return '<p class="kecil" style="margin-bottom:8px">' + a.length + ' kegiatan</p><div class="kisi">' + a.map(function (k) {
      return '<article class="kartu item"><div class="item-atas">' + lencana(k.status) + (buka ? '<div><button type="button" class="bulat" data-a="ubahKegiatan" data-id="' + k.id + '" aria-label="Ubah ' + esc(k.nama) + '" style="color:var(--utama)">' + ik('ubah', 'k') + '</button><button type="button" class="bulat merahkan" data-a="hapusKegiatan" data-id="' + k.id + '" aria-label="Hapus ' + esc(k.nama) + '">' + ik('hapus', 'k') + '</button></div>' : '') + '</div><h3><a href="#/kegiatan/' + k.id + '">' + esc(k.nama) + '</a></h3><p class="program">' + esc(k.program) + '</p><div class="meta"><span>' + ik('kalender') + '<span>' + Aturan.rentang(k.mulai, k.selesai) + (k.mulaiAwal ? '<br>Dijadwal ulang dari ' + Aturan.tglPendek(k.mulaiAwal) : '') + '</span></span><span>' + ik('orang') + (k.pj ? esc(namaOrang(k.pj)) : 'Belum ditentukan') + '</span></div></article>';
    }).join('') + '</div>';
  },
  pasang: function (el) { var c = $('#cariKgt', el); if (c) c.addEventListener('input', debounce(function () { Ingat.cariKgt = c.value; $('#daftarKgt').innerHTML = HAL.kKegiatan.daftar(); }, 120)); }
};
UBAH.saringKgt = function (el) { Ingat[el.name] = el.value; $('#daftarKgt').innerHTML = HAL.kKegiatan.daftar(); };

HAL.kForm = {
  nav: 'kelola', anak: '#/kelola/kegiatan', peran: AD, tetap: true, sempit: true, tanpaNav: true,
  judul: function (r) { return r.id ? 'Ubah Kegiatan' : 'Tambah Kegiatan'; },
  perlu: function () { return S.pengguna ? null : Data.muatPengguna(); },
  isi: function (r) {
    if (!S.idTahun) return tanpaTahun(); if (arsip()) return terkunci();
    var k = r.id ? Data.kegiatan(r.id) : null, t = Data.tahunIni(), b = Aturan.BATAS; if (r.id && !k) return '<div class="kartu">' + kosong('cari', 'Kegiatan tidak ditemukan', '') + '</div>';
    var v = k || { program: '', nama: '', mulai: '', selesai: '', pj: '', sasaran: '' }, penuh = !!k && Aturan.sebulanPenuh(k.mulai, k.selesai), at = 'min="' + t.mulai + '" max="' + t.selesai + '"', bln = Aturan.daftarBulan(t.mulai).map(function (x) { return [x, Aturan.namaBulan(x)]; });
    var org = S.pengguna.filter(function (u) { return u.aktif || u.id === v.pj; }).sort(function (x, y) { return x.nama.localeCompare(y.nama, 'id'); }).map(function (u) { return [u.id, u.nama + (u.aktif ? '' : ' (nonaktif)')]; });
    return '<div id="tabrak"></div><form data-f="kegiatan" data-id="' + (k ? k.id : '') + '" data-basis="' + esc(k ? k.diubah : '') + '" novalidate><div class="tumpuk"><section class="kartu form">' +
      isian({ id: 'program', label: 'Program', wajib: true, maks: b.program, nilai: v.program, ph: 'Contoh: Kurikulum', attr: 'list="daftarProgram" autocomplete="off"' }) + '<datalist id="daftarProgram">' + unik(Data.ini().kegiatan.map(function (x) { return x.program; })).sort().map(function (x) { return '<option value="' + esc(x) + '">'; }).join('') + '</datalist>' +
      isian({ id: 'nama', label: 'Nama kegiatan', wajib: true, maks: b.nama, nilai: v.nama, attr: 'autocomplete="off"' }) +
      '<label class="sakelar"><span><span class="tebal">Hanya bulan</span><br><span class="kecil">Aktifkan jika tanggal pastinya belum ditentukan</span></span><input type="checkbox" name="hanyaBulan" data-u="hanyaBulan"' + (penuh ? ' checked' : '') + '><i></i></label>' +
      '<div data-tgl="bulan"' + (penuh ? '' : ' hidden') + '>' + isian({ id: 'bulanSaja', label: 'Bulan', wajib: true, tipe: 'pilih', opsi: bln, nilai: k ? Aturan.bulanDari(k.mulai) : S.bulan }) + '</div>' +
      '<div class="dua" data-tgl="tanggal"' + (penuh ? ' hidden' : '') + '>' + isian({ id: 'mulai', label: 'Tanggal mulai', wajib: true, tipe: 'date', nilai: penuh ? '' : v.mulai, attr: at }) + isian({ id: 'selesai', label: 'Tanggal selesai', wajib: true, tipe: 'date', nilai: penuh ? '' : v.selesai, attr: at }) + '</div>' +
      isian({ id: 'pj', label: 'Penanggung jawab', tipe: 'pilih', opsi: [['', 'Belum ditentukan']].concat(org), nilai: v.pj, bantu: 'Jika kosong, hanya kepala sekolah dan admin yang bisa mengisi laporannya.' }) + isian({ id: 'sasaran', label: 'Sasaran', tipe: 'area', maks: b.sasaran, nilai: v.sasaran, ph: 'Contoh: Seluruh guru kelas VII–IX' }) + '</section>' +
      (k ? '' : '<section class="kartu form"><div class="isian"><span class="lbl">Ulangi kegiatan</span><div class="ruas" role="group" aria-label="Ulangi kegiatan">' + [['', 'Tidak'], ['mingguan', 'Mingguan'], ['bulanan', 'Bulanan']].map(function (x, i) { return '<button type="button" data-a="ulangJenis" data-v="' + x[0] + '" aria-pressed="' + (i === 0) + '">' + x[1] + '</button>'; }).join('') + '</div></div><div id="ulangSampai" hidden>' + isian({ id: 'sampai', label: 'Ulangi sampai', wajib: true, tipe: 'date', nilai: t.selesai, attr: at }) + '<p class="kecil" id="ulangInfo" style="margin-top:8px"></p></div></section>') +
      '</div><div class="kaki"><button class="tb lembut" type="button" data-a="mundur" data-ke="#/kelola/kegiatan">Batal</button><button class="tb" type="submit">Simpan</button></div></form>';
  },
  pasang: function (el) { var f = $('form', el); if (f) { f.addEventListener('change', function () { kabarForm(f); }); f.addEventListener('input', debounce(function () { kabarForm(f); }, 200)); kabarForm(f); } }
};
function jadwalForm(f) { if (f.hanyaBulan.checked) return Aturan.rentangBulan(f.bulanSaja.value); return { mulai: f.mulai.value, selesai: f.selesai.value }; }
function kabarForm(f) {
  var j = jadwalForm(f), u = f.dataset.ulang || '', w = $('#tabrak'), t = Data.tahunIni(), sah = Aturan.tglValid(j.mulai) && Aturan.tglValid(j.selesai) && j.selesai >= j.mulai; if (!w) return;
  var semua = sah ? (u && Aturan.tglValid(f.sampai.value) ? Aturan.ulangi(j.mulai, j.selesai, u, f.sampai.value, t) : [j]) : [], kena = {};
  semua.forEach(function (x) { Aturan.tabrakan(x.mulai, x.selesai, Data.ini().agenda).forEach(function (a) { kena[a.id] = a; }); }); var a = Object.keys(kena).map(function (x) { return kena[x]; });
  w.innerHTML = a.length ? kotak('kuning', 'segitiga', 'Tanggal ini bertabrakan dengan ' + a.slice(0, 3).map(function (x) { return '<b>' + esc(x.nama) + '</b> (' + esc(x.jenis) + ', ' + Aturan.rentang(x.mulai, x.selesai) + ')'; }).join(' dan ') + '. Kegiatan tetap bisa disimpan.') + '<div style="height:12px"></div>' : '';
  if ($('#ulangInfo', f)) $('#ulangInfo', f).textContent = u && sah ? 'Akan dibuat ' + semua.length + ' kegiatan terpisah, terakhir ' + Aturan.tglPanjang(semua[semua.length - 1].mulai) + '.' : '';
}
UBAH.hanyaBulan = function (el) { $('[data-tgl="bulan"]', el.form).hidden = !el.checked; $('[data-tgl="tanggal"]', el.form).hidden = el.checked; };
AKSI.ulangJenis = function (el) { var f = el.closest('form'); f.dataset.ulang = el.dataset.v; $$('[data-a="ulangJenis"]', f).forEach(function (b) { b.setAttribute('aria-pressed', b === el); }); $('#ulangSampai', f).hidden = !el.dataset.v; kabarForm(f); };
FORM.kegiatan = function (f, btn) {
  var j = jadwalForm(f), v = { program: Aturan.rapi(f.program.value), nama: Aturan.rapi(f.nama.value), mulai: j.mulai, selesai: j.selesai, pj: f.pj.value, sasaran: Aturan.rapi(f.sasaran.value, true) }, e = Aturan.cekKegiatan(v, Data.tahunIni()), id = f.dataset.id, u = f.dataset.ulang;
  if (u && (!Aturan.tglValid(f.sampai.value) || f.sampai.value < v.mulai)) e.sampai = 'Isi tanggal setelah tanggal mulai.'; if (u === 'mingguan' && f.hanyaBulan.checked) e.sampai = 'Kegiatan "hanya bulan" hanya bisa diulang bulanan.';
  if (!Aturan.kosong(e)) return tampilSalah(f, e); tampilSalah(f, {});
  var p = Object.assign(id ? { id: id, basis: f.dataset.basis } : { idTahun: S.idTahun }, v); if (u) p.ulang = { jenis: u, sampai: f.sampai.value };
  kirimForm(f, btn, API.panggil('kegiatan.simpan', p)).then(function (r) { roti(r.jumlah > 1 ? r.jumlah + ' kegiatan tersimpan' : 'Kegiatan tersimpan'); App.mundur('#/kelola/kegiatan'); }, function (er) { if (er.kode === 'CONFLICT') f.removeAttribute('data-basis'); });
};

/* ================= TEMPEL DARI EXCEL (F-08) ================= */
HAL.kTempel = {
  nav: 'kelola', judul: 'Tempel dari Excel', anak: '#/kelola/kegiatan', peran: AD, tetap: true, tanpaNav: true,
  perlu: function () { return S.pengguna ? null : Data.muatPengguna(); },
  isi: function () {
    if (!S.idTahun) return tanpaTahun(); if (arsip()) return terkunci();
    return '<div class="tumpuk"><div class="kartu langkah" id="langkah"></div>' + (Data.tahunIni().status === 'Draf' ? terkunci() : '') + '<section class="kartu form"><div><h2 class="judul">Urutan kolom</h2><p class="kecil">Salin tabel dari Excel, Google Sheets, atau Word, lalu tempel di kotak di bawah. Baris judul boleh ikut. Maksimal 300 baris.</p></div>' +
      kotak('biru', 'info', '<b>Program · Nama Kegiatan · Tanggal Mulai · Tanggal Selesai · Penanggung Jawab · Sasaran</b><br>Tanggal ditulis 25/07/2027 atau 25 Juli 2027. Untuk yang belum pasti, tulis bulannya saja (Februari 2027). Penanggung jawab memakai username.') +
      '<div class="isian"><label for="teksTempel">Tempel di sini</label><textarea class="input" id="teksTempel" rows="7" spellcheck="false" style="white-space:pre;overflow-x:auto;font-size:14px" placeholder="Kurikulum&#9;Workshop Modul Ajar&#9;14/07/2027&#9;16/07/2027&#9;budi.santoso&#9;Semua guru">' + esc(Ingat.tempel) + '</textarea></div></section><div id="pratinjau"></div></div>';
  },
  pasang: function (el) { var t = $('#teksTempel', el); if (!t) return; t.addEventListener('input', debounce(function () { Ingat.tempel = t.value; periksaTempel(); }, 150)); periksaTempel(); }
};
var Tempel = { baris: [], saring: 'semua' };
function periksaTempel() {
  var w = $('#pratinjau'), a = Tempel.baris = Aturan.bacaTempel(Ingat.tempel, Data.tahunIni(), S.pengguna, Data.ini().kegiatan), salah = a.filter(function (b) { return b.salah.length; }).length, siap = a.length - salah, maks = Aturan.BATAS.tempel, lebih = a.length > maks;
  $('#langkah').innerHTML = [['Tempel', a.length ? 'sudah' : 'kini'], ['Periksa', a.length ? (salah ? 'kini' : 'sudah') : ''], ['Simpan', siap && !salah ? 'kini' : '']].map(function (x, i) { return (i ? '<i></i>' : '') + '<span class="' + x[1] + '">' + (x[1] === 'sudah' ? ik('cek', 'k') : (i + 1) + '.') + ' ' + x[0] + '</span>'; }).join('');
  if (!a.length) { w.innerHTML = ''; return; } if (Tempel.saring === 'salah' && !salah) Tempel.saring = 'semua';
  var tampil = Tempel.saring === 'salah' ? a.filter(function (b) { return b.salah.length; }) : a.slice().sort(function (x, y) { return (y.salah.length ? 1 : 0) - (x.salah.length ? 1 : 0) || x.no - y.no; });
  w.innerHTML = '<h2 class="judul" style="margin:4px 0 8px">Pratinjau (' + a.length + ' baris)</h2>' + (lebih ? kotak('merah', 'segitiga', 'Maksimal ' + maks + ' baris sekali tempel. Bagi menjadi beberapa kali.') + '<div style="height:10px"></div>' : '') + '<div class="baris-pil" style="margin-bottom:10px"><button type="button" class="pil" data-a="saringTempel" data-v="semua" aria-pressed="' + (Tempel.saring === 'semua') + '">Semua (' + a.length + ')</button>' + (salah ? '<button type="button" class="pil" data-a="saringTempel" data-v="salah" aria-pressed="' + (Tempel.saring === 'salah') + '">Perlu diperbaiki (' + salah + ')</button>' : '') + '</div><div class="kisi">' +
    tampil.map(function (b) {
      var s = b.salah.length; return '<article class="kartu item' + (s ? ' tempel-salah' : '') + '"><div class="item-atas"><span class="st st-akan-datang">' + esc(b.program || 'Tanpa program') + '</span><span class="kecil" style="display:flex;gap:6px;align-items:center;margin-top:4px">Baris ' + b.no + '<span style="display:flex;color:' + (s ? 'var(--bahaya)' : '#166534') + '">' + ik(s ? 'awas' : 'cekBulat') + '</span></span></div><h3>' + (esc(b.nama) || '<span class="merahkan">Nama kegiatan kosong</span>') + '</h3><div class="meta"><span>' + ik('kalender') + (b.mulai && b.selesai ? Aturan.rentang(b.mulai, b.selesai) : 'Tanggal belum benar') + '</span><span>' + ik('orang') + (esc(b.pjTeks) || 'Belum ditentukan') + '</span>' + (b.sasaran ? '<span>' + ik('orang2') + esc(b.sasaran) + '</span>' : '') + '</div>' + b.salah.map(function (x) { return '<div style="margin-top:8px">' + kotak('merah', 'segitiga', esc(x)) + '</div>'; }).join('') + b.ingat.map(function (x) { return '<div style="margin-top:8px">' + kotak('kuning', 'info', esc(x)) + '</div>'; }).join('') + '</article>';
    }).join('') + '</div><div class="kartu apung" style="bottom:12px;margin-top:14px"><p><b style="color:#166534">' + siap + ' siap disimpan</b>' + (salah ? ', <b class="merahkan">' + salah + ' perlu diperbaiki</b>' : '') + '</p><button type="button" class="tb penuh" data-a="simpanTempel"' + (siap && !lebih ? '' : ' disabled') + '>' + ik('simpan', 'k') + 'Simpan' + (salah && siap ? ' ' + siap + ' baris yang benar' : '') + '</button></div>';
}
AKSI.saringTempel = function (el) { Tempel.saring = el.dataset.v; periksaTempel(); };
AKSI.simpanTempel = function (el) {
  var ok = Tempel.baris.filter(function (b) { return !b.salah.length; }), salah = Tempel.baris.filter(function (b) { return b.salah.length; });
  sibuk(el, API.panggil('kegiatan.tempel', { idTahun: S.idTahun, baris: ok.map(function (b) { return { program: b.program, nama: b.nama, mulai: b.mulai, selesai: b.selesai, pj: b.pj, sasaran: b.sasaran }; }) })).then(function (r) {
    roti(r.jumlah + ' kegiatan tersimpan'); Ingat.tempel = salah.map(function (b) { return b.asli; }).join('\n');      // baris yang salah tetap di kotak untuk diperbaiki
    if (salah.length) { $('#teksTempel').value = Ingat.tempel; periksaTempel(); scrollTo({ top: 0, behavior: 'smooth' }); } else App.mundur('#/kelola/kegiatan');
  }, galatRoti);
};

/* ================= KALENDER AKADEMIK (F-09) ================= */
HAL.kAgenda = {
  nav: 'kelola', judul: 'Kalender Akademik', anak: '#/kelola', peran: AD,
  alat: function () { return pilTahun('dalam'); },
  isi: function () {
    if (!S.idTahun) return tanpaTahun();
    var t = Data.tahunIni(), buka = !arsip(), semua = Data.ini().agenda.slice().sort(urutTgl), j = Ingat.jenisAgd, a = semua.filter(function (x) { return !j || x.jenis === j; }), h = S.hariIni, kini = dalamBulan(semua, Aturan.bulanDari(h)).length, nanti = semua.filter(function (x) { return x.mulai > h; }), dekat = semua.filter(function (x) { return x.selesai >= h; })[0];
    var ang = function (l, n) { return '<div style="background:rgba(255,255,255,.13);border-radius:12px;padding:8px"><span class="semester">' + l + '</span><br><b style="font-size:20px" class="angka">' + n + '</b></div>'; };
    return '<div class="tumpuk">' + terkunci() + '<section class="kartu hero" style="display:block"><p class="semester">Tahun ' + esc(t.nama) + '</p><h2 style="font-size:20px;line-height:28px;margin-bottom:14px">' + (dekat ? 'Terdekat: ' + esc(dekat.nama) + '<br><span class="semester">' + Aturan.rentang(dekat.mulai, dekat.selesai, true) + '</span>' : 'Belum ada agenda mendatang') + '</h2><div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px">' + ang('Total', semua.length) + ang('Bulan ini', kini) + ang('Mendatang', nanti.length) + '</div></section>' +
      (buka ? '<div><button type="button" class="tb kecilan" data-a="agenda">' + ik('tambah', 'k') + 'Tambah Agenda</button></div>' : '') +
      '<div class="geser" role="group" aria-label="Saring jenis">' + [''].concat(Aturan.JENIS_AGENDA).map(function (x) { return '<button type="button" class="pil" data-a="saringAgd" data-v="' + x + '" aria-pressed="' + (j === x) + '">' + (x || 'Semua') + '</button>'; }).join('') + '</div>' +
      (a.length ? '<div class="kisi">' + a.map(function (x) { return '<article class="kartu item"><div class="item-atas"><span class="kecil" style="display:flex;gap:7px;align-items:center;margin-top:5px;font-size:14px">' + ik('kalender', 'k') + Aturan.rentang(x.mulai, x.selesai) + '</span>' + lencanaAgenda(x.jenis) + '</div><h3>' + esc(x.nama) + '</h3>' + (x.keterangan ? '<p class="kecil pra" style="margin-top:4px">' + esc(x.keterangan) + '</p>' : '') + (buka ? '<div style="display:flex;justify-content:flex-end;border-top:1px solid var(--jalur);margin-top:10px;padding-top:4px"><button type="button" class="bulat" style="color:var(--utama)" data-a="agenda" data-id="' + x.id + '" aria-label="Ubah ' + esc(x.nama) + '">' + ik('ubah', 'k') + '</button><button type="button" class="bulat merahkan" data-a="hapusAgenda" data-id="' + x.id + '" aria-label="Hapus ' + esc(x.nama) + '">' + ik('hapus', 'k') + '</button></div>' : '') + '</article>'; }).join('') + '</div>' : '<div class="kartu">' + kosong('kalenderHari', semua.length ? '' : 'Belum ada agenda', semua.length ? 'Tidak ada agenda jenis ini.' : 'Tambahkan jadwal ujian, libur, dan pembagian rapor.') + '</div>') + '</div>';
  }
};
AKSI.saringAgd = function (el) { Ingat.jenisAgd = el.dataset.v; App.gambar({ tetap: true }); };
AKSI.agenda = function (el) {
  var t = Data.tahunIni(), a = Data.ini().agenda.filter(function (x) { return x.id === el.dataset.id; })[0] || { jenis: Ingat.jenisAgd || 'Ujian' }, at = 'min="' + t.mulai + '" max="' + t.selesai + '"';
  Lembar.buka({ judul: a.id ? 'Ubah Agenda' : 'Tambah Agenda', sub: 'Hanya informasi, tidak perlu dilaporkan', fokus: a.id ? '' : '#nama', isi: '<form class="form" data-f="agenda" data-id="' + (a.id || '') + '" novalidate>' + isian({ id: 'nama', label: 'Nama agenda', wajib: true, maks: Aturan.BATAS.agenda, nilai: a.nama, attr: 'autocomplete="off"' }) + isian({ id: 'jenis', label: 'Jenis', wajib: true, tipe: 'pilih', opsi: Aturan.JENIS_AGENDA, nilai: a.jenis }) + '<div class="dua">' + isian({ id: 'mulai', label: 'Tanggal mulai', wajib: true, tipe: 'date', nilai: a.mulai, attr: at }) + isian({ id: 'selesai', label: 'Tanggal selesai', wajib: true, tipe: 'date', nilai: a.selesai, attr: at }) + '</div>' + isian({ id: 'keterangan', label: 'Keterangan', tipe: 'area', maks: Aturan.BATAS.keterangan, nilai: a.keterangan }) + '<button class="tb penuh" type="submit">Simpan</button></form>' });
};
FORM.agenda = function (f, btn) {
  var v = { nama: Aturan.rapi(f.nama.value), jenis: f.jenis.value, mulai: f.mulai.value, selesai: f.selesai.value, keterangan: Aturan.rapi(f.keterangan.value, true) }, e = Aturan.cekAgenda(v, Data.tahunIni()); if (!Aturan.kosong(e)) return tampilSalah(f, e);
  kirimForm(f, btn, API.panggil('agenda.simpan', Object.assign(f.dataset.id ? { id: f.dataset.id } : { idTahun: S.idTahun }, v))).then(function () { Lembar.tutup(); App.gambarDiam(true); roti('Agenda tersimpan'); }, function () { });
};
AKSI.hapusAgenda = function (el) { var a = Data.ini().agenda.filter(function (x) { return x.id === el.dataset.id; })[0]; konfirmasi({ judul: 'Hapus agenda?', isi: '"' + a.nama + '" akan dihapus dari kalender akademik.', ya: 'Hapus', bahaya: true }).then(function (y) { if (y) API.panggil('agenda.hapus', { id: a.id }).then(function () { App.gambarDiam(true); roti('Agenda dihapus'); }, galatRoti); }); };

/* ================= TAHUN (F-10) ================= */
HAL.kTahun = {
  nav: 'kelola', judul: 'Tahun', anak: '#/kelola', peran: AD,
  alat: function () { return '<button type="button" class="tb kecilan" data-a="buatTahun" style="margin-right:8px">' + ik('tambah', 'k') + 'Buat Tahun</button>'; },
  isi: function () {
    if (!S.tahun.length) return '<div class="kartu">' + kosong('kalenderHari', 'Belum ada tahun', 'Buat tahun RKT pertama. Statusnya Draf sampai Anda aktifkan.', '<button type="button" class="tb" data-a="buatTahun">Buat Tahun</button>') + '</div>';
    return '<div class="kisi">' + S.tahun.map(function (t) {
      return '<article class="kartu tahun-k' + (t.status === 'Aktif' ? ' aktif' : '') + '"><div class="item-atas"><h2>' + esc(t.nama) + '</h2>' + lencanaTahun(t.status) + '</div><p style="color:var(--teks2)">' + Aturan.namaBulan(Aturan.bulanDari(t.mulai)) + ' – ' + Aturan.namaBulan(Aturan.bulanDari(t.selesai)) + '</p><button type="button" class="menu-baris bagian" data-a="bukaTahun" data-id="' + t.id + '">' + ik('daftar') + '<span>' + (t.jumlah || 0) + ' kegiatan</span>' + ik('kanan', 'k') + '</button><div class="tumpuk rapat">' +
        (t.status === 'Aktif' ? kotak('biru', 'sah', 'Tahun berjalan, terlihat oleh semua pengguna') : t.status === 'Arsip' ? kotak('abu', 'gembok', 'Hanya laporan yang bisa dilengkapi') + '<button type="button" class="tb lembut kecilan" data-a="aktifkanTahun" data-id="' + t.id + '">Aktifkan kembali</button>' : '<button type="button" class="tb penuh" data-a="aktifkanTahun" data-id="' + t.id + '">' + ik('cekBulat', 'k') + 'Aktifkan</button>' + (S.tahun.length > 1 ? '<button type="button" class="tb lembut kecilan" data-a="salinTahun" data-id="' + t.id + '">' + ik('salin', 'k') + 'Salin kegiatan dari tahun lain</button>' : '')) + '</div></article>';
    }).join('') + '</div>';
  }
};
AKSI.bukaTahun = function (el) { if (el.dataset.id !== S.idTahun) { var t = Data.tahun(el.dataset.id); S.idTahun = t.id; S.bulan = Data.bulanAwal(t); Ingat.lap = null; } App.ke('#/kelola/kegiatan'); };
AKSI.buatTahun = function () {
  var akhir = S.tahun[0], y = akhir ? Aturan.pecah(akhir.mulai).y + 1 : Aturan.pecah(S.hariIni).y + (Aturan.pecah(S.hariIni).m >= 10 ? 1 : 0), aj = akhir && Aturan.pecah(akhir.mulai).m === 7, rd = function (v, l, c) { return '<label><input type="radio" name="periode" value="' + v + '"' + (c ? ' checked' : '') + '><span>' + l + '</span>' + ik('cekBulat') + '</label>'; };
  Lembar.buka({ judul: 'Buat Tahun Baru', sub: 'Disimpan sebagai Draf, hanya terlihat oleh Admin', isi: '<form class="form" data-f="tahun" novalidate><div class="isian"><span class="lbl">Periode RKT</span><div class="pilihan dua" role="radiogroup" aria-label="Periode RKT">' + rd('kalender', 'Januari–Desember', !aj) + rd('ajaran', 'Juli–Juni', aj) + '</div></div>' + isian({ id: 'tahunMulai', label: 'Dimulai tahun', wajib: true, tipe: 'number', nilai: y, attr: 'inputmode="numeric" min="2020" max="2099"' }) + (S.tahun.length ? isian({ id: 'salinDari', label: 'Salin kegiatan dari', tipe: 'pilih', opsi: [['', 'Tidak menyalin']].concat(S.tahun.map(function (t) { return [t.id, t.nama + ' (' + (t.jumlah || 0) + ' kegiatan)']; })), bantu: 'Tanggal digeser mengikuti tahunnya. Laporan, keputusan tunda atau batal, dan kalender akademik tidak ikut disalin.' }) : '') + '<button class="tb penuh" type="submit">Buat Tahun</button></form>' });
};
FORM.tahun = function (f, btn) {
  kirimForm(f, btn, simpanLalu('tahun.buat', { periode: f.periode.value, tahunMulai: f.tahunMulai.value, salinDari: f.salinDari ? f.salinDari.value : '' }, [['auth.boot', {}]])).then(function (r) { if (!S.idTahun) { S.idTahun = r.id; S.bulan = Data.bulanAwal(Data.tahun(r.id)); } Lembar.tutup(); App.gambarDiam(true); Data.muatTahun(r.id, true).catch(function () { }); roti('Tahun dibuat' + (r.disalin ? ', ' + r.disalin + ' kegiatan disalin' : '')); }, function () { });
};
AKSI.salinTahun = function (el) { var t = Data.tahun(el.dataset.id); Lembar.buka({ judul: 'Salin kegiatan', sub: 'Ke tahun ' + t.nama, isi: '<form class="form" data-f="salin" data-id="' + t.id + '">' + isian({ id: 'dari', label: 'Dari tahun', tipe: 'pilih', opsi: S.tahun.filter(function (x) { return x.id !== t.id; }).map(function (x) { return [x.id, x.nama + ' (' + (x.jumlah || 0) + ' kegiatan)']; }), bantu: 'Kegiatan yang sudah ada dengan nama dan tanggal sama tidak disalin lagi.' }) + '<button class="tb penuh" type="submit">Salin</button></form>' }); };
FORM.salin = function (f, btn) { kirimForm(f, btn, simpanLalu('tahun.salin', { dari: f.dari.value, ke: f.dataset.id }, [['auth.boot', {}], ['data.tahun', { idTahun: f.dataset.id }]]), 'Menyalin…').then(function (r) { Lembar.tutup(); App.gambarDiam(true); roti(r.disalin + ' kegiatan disalin'); }, function () { }); };
AKSI.aktifkanTahun = function (el) {
  var t = Data.tahun(el.dataset.id), a = S.tahun.filter(function (x) { return x.status === 'Aktif'; })[0];
  konfirmasi({ judul: 'Aktifkan ' + t.nama + '?', isi: 'Semua pengguna akan melihat tahun ' + t.nama + ' sebagai halaman pertama.' + (a ? ' Tahun ' + a.nama + ' otomatis diarsipkan; laporannya masih bisa dilengkapi.' : ''), ya: 'Aktifkan' }).then(function (y) {
    if (y) simpanLalu('tahun.aktifkan', { id: t.id }, [['auth.boot', {}], ['data.tahun', { idTahun: t.id }]]).then(function () { S.idTahun = t.id; S.bulan = Data.bulanAwal(Data.tahun(t.id)); Ingat.lap = null; App.gambarDiam(true); roti('Tahun ' + t.nama + ' aktif'); }, galatRoti);
  });
};

/* ================= PENGGUNA (F-12) ================= */
HAL.kPengguna = {
  nav: 'kelola', judul: 'Pengguna', anak: '#/kelola', peran: AD,
  perlu: function () { return S.pengguna ? null : Data.muatPengguna(); },
  alat: function () { return '<button type="button" class="tb kecilan" data-a="pengguna" style="margin-right:8px">' + ik('orangTambah', 'k') + 'Tambah</button>'; },
  isi: function () { return '<div class="tumpuk"><div class="dgn-ikon">' + ik('cari') + '<input class="input" type="search" id="cariPgn" value="' + esc(Ingat.cariPgn) + '" placeholder="Cari nama atau username" aria-label="Cari pengguna" autocomplete="off"></div><div class="geser" role="group" aria-label="Saring peran">' + [''].concat(Aturan.PERAN).map(function (x) { return '<button type="button" class="pil" data-a="saringPgn" data-v="' + x + '" aria-pressed="' + (Ingat.rolePgn === x) + '">' + (x || 'Semua') + '</button>'; }).join('') + '</div><div id="daftarPgn">' + this.daftar() + '</div></div>'; },
  daftar: function () {
    var q = Ingat.cariPgn.trim().toLowerCase(), a = S.pengguna.filter(function (u) { return (!Ingat.rolePgn || u.role === Ingat.rolePgn) && (!q || (u.nama + ' ' + u.username).toLowerCase().indexOf(q) >= 0); }).sort(function (x, y) { return Aturan.PERAN.indexOf(x.role) - Aturan.PERAN.indexOf(y.role) || x.nama.localeCompare(y.nama, 'id'); });
    return a.length ? '<div class="kisi">' + a.map(function (u) { return '<article class="kartu"><div style="display:flex;gap:12px;align-items:center"><span class="avatar"' + (u.aktif ? '' : ' style="background:var(--muda);color:var(--gelap)"') + '>' + esc(inisial(u.nama)) + '</span><div style="flex:1;min-width:0"><h3 style="font-size:16px;line-height:22px;font-weight:600">' + esc(u.nama) + '</h3><p class="kecil">@' + esc(u.username) + '</p></div><button type="button" class="bulat" data-a="menuPengguna" data-id="' + u.id + '" aria-label="Pilihan untuk ' + esc(u.nama) + '">' + ik('titik') + '</button></div><div style="display:flex;justify-content:space-between;border-top:1px solid var(--jalur);margin-top:12px;padding-top:12px"><span class="st ' + (u.role === 'Admin' ? 'st-agenda' : u.role === 'Guru' ? 'st-akan-datang' : 'st-berlangsung') + '">' + u.role + '</span><span class="st ' + (u.aktif ? 'st-terlaksana' : 'st-dibatalkan') + '">' + (u.aktif ? 'Aktif' : 'Nonaktif') + '</span></div></article>'; }).join('') + '</div>' : '<div class="kartu">' + kosong('orang2', '', 'Tidak ada pengguna yang cocok.') + '</div>';
  },
  pasang: function (el) { var c = $('#cariPgn', el); if (c) c.addEventListener('input', debounce(function () { Ingat.cariPgn = c.value; $('#daftarPgn').innerHTML = HAL.kPengguna.daftar(); }, 120)); }
};
var BACA_PGN = function () { return [['pengguna.daftar', {}], ['auth.boot', {}]].concat(S.idTahun ? [['data.tahun', { idTahun: S.idTahun }]] : []); };
function orangnya(id) { return S.pengguna.filter(function (u) { return u.id === id; })[0]; }
AKSI.saringPgn = function (el) { Ingat.rolePgn = el.dataset.v; App.gambar({ tetap: true }); };
AKSI.menuPengguna = function (el) { var u = orangnya(el.dataset.id), saya = u.id === S.saya.id, b = function (a, i, l, m) { return '<button type="button" class="menu-baris' + (m ? ' merahkan' : '') + '" data-a="' + a + '" data-id="' + u.id + '">' + ik(i) + '<span>' + l + '</span></button>'; }; Lembar.buka({ judul: u.nama, sub: '@' + u.username, isi: b('pengguna', 'ubah', 'Ubah nama, username, atau peran') + (saya ? '' : b('resetPengguna', 'kunci', 'Reset password') + b('statusPengguna', u.aktif ? 'gembok' : 'cekBulat', u.aktif ? 'Nonaktifkan akun' : 'Aktifkan akun') + (u.terhubung ? '' : b('hapusPengguna', 'hapus', 'Hapus akun', true))) }); };
AKSI.pengguna = function (el) {
  var u = el.dataset.id ? orangnya(el.dataset.id) : { role: 'Guru' };
  Lembar.buka({ judul: u.id ? 'Ubah Pengguna' : 'Tambah Pengguna', fokus: '#nama', isi: '<form class="form" data-f="pengguna" data-id="' + (u.id || '') + '" novalidate>' + isian({ id: 'nama', label: 'Nama lengkap', wajib: true, maks: 100, nilai: u.nama, ph: 'Beserta gelar', attr: 'autocomplete="off"' }) + isian({ id: 'username', label: 'Username', wajib: true, maks: 100, nilai: u.username, ph: 'budi.santoso atau email', attr: 'autocomplete="off" autocapitalize="off" spellcheck="false"' }) + isian({ id: 'role', label: 'Peran', wajib: true, tipe: 'pilih', opsi: Aturan.PERAN, nilai: u.role }) + (u.id ? '' : '<span class="bantu">' + ik('info') + '<span>Password awal dibuat otomatis dan ditampilkan satu kali setelah disimpan.</span></span>') + '<button class="tb penuh" type="submit">Simpan</button></form>' });
};
FORM.pengguna = function (f, btn) {
  var v = { nama: Aturan.rapi(f.nama.value), username: Aturan.rapi(f.username.value).toLowerCase(), role: f.role.value }, e = Aturan.cekPengguna(v); if (!Aturan.kosong(e)) return tampilSalah(f, e);
  kirimForm(f, btn, simpanLalu('pengguna.simpan', Object.assign({ id: f.dataset.id }, v), BACA_PGN())).then(function (r) { App.gambarDiam(true); if (r.sandi) tampilSandi(v.nama, r); else { Lembar.tutup(); roti('Pengguna tersimpan'); } }, function () { });
};
function tampilSandi(nama, r) { Lembar.buka({ judul: 'Password untuk ' + nama, sub: 'Hanya ditampilkan sekali. Kirimkan ke orangnya, lalu minta segera diganti di menu Profil.', isi: '<div class="tumpuk"><div><p class="kecil">Username</p><p class="sandi" style="font-size:17px">' + esc(r.username) + '</p></div><div><p class="kecil">Password</p><p class="sandi" id="sandiBaru">' + esc(r.sandi) + '</p></div><button type="button" class="tb penuh" data-a="salinSandi" data-u1="' + esc(r.username) + '">' + ik('salin', 'k') + 'Salin username dan password</button></div>' }); }
AKSI.salinSandi = function (el) { salinTeks('Program Kerja Tahunan\n' + location.href.split('#')[0] + '\nUsername: ' + el.dataset.u1 + '\nPassword: ' + $('#sandiBaru').textContent); };
AKSI.resetPengguna = function (el) { var u = orangnya(el.dataset.id); konfirmasi({ judul: 'Reset password?', isi: u.nama + ' akan keluar dari semua perangkat dan perlu masuk dengan password baru.', ya: 'Reset' }).then(function (y) { if (y) API.panggil('pengguna.reset', { id: u.id }).then(function (r) { tampilSandi(u.nama, r); }, galatRoti); }); };
AKSI.statusPengguna = function (el) { var u = orangnya(el.dataset.id), jalan = function () { simpanLalu('pengguna.status', { id: u.id, aktif: !u.aktif }, BACA_PGN()).then(function () { App.gambarDiam(true); roti(u.aktif ? 'Akun dinonaktifkan' : 'Akun diaktifkan'); }, galatRoti); }; if (!u.aktif) { Lembar.tutup(); return jalan(); } konfirmasi({ judul: 'Nonaktifkan akun?', isi: u.nama + ' tidak bisa masuk lagi. Kegiatan dan laporannya tetap tersimpan.', ya: 'Nonaktifkan', bahaya: true }).then(function (y) { if (y) jalan(); }); };
AKSI.hapusPengguna = function (el) { var u = orangnya(el.dataset.id); konfirmasi({ judul: 'Hapus akun?', isi: 'Akun ' + u.nama + ' akan dihapus permanen.', ya: 'Hapus', bahaya: true }).then(function (y) { if (y) simpanLalu('pengguna.hapus', { id: u.id }, BACA_PGN()).then(function () { App.gambarDiam(true); roti('Akun dihapus'); }, galatRoti); }); };

/* ================= PENGATURAN (F-13) ================= */
HAL.kPengaturan = {
  nav: 'kelola', judul: 'Pengaturan', anak: '#/kelola', peran: AD, tetap: true, sempit: true,
  isi: function () {
    var s = S.sekolah; return '<form class="kartu form" data-f="pengaturan" novalidate><div style="display:flex;gap:12px;align-items:center;border-bottom:1px solid var(--jalur);padding-bottom:14px"><span class="lk sudut">' + ik('gedung') + '</span><div><h2 class="judul">Identitas sekolah</h2><p class="kecil">Dipakai di halaman masuk dan kepala rekap PDF</p></div></div>' + isian({ id: 'NamaSekolah', label: 'Nama sekolah', wajib: true, maks: 100, nilai: s.NamaSekolah === 'Nama Sekolah' ? '' : s.NamaSekolah }) + isian({ id: 'AlamatSekolah', label: 'Alamat sekolah', tipe: 'area', maks: 300, nilai: s.AlamatSekolah }) + isian({ id: 'NamaKepalaSekolah', label: 'Nama kepala sekolah', maks: 100, nilai: s.NamaKepalaSekolah, ph: 'Beserta gelar' }) + isian({ id: 'NIPKepalaSekolah', label: 'NIP kepala sekolah', maks: 30, nilai: s.NIPKepalaSekolah, attr: 'inputmode="numeric"' }) + isian({ id: 'ZonaWaktu', label: 'Zona waktu', tipe: 'pilih', opsi: Aturan.ZONA, nilai: s.ZonaWaktu || 'Asia/Jakarta' }) + '<button class="tb penuh" type="submit">' + ik('simpan', 'k') + 'Simpan Pengaturan</button></form>';
  }
};
FORM.pengaturan = function (f, btn) { var v = nilaiForm(f); if (!v.NamaSekolah.trim()) return tampilSalah(f, { NamaSekolah: 'Nama sekolah wajib diisi.' }); tampilSalah(f, {}); kirimForm(f, btn, simpanLalu('pengaturan.simpan', v, [['auth.boot', {}]])).then(function () { App.kerangka(); App.gambar({ tetap: true }); roti('Pengaturan tersimpan'); }, function () { }); };
