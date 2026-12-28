/* halaman.js — Bulan Ini, Kalender, Detail, Isi Laporan, Laporan, Profil.
   Semua digambar dari data di HP; tidak ada halaman di sini yang menunggu server. */
'use strict';
var HAL = {}, AKSI = {}, FORM = {}, UBAH = {};
/* Pilihan tampilan & ketikan yang belum disimpan; hilang saat keluar */
var Ingat; function bersihkanLayar() { Ingat = { saya: false, kal: 'semua', lap: null, ketik: {}, tempel: '', cariKgt: '', blnKgt: '', prgKgt: '', jenisAgd: '', cariPgn: '', rolePgn: '' }; } bersihkanLayar(); window.bersihkanLayar = bersihkanLayar;

/* ================= pertanyaan ke data ================= */
function guru() { return S.saya.role === 'Guru'; }
function admin() { return S.saya.role === 'Admin'; }
function pengelola() { return !guru(); }
function namaOrang(id) { var d = Data.ini(); return id ? (d && d.orang[id]) || 'Pengguna terhapus' : ''; }
function titikAkhir(s) { return /\.$/.test(s) ? s : s + '.'; }
function arsip() { var t = Data.tahunIni(); return !!t && t.status === 'Arsip'; }
function punyaSaya(k) { return k.pj === S.saya.id; }
function bolehLapor(k) { return !k.keputusan && (!guru() || punyaSaya(k)); }
function perluLapor(k) { return bolehLapor(k) && S.hariIni >= k.mulai && (!k.laporan || k.laporan.status !== 'Terkirim'); }
function urutTgl(a, b) { return a.mulai < b.mulai ? -1 : a.mulai > b.mulai ? 1 : a.selesai < b.selesai ? -1 : a.selesai > b.selesai ? 1 : a.nama.localeCompare(b.nama, 'id'); }
function dalamBulan(daftar, ym) { var r = Aturan.rentangBulan(ym); return daftar.filter(function (x) { return x.mulai <= r.selesai && x.selesai >= r.mulai; }).sort(urutTgl); }
function tindakLanjut() {
  return Data.ini().kegiatan.filter(function (k) { return (k.status === 'Belum Dilaporkan' || k.status === 'Perlu Perbaikan') && (!guru() || punyaSaya(k)); })
    .sort(function (a, b) { return a.status !== b.status ? (a.status === 'Perlu Perbaikan' ? -1 : 1) : a.selesai < b.selesai ? -1 : 1; });
}
function laporanTerbaru() { return Data.ini().kegiatan.filter(function (k) { return k.laporan && k.laporan.status === 'Terkirim'; }).sort(function (a, b) { return a.laporan.pada < b.laporan.pada ? 1 : -1; }).slice(0, 3); }
function catatanJadwal(k, ym) {
  var c = [];
  if (ym && k.mulai < ym + '-01') c.push('Lanjutan dari ' + Aturan.BULAN[Aturan.pecah(k.mulai).m - 1]);
  else if (k.mulai !== k.selesai && !Aturan.sebulanPenuh(k.mulai, k.selesai)) c.push(Aturan.rentang(k.mulai, k.selesai));
  if (k.mulaiAwal) c.push('Dijadwal ulang dari ' + Aturan.tglPendek(k.mulaiAwal));
  return c.join(' · ');
}
function ubin(x, warna) {
  var p = Aturan.pecah(x.mulai);
  if (Aturan.sebulanPenuh(x.mulai, x.selesai)) return '<span class="ubin ' + (warna || '') + '"><b>' + Aturan.BULAN3[p.m - 1] + '</b>penuh</span>';
  return '<span class="ubin ' + (warna || '') + '"><b>' + ('0' + p.d).slice(-2) + '</b>' + Aturan.HARI3[Aturan.hariKe(x.mulai)] + '</span>';
}
function barisKegiatan(k, ym, opsiB) {
  var c = catatanJadwal(k, ym); opsiB = opsiB || {};
  return '<li><a class="baris pecah" href="#/kegiatan/' + esc(k.id) + '">' + ubin(k, k.status === 'Belum Dilaporkan' ? 'merah' : '') + '<span class="tengah"><span><span class="nama">' + esc(k.nama) + '</span>' + (c ? '<br><span class="kecil">' + esc(c) + '</span>' : '') + (opsiB.catatan && k.laporan && k.laporan.catatan ? '<br><span class="kecil">Catatan: ' + esc(k.laporan.catatan) + '</span>' : '') + '</span>' + lencana(k.status) + '</span>' + ik('kanan', 'k') + '</a></li>';
}
function barisAgenda(a, sempit) {
  var c = a.mulai !== a.selesai ? Aturan.rentang(a.mulai, a.selesai) : '';
  return '<li><button type="button" class="baris' + (sempit ? '' : ' pecah') + '" data-a="lihatAgenda" data-id="' + esc(a.id) + '">' + ubin(a, 'ungu') + '<span class="tengah"><span><span class="nama">' + esc(a.nama) + '</span>' + (c ? '<br><span class="kecil">' + c + '</span>' : '') + '</span>' + lencanaAgenda(a.jenis) + '</span></button></li>';
}
function tahunMemuat(tgl) { return S.tahun.filter(function (t) { return t.mulai <= tgl && t.selesai >= tgl; }).sort(function (a, b) { return a.status === 'Aktif' ? -1 : b.status === 'Aktif' ? 1 : 0; })[0] || null; }
function pilTahun(kelas) { var t = Data.tahunIni(); return S.tahun.length > 1 ? '<button type="button" class="pil ' + (kelas || '') + '" data-a="pilihTahun" aria-label="Pilih tahun, sekarang ' + esc(t.nama) + '">' + esc(t.nama) + (t.status !== 'Aktif' ? ' · ' + esc(t.status) : '') + ik('bawah', 'k') + '</button>' : ''; }

/* Belum ada tahun yang bisa dibuka */
function tanpaTahun() { return admin() ? langkahAwal() : '<div class="kartu">' + kosong('kalenderHari', 'RKT belum tersedia', 'Admin sekolah sedang menyiapkan kegiatan tahun ini. Coba buka lagi nanti.') + '</div>'; }
/* Panduan singkat untuk Admin sampai tahun pertama diaktifkan */
function langkahAwal() {
  var d = Data.ini(), l = [['pengaturan', 'Isi identitas sekolah', S.sekolah.NamaSekolah && S.sekolah.NamaSekolah !== 'Nama Sekolah'], ['pengguna', 'Tambah kepala sekolah dan guru', S.pengguna && S.pengguna.length > 1], ['tahun', 'Buat tahun RKT', S.tahun.length], ['tempel', 'Tempel kegiatan dari Excel', d && d.kegiatan.length], ['agenda', 'Isi kalender akademik', d && d.agenda.length], ['tahun', 'Aktifkan tahunnya', false]];
  return '<section class="kartu"><h2 class="judul" style="margin-bottom:4px">Menyiapkan aplikasi</h2><p class="kecil" style="margin-bottom:8px">Kerjakan berurutan. Guru dan kepala sekolah baru melihat jadwal setelah tahunnya diaktifkan.</p>' + l.map(function (x, i) { return '<a class="menu-baris" href="#/kelola/' + x[0] + '"><span class="st ' + (x[2] ? 'st-terlaksana' : 'st-akan-datang') + '" style="flex:none">' + (x[2] ? ik('cek', 'k') + '<span class="sembunyi">Sudah</span>' : i + 1) + '</span><span>' + x[1] + '</span>' + ik('kanan', 'k') + '</a>'; }).join('') + '</section>';
}

/* ================= BULAN INI (F-02) ================= */
HAL.bulan = {
  nav: 'bulan', judul: 'Bulan Ini',
  isi: function () {
    if (!S.idTahun) return tanpaTahun();
    var ym = S.bulan, t = Data.tahunIni(), d = Data.ini(), semua = dalamBulan(d.kegiatan, ym), h = Aturan.hitung(semua), kini = Aturan.bulanDari(S.hariIni);
    var tampil = guru() && Ingat.saya ? semua.filter(punyaSaya) : semua, agenda = dalamBulan(d.agenda, ym), tl = tindakLanjut(), lb = laporanTerbaru(), th = Aturan.hitung(d.kegiatan);
    var kiri = tahunMemuat(Aturan.tambahBulan(ym + '-01', -1)), kanan = tahunMemuat(Aturan.tambahBulan(ym + '-01', 1)), bisaHariIni = ym !== kini && tahunMemuat(S.hariIni);
    var pt = pilTahun();
    var hero = '<section class="kartu hero l2">' + (pt || bisaHariIni ? '<div class="hero-alat">' + (pt || '<span></span>') + (bisaHariIni ? '<button type="button" class="pil" data-a="hariIni">Hari ini</button>' : '') + '</div>' : '') +
      '<div class="hero-atas"><button type="button" class="bulat" data-a="geserBulan" data-n="-1" aria-label="Bulan sebelumnya"' + (kiri ? '' : ' disabled') + '>' + ik('kiri') + '</button><div><h2>' + Aturan.namaBulan(ym) + '</h2><p class="semester">Semester ' + Aturan.semester(ym) + '</p></div><button type="button" class="bulat" data-a="geserBulan" data-n="1" aria-label="Bulan berikutnya"' + (kanan ? '' : ' disabled') + '>' + ik('kanan') + '</button></div>' +
      '<div class="hero-bawah"><span>' + ik('daftar') + semua.length + ' kegiatan</span><a class="tb putih kecilan" href="#/kalender">Lihat kalender</a></div></section>';
    var ring = function (n, w, l) { return '<div>' + cincin(n, h.total, w, false, n) + '<span class="kecil">' + l + '</span></div>'; };
    var ringkasan = '<section class="kartu l2"><div class="kepala"><h2 class="judul">Ringkasan</h2><span class="kecil">' + Aturan.namaBulan(ym) + '</span></div><div class="cincin3">' + ring(h.terlaksana, 'var(--utama)', 'Terlaksana') + ring(h.akan, 'var(--sedang)', 'Akan Datang') + ring(h.belum, 'var(--bahaya)', 'Belum Dilaporkan') + '</div></section>';
    var daftar = '<section class="kartu l2 r2"><div class="kepala"><h2 class="judul">Kegiatan bulan ini</h2><span style="display:flex;gap:4px;align-items:center">' + (guru() ? '<button type="button" class="pil dalam" data-a="kegiatanSaya" aria-pressed="' + Ingat.saya + '">Kegiatan saya</button>' : '') + '<button type="button" class="bulat" data-a="cari" aria-label="Cari kegiatan">' + ik('cari') + '</button></span></div>' +
      (tampil.length ? '<ul class="daftar">' + tampil.map(function (k) { return barisKegiatan(k, ym); }).join('') + '</ul>' : kosong('kalender', '', semua.length ? 'Tidak ada kegiatan Anda di bulan ini.' : 'Belum ada kegiatan di bulan ini.', admin() && !semua.length && !arsip() ? '<a class="tb kecilan" href="#/kelola/kegiatan/baru">' + ik('tambah', 'k') + 'Tambah Kegiatan</a>' : '')) + '</section>';
    var kal = '<section class="kartu u3"><div class="kepala"><h2 class="judul">Kalender akademik</h2></div>' + (agenda.length ? '<ul class="daftar">' + agenda.map(function (a) { return barisAgenda(a, true); }).join('') + '</ul>' : '<p class="kecil">Tidak ada agenda di bulan ini.</p>') + '</section>';
    var tindak = '<section class="kartu u2"><div class="kepala"><h2 class="judul">Perlu Ditindaklanjuti</h2>' + (tl.length ? '<span class="st st-belum-dilaporkan angka">' + tl.length + '</span>' : '') + '</div>' +
      (tl.length ? '<ul class="daftar">' + tl.slice(0, 3).map(function (k) { return '<li><a class="baris" href="#/kegiatan/' + k.id + '"><span class="tengah"><span class="nama">' + esc(k.nama) + '</span><span class="kecil">' + Aturan.rentang(k.mulai, k.selesai) + (k.laporan && k.laporan.catatan ? '<br>Catatan: ' + esc(k.laporan.catatan) : '') + '</span>' + lencana(k.status) + '</span>' + ik('kanan', 'k') + '</a></li>'; }).join('') + '</ul>' + (tl.length > 3 ? '<button type="button" class="tb lembut penuh kecilan" data-a="tindakLanjut" style="margin-top:8px">Lihat semua (' + tl.length + ')</button>' : '') : '<p class="kecil">Semua kegiatan yang lewat sudah dilaporkan.</p>') + '</section>';
    var per = Aturan.daftarBulan(t.mulai).map(function (b) { var x = Aturan.hitung(d.kegiatan.filter(function (k) { return Aturan.bulanDari(k.mulai) === b; })); x.b = b; return x; }), maks = Math.max.apply(null, per.map(function (x) { return x.penyebut; }).concat(1));
    var capaian = '<section class="kartu u1"><div class="kepala"><h2 class="judul">Capaian setahun</h2><span class="kecil">' + esc(t.nama) + '</span></div><div style="display:flex;align-items:baseline;gap:10px"><span class="persen angka">' + Aturan.persenTeks(th) + '</span><span class="kecil">' + th.terlaksana + ' dari ' + th.penyebut + ' kegiatan</span></div><div class="bilah"><i style="width:' + (th.persen || 0) + '%"></i></div>' +
      '<div class="batang">' + per.map(function (x) { var n = Aturan.namaBulan(x.b); return '<button type="button" data-a="keBulan" data-b="' + x.b + '" class="' + (x.b === ym ? 'kini' : '') + '" aria-label="' + n + ': ' + x.terlaksana + ' dari ' + x.penyebut + ' terlaksana" title="' + n + ': ' + x.terlaksana + ' dari ' + x.penyebut + '"><i style="height:' + Math.round(x.penyebut / maks * 52) + 'px"><em style="height:' + (x.penyebut ? x.terlaksana / x.penyebut * 100 : 0) + '%"></em></i><span aria-hidden="true">' + Aturan.BULAN[Aturan.pecah(x.b + '-01').m - 1][0] + '</span></button>'; }).join('') + '</div></section>';
    var terbaru = '<section class="kartu u4"><div class="kepala"><h2 class="judul">Laporan terbaru</h2>' + (pengelola() ? '<a href="#/laporan">Semua</a>' : '') + '</div>' + (lb.length ? '<ul class="daftar">' + lb.map(function (k) { return '<li><a class="baris" style="min-height:52px" href="#/kegiatan/' + k.id + '"><span style="color:var(--utama);display:flex">' + ik('berkas') + '</span><span class="tengah"><span class="nama">' + esc(k.nama) + '</span></span>' + ik('kanan', 'k') + '</a></li>'; }).join('') + '</ul>' : '<p class="kecil">Belum ada laporan terkirim.</p>') + '</section>';
    var tbl = function (a, i, l) { return '<button type="button" data-a="' + a + '"><span class="lk">' + ik(i) + '</span>' + l + '</button>'; };
    var cepat = '<nav class="cepat lebar" aria-label="Tombol cepat">' + tbl('isiCepat', 'isi', 'Isi Laporan') + '<a href="#/kalender"><span class="lk">' + ik('kalenderHari') + '</span>Kalender</a>' + tbl('cari', 'cari', 'Cari') + (pengelola() ? tbl('unduhPdf', 'pdf', 'Unduh PDF') : '') + '</nav>';
    var awal = admin() && t.status === 'Draf' ? '<div class="lebar">' + (S.tahun.every(function (x) { return x.status === 'Draf'; }) ? langkahAwal() : terkunci()) + '</div>' : '';
    return '<div class="grid bento" id="geser">' + awal + hero + ringkasan + daftar + kal + tindak + capaian + terbaru + cepat + '</div>';
  },
  pasang: function (el) {                                                      // geser layar ke kiri/kanan = pindah bulan
    var g = $('#geser', el), x = 0, y = 0, t = 0; if (!g) return;
    g.addEventListener('touchstart', function (e) { if (e.touches.length === 1) { x = e.touches[0].clientX; y = e.touches[0].clientY; t = Date.now(); } else t = 0; }, { passive: true });
    g.addEventListener('touchend', function (e) { var dx = e.changedTouches[0].clientX - x, dy = e.changedTouches[0].clientY - y; if (t && Date.now() - t < 700 && Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 2) geserBulan(dx < 0 ? 1 : -1); }, { passive: true });
  }
};
function keBulan(ym) {
  var t = Data.tahunIni(); if (!t || ym + '-01' < Aturan.bulanDari(t.mulai) + '-01' || ym + '-01' > t.selesai) t = tahunMemuat(ym + '-01'); if (!t) return false;
  S.bulan = ym; if (t.id !== S.idTahun) { S.idTahun = t.id; Ingat.lap = null; } return true;
}
function geserBulan(n) { if (keBulan(Aturan.bulanDari(Aturan.tambahBulan(S.bulan + '-01', n)))) App.gambar({ tetap: true }); }
AKSI.geserBulan = function (el) { geserBulan(+el.dataset.n); };
AKSI.hariIni = function () { if (keBulan(Aturan.bulanDari(S.hariIni))) App.gambar({ tetap: true }); };
AKSI.keBulan = function (el) { Lembar.tutup(); if (keBulan(el.dataset.b)) { if (App.rute.nama === 'bulan') { App.gambar(); scrollTo(0, 0); } else App.ke('#/bulan'); } };
AKSI.kegiatanSaya = function () { Ingat.saya = !Ingat.saya; App.gambar({ tetap: true }); };
AKSI.tindakLanjut = function () { var tl = S.idTahun && Data.ini() ? tindakLanjut() : []; Lembar.buka({ judul: 'Perlu Ditindaklanjuti', sub: tl.length ? tl.length + ' kegiatan di tahun ' + Data.tahunIni().nama : '', isi: tl.length ? '<ul class="daftar">' + tl.map(function (k) { return barisKegiatan(k, '', { catatan: true }); }).join('') + '</ul>' : kosong('cekBulat', 'Semua beres', 'Tidak ada laporan yang tertinggal.') }); };
AKSI.isiCepat = function () {
  if (!S.idTahun) return; var a = Data.ini().kegiatan.filter(perluLapor).sort(function (x, y) { return x.selesai < y.selesai ? -1 : 1; });
  Lembar.buka({ judul: 'Isi Laporan', sub: a.length ? 'Pilih kegiatan yang ingin dilaporkan' : '', isi: a.length ? '<ul class="daftar">' + a.map(function (k) { return '<li><a class="baris pecah" href="#/kegiatan/' + k.id + '/laporan">' + ubin(k) + '<span class="tengah"><span class="nama">' + esc(k.nama) + '</span>' + lencana(k.status) + '</span>' + ik('kanan', 'k') + '</a></li>'; }).join('') + '</ul>' : kosong('cekBulat', 'Tidak ada yang perlu dilaporkan', guru() ? 'Kegiatan yang menjadi tanggung jawab Anda sudah dilaporkan atau belum dimulai.' : 'Semua kegiatan sudah dilaporkan atau belum dimulai.') });
};
AKSI.cari = function () {
  if (!S.idTahun) return;
  var cari = function (q) {
    q = q.trim().toLowerCase(); if (q.length < 2) return '<p class="kecil" style="padding:14px 0">Ketik nama kegiatan, program, atau penanggung jawab.</p>';
    var cocok = function (s) { return String(s).toLowerCase().indexOf(q) >= 0; }, d = Data.ini();
    var k = d.kegiatan.filter(function (x) { return cocok(x.nama) || cocok(x.program) || cocok(namaOrang(x.pj)); }).sort(urutTgl), a = d.agenda.filter(function (x) { return cocok(x.nama) || cocok(x.jenis); }).sort(urutTgl);
    if (!k.length && !a.length) return kosong('cari', '', 'Tidak ada yang cocok dengan pencarian ini.');
    return '<ul class="daftar">' + k.slice(0, 40).map(function (x) { return '<li><a class="baris pecah" href="#/kegiatan/' + x.id + '"><span class="tengah"><span><span class="nama">' + esc(x.nama) + '</span><br><span class="kecil">' + Aturan.rentang(x.mulai, x.selesai) + '</span></span>' + lencana(x.status) + '</span>' + ik('kanan', 'k') + '</a></li>'; }).join('') + a.slice(0, 20).map(function (x) { return barisAgenda(x); }).join('') + '</ul>' + (k.length > 40 ? '<p class="kecil">Menampilkan 40 dari ' + k.length + ' kegiatan. Ketik lebih lengkap.</p>' : '');
  };
  Lembar.buka({ judul: 'Cari kegiatan', sub: 'Tahun ' + Data.tahunIni().nama, fokus: '#cariTeks', isi: '<div class="dgn-ikon" style="margin:4px 0 8px">' + ik('cari') + '<input class="input" id="cariTeks" type="search" aria-label="Cari" placeholder="Nama kegiatan, program…" autocomplete="off"></div><div id="cariHasil" style="min-height:240px">' + cari('') + '</div>',
    pasang: function (d) { $('#cariTeks', d).addEventListener('input', function () { $('#cariHasil', d).innerHTML = cari(this.value); }); } });
};
AKSI.pilihTahun = function () {
  Lembar.buka({ judul: 'Pilih tahun', isi: '<div>' + S.tahun.map(function (t) { return '<button type="button" class="menu-baris" data-a="gantiTahun" data-id="' + t.id + '">' + ik(t.id === S.idTahun ? 'cekBulat' : 'kalender') + '<span>' + esc(t.nama) + '<br><span class="kecil">' + Aturan.tglPendek(t.mulai) + ' – ' + Aturan.tglPendek(t.selesai) + '</span></span>' + lencanaTahun(t.status) + '</button>'; }).join('') + '</div>' });
  Data.siapkanTahun(S.tahun.slice(0, 4).map(function (t) { return t.id; }));      // disiapkan selagi pengguna memilih
};
AKSI.gantiTahun = function (el) { Lembar.tutup(); gantiTahun(el.dataset.id); };
function gantiTahun(id) {
  var t = Data.tahun(id); if (!t || id === S.idTahun) return;
  S.idTahun = id; S.bulan = S.hariIni >= t.mulai && S.hariIni <= t.selesai ? Aturan.bulanDari(S.hariIni) : Aturan.bulanDari(t.status === 'Arsip' ? t.selesai : t.mulai); Ingat.lap = null; App.gambar({ tetap: true });
}
function lencanaTahun(s) { return '<span class="st ' + (s === 'Aktif' ? 'st-terlaksana' : s === 'Draf' ? 'st-akan-datang' : 'st-ditunda') + '">' + esc(s) + '</span>'; }
function rincianAgenda(a) { return '<dl class="rincian"><div><span class="lk sudut">' + ik('kalender') + '</span><div><dt>Tanggal</dt><dd>' + Aturan.rentang(a.mulai, a.selesai, true) + '</dd></div></div><div><span class="lk sudut">' + ik('agenda') + '</span><div><dt>Jenis</dt><dd>' + lencanaAgenda(a.jenis) + '</dd></div></div>' + (a.keterangan ? '<div><span class="lk sudut">' + ik('info') + '</span><div><dt>Keterangan</dt><dd class="pra">' + esc(a.keterangan) + '</dd></div></div>' : '') + '</dl>'; }
AKSI.lihatAgenda = function (el) { var a = Data.ini().agenda.filter(function (x) { return x.id === el.dataset.id; })[0]; if (a) Lembar.buka({ judul: a.nama, sub: 'Kalender akademik', isi: rincianAgenda(a) }); };

/* ================= KALENDER SETAHUN (F-03) ================= */
function petaHari() {
  var d = Data.ini(), m = {}, s = Ingat.kal, isi = function (x, j) { if (Aturan.sebulanPenuh(x.mulai, x.selesai)) return; for (var t = x.mulai; t <= x.selesai; t = Aturan.tambahHari(t, 1)) { (m[t] = m[t] || { k: 0, a: 0 })[j]++; } };
  if (s !== 'akademik') d.kegiatan.forEach(function (k) { if (k.status !== 'Dibatalkan') isi(k, 'k'); }); if (s !== 'rkt') d.agenda.forEach(function (a) { isi(a, 'a'); });
  return m;
}
HAL.kalender = {
  nav: 'kalender', judul: 'Kalender',
  isi: function () {
    if (!S.idTahun) return tanpaTahun();
    var t = Data.tahunIni(), d = Data.ini(), m = petaHari(), kini = Aturan.bulanDari(S.hariIni), s = Ingat.kal, i = S.tahun.indexOf(t);
    var ruas = [['semua', 'Semua'], ['rkt', 'Kegiatan RKT'], ['akademik', 'Akademik']].map(function (x) { return '<button type="button" data-a="saringKal" data-v="' + x[0] + '" aria-pressed="' + (s === x[0]) + '">' + x[1] + '</button>'; }).join('');
    var geser = function (n, l, i2) { var x = S.tahun[i2]; return '<button type="button" class="bulat" data-a="gantiTahun" data-id="' + (x ? x.id : '') + '" aria-label="' + l + '"' + (x ? '' : ' disabled style="opacity:.3"') + '>' + ik(n) + '</button>'; };
    var kepala = '<section class="kartu tumpuk"><div class="kepala" style="margin:0"><div><p class="kecil">Tampilan setahun</p><h2 style="font-size:22px;line-height:30px;font-weight:700">Kalender ' + esc(t.nama) + '</h2></div>' + (S.tahun.length > 1 ? '<div style="display:flex;background:var(--ubin);border-radius:99px">' + geser('kiri', 'Tahun sebelumnya', i + 1) + geser('kanan', 'Tahun berikutnya', i - 1) + '</div>' : '') + '</div><div class="ruas pendek" role="group" aria-label="Saring kalender">' + ruas + '</div><p class="petunjuk"><span><i class="k"></i>Kegiatan RKT</span><span><i class="a"></i>Kalender akademik</span></p></section>';
    var bulan = Aturan.daftarBulan(t.mulai).map(function (ym) {
      var p = Aturan.pecah(ym + '-01'), n = Aturan.akhirBulan(p.y, p.m), awal = (Aturan.hariKe(ym + '-01') + 6) % 7, h = '';
      ['S', 'S', 'R', 'K', 'J', 'S', 'M'].forEach(function (x, j) { h += '<span' + (j === 6 ? ' class="mg"' : '') + ' aria-hidden="true">' + x + '</span>'; });
      for (var g = 1; g <= n; g++) {
        var tg = Aturan.buat(p.y, p.m, g), x = m[tg], k = (tg === S.hariIni ? 'hari-ini ' : '') + ((awal + g - 1) % 7 === 6 ? 'mg' : '');
        h += '<button type="button" data-a="hari" data-t="' + tg + '"' + (k.trim() ? ' class="' + k.trim() + '"' : '') + (g === 1 && awal ? ' style="grid-column-start:' + (awal + 1) + '"' : '') + ' aria-label="' + Aturan.tglPanjang(tg) + (x ? ', ' + [x.k ? x.k + ' kegiatan' : '', x.a ? x.a + ' agenda' : ''].filter(Boolean).join(', ') : '') + '">' + g + (x ? '<span class="tanda">' + (x.k ? '<i class="k"></i>' : '') + (x.a ? '<i class="a"></i>' : '') + '</span>' : '') + '</button>';
      }
      var isiB = s === 'akademik' ? dalamBulan(d.agenda, ym) : dalamBulan(d.kegiatan, ym), penuh = isiB.filter(function (y) { return Aturan.sebulanPenuh(y.mulai, y.selesai) && y.status !== 'Dibatalkan'; }).length;
      return '<section class="kbulan' + (ym === kini ? ' kini' : '') + '"><button type="button" data-a="keBulan" data-b="' + ym + '" aria-label="Buka ' + Aturan.namaBulan(ym) + ', ' + isiB.length + (s === 'akademik' ? ' agenda' : ' kegiatan') + '">' + Aturan.BULAN[p.m - 1] + '<span class="jml' + (ym === kini ? ' pilih' : '') + '">' + isiB.length + '</span></button><div class="kgrid">' + h + '</div>' + (penuh ? '<p class="sebulan">' + penuh + ' ' + (s === 'akademik' ? 'agenda' : 'kegiatan') + ' sepanjang bulan</p>' : '') + '</section>';
    }).join('');
    return '<div class="tumpuk">' + kepala + '<div class="bulan12">' + bulan + '</div></div>';
  }
};
AKSI.saringKal = function (el) { Ingat.kal = el.dataset.v; App.gambar({ tetap: true }); };
function isiHari(tg) {
  var d = Data.ini(), ada = function (x) { return x.mulai <= tg && x.selesai >= tg; }, k = Ingat.kal === 'akademik' ? [] : d.kegiatan.filter(ada).sort(urutTgl), a = Ingat.kal === 'rkt' ? [] : d.agenda.filter(ada).sort(urutTgl), t = Data.tahunIni();
  var nav = function (n, i, l) { var x = Aturan.tambahHari(tg, n), ok = x >= t.mulai && x <= t.selesai; return '<button type="button" class="bulat" style="background:var(--ubin)" data-a="hari" data-t="' + x + '" aria-label="' + l + '"' + (ok ? '' : ' disabled') + '>' + ik(i) + '</button>'; };
  return '<div class="kepala">' + nav(-1, 'kiri', 'Hari sebelumnya') + '<b class="judul">' + Aturan.tglHari(tg) + '</b>' + nav(1, 'kanan', 'Hari berikutnya') + '</div>' + (k.length || a.length ? '<ul class="daftar">' + k.map(function (x) { return barisKegiatan(x); }).join('') + a.map(function (x) { return barisAgenda(x); }).join('') + '</ul>' : kosong('kalender', '', 'Tidak ada kegiatan atau agenda di hari ini.')) + '<button type="button" class="tb lembut penuh" style="margin-top:14px" data-a="keBulan" data-b="' + Aturan.bulanDari(tg) + '">Buka ' + Aturan.namaBulan(Aturan.bulanDari(tg)) + '</button>';
}
AKSI.hari = function (el) { var tg = el.dataset.t; if (Lembar.el && $('#isiHari', Lembar.el)) $('#isiHari', Lembar.el).innerHTML = isiHari(tg); else Lembar.buka({ judul: 'Isi hari', isi: '<div id="isiHari">' + isiHari(tg) + '</div>' }); };

/* ================= DETAIL KEGIATAN (F-04, F-05, F-06) ================= */
HAL.kegiatan = {
  nav: 'bulan', judul: 'Detail Kegiatan', anak: '#/bulan',
  alat: function (r) { var k = Data.kegiatan(r.id); return k && menuKegiatan(k).length ? '<button type="button" class="bulat" data-a="menuKegiatan" data-id="' + k.id + '" aria-label="Pilihan lain">' + ik('titik') + '</button>' : ''; },
  isi: function (r) {
    var k = Data.kegiatan(r.id); if (!k) return '<div class="kartu">' + kosong('cari', 'Kegiatan tidak ditemukan', 'Mungkin sudah dihapus atau berada di tahun lain.', '<a class="tb" href="#/bulan">Ke Bulan Ini</a>') + '</div>';
    var l = k.laporan, br = function (i, a, b) { return b ? '<div><span class="lk sudut">' + ik(i) + '</span><div><dt>' + a + '</dt><dd class="pra">' + b + '</dd></div></div>' : ''; };
    var pesan = '';
    if (k.status === 'Ditunda') pesan = kotak('abu', 'tunda', '<b>Ditunda, menunggu tanggal baru.</b><br>Alasan: ' + esc(k.alasan));
    else if (k.status === 'Dibatalkan') pesan = kotak('abu', 'batal', '<b>Kegiatan dibatalkan.</b><br>Alasan: ' + esc(k.alasan));
    else if (k.mulaiAwal) pesan = kotak('biru', 'tunda', '<b>Dijadwal ulang dari ' + Aturan.rentang(k.mulaiAwal, k.selesaiAwal, true) + '</b>' + (k.alasan ? '<br>Alasan: ' + esc(k.alasan) : ''));
    var info = '<section class="kartu"><div class="kepala" style="margin-bottom:6px">' + lencana(k.status) + '<span class="kecil kanan">Semester ' + Aturan.semester(Aturan.bulanDari(k.mulai)) + '</span></div><h2 style="font-size:20px;line-height:28px;font-weight:700;margin-bottom:16px">' + esc(k.nama) + '</h2><dl class="rincian">' + br('program', 'Program', esc(k.program)) + br('kalender', 'Tanggal', k.mulai === k.selesai ? Aturan.tglHari(k.mulai) : Aturan.rentang(k.mulai, k.selesai, true)) + br('orangCek', 'Penanggung jawab', k.pj ? esc(namaOrang(k.pj)) : '<span class="kecil">Belum ditentukan</span>') + br('orang2', 'Sasaran', esc(k.sasaran)) + '</dl>' + (pesan ? '<div style="margin-top:14px">' + pesan + '</div>' : '') + '</section>';
    var lap;
    if (l) {
      var bg = function (a, b) { return b ? '<div class="bagian"><h3>' + a + '</h3><p class="pra">' + esc(b) + '</p></div>' : ''; };
      lap = '<section class="kartu"><div class="kepala"><h2 class="judul">Laporan pelaksanaan</h2>' + (l.status === 'Draf' ? '<span class="st st-ditunda">Draf</span>' : '') + '</div>' + (l.status === 'Dikembalikan' ? kotak('kuning', 'urung', '<b>Dikembalikan untuk diperbaiki</b><br><span class="pra">' + esc(l.catatan) + '</span>') + '<div style="height:12px"></div>' : '') +
        '<p class="pra">' + (l.deskripsi ? esc(l.deskripsi) : '<span class="kecil">Deskripsi belum diisi.</span>') + '</p>' + (l.hasil ? '<div class="bagian"><h3>Hasil</h3><p>' + esc(l.hasil) + '</p></div>' : '') + bg('Kendala', l.kendala) + bg('Tindak lanjut', l.tindak) +
        (l.link && Aturan.linkSah(l.link) ? '<a class="bukti" href="' + esc(l.link) + '" target="_blank" rel="noopener noreferrer"><span>Buka bukti kegiatan<small>' + esc(l.link.length > 60 ? l.link.slice(0, 57) + '…' : l.link) + '</small></span>' + ik('luar') + '</a>' : '') +
        '<p class="kecil" style="margin-top:12px">' + (l.pada ? 'Dilaporkan ' + waktuTeks(l.pada) + ' oleh ' + titikAkhir(esc(namaOrang(l.oleh))) : '') + (l.diubah && l.diubah !== l.pada ? ' Terakhir diubah ' + waktuTeks(l.diubah) + ' oleh ' + titikAkhir(esc(namaOrang(l.diubahOleh))) : '') + '</p></section>';
    } else if (guru() && !punyaSaya(k)) lap = k.status === 'Terlaksana' || k.status === 'Perlu Perbaikan' ? '<section class="kartu"><h2 class="judul" style="margin-bottom:8px">Laporan pelaksanaan</h2>' + kotak('biru', 'gembok', 'Isi laporan hanya bisa dibaca penanggung jawab, admin, dan kepala sekolah.') + '</section>' : '';
    else lap = '<section class="kartu"><h2 class="judul">Laporan pelaksanaan</h2>' + kosong('isi', '', k.keputusan ? 'Tidak ada laporan.' : S.hariIni < k.mulai ? 'Laporan bisa dikirim mulai ' + Aturan.tglPanjang(k.mulai) + '. Draf sudah bisa disiapkan.' : 'Belum ada laporan.') + '</section>';
    var tb = '';
    if (bolehLapor(k)) tb += '<a class="tb penuh ' + (l && l.status === 'Terkirim' ? 'garis' : S.hariIni < k.mulai ? 'lembut' : '') + '" href="#/kegiatan/' + k.id + '/laporan">' + ik('isi', 'k') + (!l ? (S.hariIni < k.mulai ? 'Siapkan Draf Laporan' : 'Isi Laporan') : l.status === 'Terkirim' ? 'Ubah Laporan' : l.status === 'Dikembalikan' ? 'Perbaiki Laporan' : 'Lanjutkan Draf') + '</a>';
    if (S.saya.role === 'Kepala Sekolah' && k.status === 'Terlaksana') tb += '<button type="button" class="tb lembut penuh" data-a="kembalikan" data-id="' + k.id + '">' + ik('urung', 'k') + 'Kembalikan Laporan</button>';
    return '<div class="grid dua-k"><div class="tumpuk">' + info + '</div><div class="tumpuk">' + lap + (tb ? '<div class="tumpuk rapat">' + tb + '</div>' : '') + '</div></div>';
  }
};
function menuKegiatan(k) {
  var m = []; if (guru() || arsip()) return m;
  if (k.keputusan) m.push(['pulihkan', 'urung', k.keputusan === 'Ditunda' ? 'Batalkan penundaan' : 'Batalkan pembatalan']);
  if (k.status !== 'Terlaksana' && k.keputusan !== 'Dibatalkan') m.push(['tunda', 'tunda', k.keputusan === 'Ditunda' ? 'Isi tanggal baru atau batalkan' : 'Tunda atau batalkan']);
  if (!k.keputusan && k.mulaiAwal && k.status !== 'Terlaksana') m.push(['pulihkan', 'urung', 'Kembalikan ke jadwal asli']);
  if (admin()) { m.push(['ubahKegiatan', 'ubah', 'Ubah kegiatan']); if (!k.laporan) m.push(['hapusKegiatan', 'hapus', 'Hapus kegiatan']); }
  return m;
}
AKSI.menuKegiatan = function (el) { var k = Data.kegiatan(el.dataset.id); Lembar.buka({ judul: k.nama, isi: menuKegiatan(k).map(function (x) { return '<button type="button" class="menu-baris' + (x[1] === 'hapus' ? ' merahkan' : '') + '" data-a="' + x[0] + '" data-id="' + k.id + '">' + ik(x[1]) + '<span>' + x[2] + '</span></button>'; }).join('') }); };
AKSI.kembalikan = function (el) { var k = Data.kegiatan(el.dataset.id); Lembar.buka({ judul: 'Kembalikan laporan', sub: k.nama, fokus: '#catatan', isi: '<form class="form" data-f="kembalikan" data-id="' + k.id + '" novalidate>' + isian({ id: 'catatan', label: 'Catatan untuk penanggung jawab', wajib: true, tipe: 'area', baris: 4, maks: Aturan.BATAS.catatan, hitung: true, ph: 'Tuliskan bagian yang perlu diperbaiki…' }) + '<div class="lembar-kaki" style="margin:0"><button class="tb garis" type="button" data-a="tutupLembar">Batal</button><button class="tb" type="submit">Kembalikan</button></div></form>' }); };
FORM.kembalikan = function (f, btn) {
  var c = f.catatan.value.trim(); if (c.length < Aturan.BATAS.catatanMin) return tampilSalah(f, { catatan: 'Catatan minimal ' + Aturan.BATAS.catatanMin + ' karakter.' });
  kirimForm(f, btn, API.panggil('laporan.kembalikan', { idKegiatan: f.dataset.id, catatan: c }), 'Mengirim…').then(function () { Lembar.tutup(); App.gambarDiam(true); roti('Laporan dikembalikan'); }, function () { });
};
AKSI.tunda = function (el) {
  var k = Data.kegiatan(el.dataset.id), t = Data.tahunIni(), at = ' min="' + t.mulai + '" max="' + t.selesai + '"';
  Lembar.buka({ judul: 'Tunda atau Batalkan', sub: k.nama, isi: '<div class="ruas" role="group" aria-label="Pilih tindakan" style="margin-bottom:18px"><button type="button" data-a="ruasTunda" data-v="tunda" aria-pressed="true">' + ik('tunda', 'k') + 'Tunda</button><button type="button" data-a="ruasTunda" data-v="batal" aria-pressed="false">' + ik('batal', 'k') + 'Batalkan</button></div>' +
    '<form class="form" data-f="tunda" data-id="' + k.id + '" data-v="tunda" novalidate><div data-hanya="tunda" class="tumpuk rapat"><span class="tebal">Tanggal baru (opsional)</span><div class="dua">' + isian({ id: 'mulai', label: 'Tanggal mulai', tipe: 'date', attr: at, halus: true }) + isian({ id: 'selesai', label: 'Tanggal selesai', tipe: 'date', attr: at, halus: true }) + '</div><span class="bantu">' + ik('info') + '<span>Kosongkan jika tanggal penggantinya belum pasti. Statusnya menjadi Ditunda.</span></span></div>' +
    '<div data-hanya="batal" hidden>' + kotak('merah', 'segitiga', 'Kegiatan akan ditandai <b>Dibatalkan</b> dan tidak dihitung dalam capaian.') + '</div>' + isian({ id: 'alasan', label: 'Alasan', wajib: true, tipe: 'area', baris: 3, maks: Aturan.BATAS.alasan, ph: 'Tuliskan alasannya…' }) + '<button class="tb penuh" type="submit">Simpan Penundaan</button></form>' });
};
AKSI.ruasTunda = function (el) { var f = $('form', Lembar.el), v = el.dataset.v; f.dataset.v = v; $$('.ruas button', Lembar.el).forEach(function (b) { b.setAttribute('aria-pressed', b === el); }); $$('[data-hanya]', f).forEach(function (x) { x.hidden = x.dataset.hanya !== v; }); var b = $('button[type=submit]', f); b.textContent = v === 'tunda' ? 'Simpan Penundaan' : 'Batalkan Kegiatan'; b.classList.toggle('merah', v !== 'tunda'); };
UBAH.mulai = function (el) { var s = el.form && el.form.selesai; if (s && el.value && (!s.value || s.value < el.value)) { s.value = el.value; s.dispatchEvent(new Event('change', { bubbles: true })); } };
FORM.tunda = function (f, btn) {
  var batal = f.dataset.v === 'batal', a = f.alasan.value.trim(), e = {}, k = Data.kegiatan(f.dataset.id), p = { id: k.id, alasan: a };
  if (!batal && (f.mulai.value || f.selesai.value)) { p.mulai = f.mulai.value || f.selesai.value; p.selesai = f.selesai.value || f.mulai.value; Aturan.cekTanggal(e, p.mulai, p.selesai, Data.tahunIni()); }
  if (a.length < Aturan.BATAS.alasanMin) e.alasan = 'Alasan minimal ' + Aturan.BATAS.alasanMin + ' karakter.'; if (!Aturan.kosong(e)) return tampilSalah(f, e);
  kirimForm(f, btn, API.panggil(batal ? 'kegiatan.batalkan' : 'kegiatan.tunda', p)).then(function () { Lembar.tutup(); App.gambarDiam(true); roti(batal ? 'Kegiatan dibatalkan' : p.mulai ? 'Jadwal dipindah ke ' + Aturan.rentang(p.mulai, p.selesai) : 'Kegiatan ditunda'); }, function () { });
};
AKSI.pulihkan = function (el) {
  var k = Data.kegiatan(el.dataset.id), asli = !k.keputusan;
  konfirmasi({ judul: asli ? 'Kembalikan ke jadwal asli?' : 'Batalkan keputusan ini?', isi: asli ? 'Jadwal kembali ke ' + Aturan.rentang(k.mulaiAwal, k.selesaiAwal, true) + '.' : 'Status kegiatan kembali mengikuti tanggal dan laporannya.', ya: asli ? 'Kembalikan' : 'Ya, batalkan', batal: 'Tidak' }).then(function (y) { if (y) API.panggil('kegiatan.pulihkan', { id: k.id }).then(function () { App.gambarDiam(true); roti('Tersimpan'); }, galatRoti); });
};
AKSI.ubahKegiatan = function (el) { Lembar.tutup(); App.ke('#/kelola/kegiatan/' + el.dataset.id); };
AKSI.hapusKegiatan = function (el) {
  var k = Data.kegiatan(el.dataset.id); if (k.laporan) return roti('Kegiatan ini sudah punya laporan. Batalkan saja lewat menu detailnya.', true);
  konfirmasi({ judul: 'Hapus kegiatan?', isi: '"' + k.nama + '" akan dihapus dari RKT dan tidak bisa dikembalikan.', ya: 'Hapus', bahaya: true }).then(function (y) {
    if (y) API.panggil('kegiatan.hapus', { id: k.id }).then(function () { roti('Kegiatan dihapus'); if (App.rute.nama === 'kegiatan') App.mundur('#/bulan'); else App.gambarDiam(true); }, galatRoti);
  });
};

/* ================= ISI LAPORAN ================= */
HAL.isiLaporan = {
  nav: 'bulan', tetap: true, sempit: true, tanpaNav: true,
  judul: function (r) { var k = Data.kegiatan(r.id); return k ? 'Laporan: ' + k.nama : 'Laporan'; },
  anak: function (r) { return '#/kegiatan/' + r.id; },
  isi: function (r) {
    var k = Data.kegiatan(r.id); if (!k || !bolehLapor(k)) return '<div class="kartu">' + kosong('gembok', 'Laporan tidak bisa diisi', !k ? 'Kegiatan tidak ditemukan.' : k.keputusan ? 'Kegiatan ini sedang ' + k.keputusan.toLowerCase() + '.' : 'Laporan ini hanya bisa diisi penanggung jawabnya.', '<a class="tb" href="#/bulan">Ke Bulan Ini</a>') + '</div>';
    var l = k.laporan || {}, v = Ingat.ketik[k.id] || { deskripsi: l.deskripsi, hasil: l.hasil || 'Lancar', kendala: l.kendala, tindak: l.tindak, link: l.link }, b = Aturan.BATAS, terkirim = l.status === 'Terkirim', belum = S.hariIni < k.mulai;
    return (l.status === 'Dikembalikan' ? kotak('kuning', 'urung', '<b>Catatan kepala sekolah</b><br><span class="pra">' + esc(l.catatan) + '</span>') + '<div style="height:12px"></div>' : '') +
      (belum ? kotak('biru', 'info', 'Laporan baru bisa dikirim mulai <b>' + Aturan.tglPanjang(k.mulai) + '</b>. Sekarang Anda bisa menyimpan draf.') + '<div style="height:12px"></div>' : '') +
      '<form data-f="laporan" data-id="' + k.id + '" data-basis="' + esc(l.diubah || '') + '" class="laporan-form" novalidate><div class="kartu form">' +
      isian({ id: 'deskripsi', no: 1, label: 'Deskripsi pelaksanaan', wajib: true, tipe: 'area', baris: 6, maks: b.deskripsi, hitung: true, nilai: v.deskripsi, ph: 'Ceritakan bagaimana kegiatan berjalan, siapa yang hadir, dan hal penting lainnya…' }) +
      '<div class="isian" data-isian="hasil"><span class="lbl" id="lbl-hasil"><span class="no">2</span>Hasil <span class="wajib" aria-hidden="true">*</span></span><div class="pilihan hasil-3" role="radiogroup" aria-labelledby="lbl-hasil">' + Aturan.HASIL.map(function (h) { return '<label><input type="radio" name="hasil" value="' + h + '"' + (v.hasil === h ? ' checked' : '') + '><span>' + h + '</span>' + ik('cekBulat') + '</label>'; }).join('') + '</div><span class="pesan" role="alert"></span></div>' +
      isian({ id: 'kendala', no: 3, label: 'Kendala', tipe: 'area', maks: b.kendala, nilai: v.kendala, ph: 'Kendala yang ditemui…' }) + isian({ id: 'tindak', no: 4, label: 'Tindak lanjut', tipe: 'area', maks: b.tindak, nilai: v.tindak, ph: 'Rencana perbaikan ke depan (opsional)…' }) +
      isian({ id: 'link', no: 5, label: 'Link bukti', wajib: true, tipe: 'url', maks: b.link, nilai: v.link, ph: 'https://drive.google.com/…', ikon: 'link', ujung: '<svg class="ik ujung" id="gembokLink" viewBox="0 0 24 24" aria-hidden="true">' + IKON.gembok + '</svg>', bantu: 'Pakai satu link folder untuk satu kegiatan, dan pastikan bisa dibuka oleh kepala sekolah.', attr: 'inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false"' }) +
      '<p class="kecil" id="syaratLink"></p></div><div class="kaki">' + (terkirim ? '<button class="tb" type="submit" value="kirim">Simpan Perubahan</button>' : '<button class="tb lembut" type="submit" value="draf">Simpan Draf</button><button class="tb" type="submit" value="kirim"' + (belum ? ' disabled' : '') + '>Kirim Laporan</button>') + '</div></form>';
  },
  pasang: function (el) {
    var f = $('form', el); if (!f) return;
    var atur = function () {
      var n = f.deskripsi.value.trim().length, buka = n >= Aturan.BATAS.deskripsiMin; f.link.disabled = !buka; $('#gembokLink', f).style.display = buka ? 'none' : '';      // link baru aktif setelah deskripsi ≥ 20 karakter
      $('#syaratLink', f).textContent = buka ? '' : 'Kolom link aktif setelah deskripsi berisi minimal ' + Aturan.BATAS.deskripsiMin + ' karakter.'; $('#syaratLink', f).hidden = buka;
      $('[data-isian="kendala"] [data-wajib]', f).hidden = !f.hasil.value || f.hasil.value === 'Lancar';
    };
    atur(); f.addEventListener('input', function () { atur(); var v = nilaiForm(f); Ingat.ketik[f.dataset.id] = v; });
  }
};
FORM.laporan = function (f, btn) {
  var id = f.dataset.id, kirim = btn.value === 'kirim', v = { deskripsi: f.deskripsi.value.trim(), hasil: f.hasil.value, kendala: f.kendala.value.trim(), tindak: f.tindak.value.trim(), link: f.link.value.trim() }, e = Aturan.cekLaporan(v, kirim), ubah = Data.kegiatan(id).laporan, terkirim = ubah && ubah.status === 'Terkirim';
  if (!Aturan.kosong(e)) return tampilSalah(f, e); tampilSalah(f, {});
  kirimForm(f, btn, API.panggil('laporan.simpan', Object.assign({ idKegiatan: id, kirim: kirim, basis: f.dataset.basis }, v)), kirim && !terkirim ? 'Mengirim…' : 'Menyimpan…').then(function () {
    delete Ingat.ketik[id]; roti(!kirim ? 'Draf tersimpan' : terkirim ? 'Perubahan tersimpan' : 'Laporan terkirim'); App.mundur('#/kegiatan/' + id);
  }, function (er) { if (er.kode === 'CONFLICT') f.dataset.basis = ''; });
};

/* ================= LAPORAN & REKAP (F-11) ================= */
function saringanLap() { return Ingat.lap || (Ingat.lap = { q: '', semester: '', bulan: '', program: '', pj: '', status: '', hal: 1, buka: false }); }
/* Kegiatan lintas bulan dihitung satu kali, di bulan TanggalMulai */
function hasilSaring(L) {
  var q = L.q.trim().toLowerCase();
  return Data.ini().kegiatan.filter(function (k) {
    var b = Aturan.bulanDari(k.mulai);
    return (!L.semester || Aturan.semester(b) === L.semester) && (!L.bulan || b === L.bulan) && (!L.program || k.program === L.program) && (!L.pj || (L.pj === '-' ? !k.pj : k.pj === L.pj)) && (!L.status || k.status === L.status) &&
      (!q || (k.nama + ' ' + k.program + ' ' + namaOrang(k.pj) + ' ' + k.sasaran + ' ' + (k.laporan ? k.laporan.deskripsi : '')).toLowerCase().indexOf(q) >= 0);
  }).sort(urutTgl);
}
function jumlahSaring(L) { return ['semester', 'bulan', 'program', 'pj', 'status'].filter(function (x) { return L[x]; }).length; }
HAL.laporan = {
  nav: 'laporan', judul: 'Laporan', peran: ['Kepala Sekolah', 'Admin'],
  isi: function () {
    if (!S.idTahun) return tanpaTahun();
    var L = saringanLap(), t = Data.tahunIni(), d = Data.ini(), bln = Aturan.daftarBulan(t.mulai), sem = unik(bln.map(Aturan.semester)), prg = unik(d.kegiatan.map(function (k) { return k.program; })).sort(), pj = unik(d.kegiatan.map(function (k) { return k.pj; })).map(function (x) { return [x, namaOrang(x)]; }).sort(function (a, b) { return a[1].localeCompare(b[1], 'id'); });
    var s = function (id, label, o) { return '<select class="input" data-u="saringLap" name="' + id + '" aria-label="' + label + '">' + opsi([['', id === 'pj' ? label : 'Semua ' + label.toLowerCase()]].concat(o), L[id]) + '</select>'; };
    var n = jumlahSaring(L), laptop = matchMedia('(min-width:1024px)').matches;
    var alat = '<section class="kartu alat"><div class="alat-atas"><div class="dgn-ikon">' + ik('cari') + '<input class="input" type="search" id="cariLap" value="' + esc(L.q) + '" placeholder="Cari kegiatan…" aria-label="Cari kegiatan" autocomplete="off"></div>' + (laptop ? '' : '<button type="button" class="pil dalam" data-a="bukaSaring" aria-pressed="' + (L.buka || n > 0) + '" aria-expanded="' + L.buka + '">' + ik('saring', 'k') + 'Saring' + (n ? ' (' + n + ')' : '') + '</button>') + '<button type="button" class="tb kecilan" data-a="unduhPdf">' + ik('pdf', 'k') + 'Unduh PDF</button><button type="button" class="tb garis kecilan" data-a="unduhExcel">' + ik('excel', 'k') + 'Unduh Excel</button></div>' +
      '<div class="saringan"' + (laptop || L.buka ? '' : ' hidden') + '><select class="input" data-u="tahunLap" aria-label="Tahun">' + opsi(S.tahun.map(function (x) { return [x.id, 'Tahun ' + x.nama]; }), S.idTahun) + '</select>' + s('semester', 'Semester', sem) + s('bulan', 'Bulan', bln.map(function (b) { return [b, Aturan.namaBulan(b)]; })) + s('program', 'Program', prg) + s('pj', 'Penanggung jawab', pj.concat([['-', 'Belum ditentukan']])) + s('status', 'Status', Aturan.STATUS) + (n || L.q ? '<button type="button" class="tb lembut kecilan" data-a="hapusSaring">Hapus saringan</button>' : '') + '</div></section>';
    return '<div class="tumpuk">' + alat + '<div id="hasilLap">' + this.hasil() + '</div></div>';
  },
  hasil: function () {
    var L = saringanLap(), t = Data.tahunIni(), a = hasilSaring(L), h = Aturan.hitung(a), bln = Aturan.daftarBulan(t.mulai);
    var rin = function (w, l, n) { return '<div><span><i style="background:' + w + '"></i>' + l + '</span><b class="angka">' + n + '</b></div>'; };
    var cap = '<section class="kartu"><div class="kepala"><h2 class="judul">Capaian</h2><span class="st st-akan-datang">' + esc(L.bulan ? Aturan.namaBulan(L.bulan) : L.semester || t.nama) + '</span></div>' + cincin(h.terlaksana, h.penyebut, 'var(--utama)', true, Aturan.persenTeks(h) + '<small>' + h.total + ' kegiatan</small>') + '<div class="rinci-c">' + rin('var(--utama)', 'Terlaksana', h.terlaksana) + rin('var(--bahaya)', 'Belum Dilaporkan', h.belum) + rin('#6B8E9A', 'Lainnya', h.lainnya) + (h.batal ? rin('#CBD5E1', 'Dibatalkan (tidak dihitung)', h.batal) : '') + '</div></section>';
    var per = bln.map(function (b) { var x = Aturan.hitung(a.filter(function (k) { return Aturan.bulanDari(k.mulai) === b; })); x.b = b; return x; }), maks = Math.max.apply(null, per.map(function (x) { return x.penyebut; }).concat(1));
    var ruas = function (n, k) { return n ? '<i class="' + k + '" style="flex:0 0 calc(' + (n / maks * 100).toFixed(1) + '% - 2px)">' + n + '</i>' : ''; };
    var graf = '<section class="kartu"><div class="kepala" style="flex-wrap:wrap"><div><h2 class="judul">Capaian per bulan</h2><p class="kecil">Ketuk batang untuk membuka bulannya</p></div><div class="legenda"><span><i class="g-t"></i>Terlaksana</span><span><i class="g-b"></i>Belum Dilaporkan</span><span><i class="g-l"></i>Lainnya</span></div></div><div class="grafik">' + per.map(function (x) {
      var n = Aturan.namaBulan(x.b); return '<button type="button" data-a="keBulan" data-b="' + x.b + '" aria-label="' + n + ': ' + x.terlaksana + ' terlaksana, ' + x.belum + ' belum dilaporkan, ' + x.lainnya + ' lainnya"><b>' + x.penyebut + '</b><span class="tumpukan">' + ruas(x.lainnya, 'g-l') + ruas(x.belum, 'g-b') + ruas(x.terlaksana, 'g-t') + '</span><small>' + Aturan.BULAN3[Aturan.pecah(x.b + '-01').m - 1].replace(/^(.)(.*)$/, '$1<span>$2</span>') + '</small></button>'; }).join('') + '</div></section>';
    var per1 = 10, hal = Math.max(1, Math.ceil(a.length / per1)); L.hal = Math.min(L.hal, hal); var mulai = (L.hal - 1) * per1, lihat = a.slice(mulai, mulai + per1), laptop = matchMedia('(min-width:1024px)').matches, isi;
    if (!a.length) isi = kosong('cari', Data.ini().kegiatan.length ? 'Tidak ada yang cocok' : '', Data.ini().kegiatan.length ? 'Ubah saringan atau kata pencariannya.' : 'Belum ada kegiatan di tahun ini.');
    else if (laptop) isi = '<table class="tabel"><thead><tr><th>Tanggal</th><th>Kegiatan</th><th>Program</th><th>Penanggung jawab</th><th>Status</th><th>Hasil</th><th>Bukti</th></tr></thead><tbody>' + lihat.map(function (k) { var l = k.laporan || {}; return '<tr data-a="bukaKegiatan" data-id="' + k.id + '"><td style="white-space:nowrap">' + Aturan.rentang(k.mulai, k.selesai) + '</td><td><a class="tebal" href="#/kegiatan/' + k.id + '">' + esc(k.nama) + '</a></td><td>' + esc(k.program) + '</td><td>' + (esc(namaOrang(k.pj)) || '–') + '</td><td>' + lencana(k.status) + '</td><td>' + (l.status && l.status !== 'Draf' ? esc(l.hasil) : '–') + '</td><td>' + (l.link && Aturan.linkSah(l.link) ? '<a class="bulat" href="' + esc(l.link) + '" target="_blank" rel="noopener noreferrer" aria-label="Buka bukti ' + esc(k.nama) + '" style="color:var(--utama)">' + ik('luar', 'k') + '</a>' : '–') + '</td></tr>'; }).join('') + '</tbody></table>';
    else isi = '<ul class="daftar">' + lihat.map(function (k) { return '<li><a class="baris" href="#/kegiatan/' + k.id + '"><span class="tengah"><span class="nama">' + esc(k.nama) + '</span><span class="kecil">' + Aturan.rentang(k.mulai, k.selesai) + ' · ' + esc(k.program) + (k.pj ? '<br>' + esc(namaOrang(k.pj)) : '') + '</span>' + lencana(k.status) + '</span>' + ik('kanan', 'k') + '</a></li>'; }).join('') + '</ul>';
    var no = []; for (var i = 1; i <= hal; i++) if (i === 1 || i === hal || Math.abs(i - L.hal) <= (laptop ? 1 : 0)) no.push(i); else if (no[no.length - 1] !== 0) no.push(0);
    var nav = hal > 1 ? '<div class="halaman"><span class="kecil">Halaman ' + L.hal + ' dari ' + hal + '</span><div><button type="button" data-a="halLap" data-n="' + (L.hal - 1) + '" aria-label="Sebelumnya"' + (L.hal === 1 ? ' disabled' : '') + '>' + ik('kiri', 'k') + '</button>' + no.map(function (x) { return x ? '<button type="button" data-a="halLap" data-n="' + x + '"' + (x === L.hal ? ' aria-current="page"' : '') + '>' + x + '</button>' : '<span>…</span>'; }).join('') + '<button type="button" data-a="halLap" data-n="' + (L.hal + 1) + '" aria-label="Berikutnya"' + (L.hal === hal ? ' disabled' : '') + '>' + ik('kanan', 'k') + '</button></div></div>' : '';
    return '<div class="grid lap">' + cap + graf + '<section class="kartu lebar"><div class="kepala"><h2 class="judul">Daftar kegiatan</h2><span class="kecil">' + (a.length ? (mulai + 1) + '–' + (mulai + lihat.length) + ' dari ' + a.length : '0 kegiatan') + '</span></div>' + isi + nav + '</section></div>';
  },
  pasang: function (el) { var c = $('#cariLap', el); if (c) c.addEventListener('input', debounce(function () { var L = saringanLap(); L.q = c.value; L.hal = 1; HAL.laporan.ulang(); }, 120)); Ekspor.siapkan().catch(function () { }); },
  ulang: function () { var h = $('#hasilLap'); if (h) h.innerHTML = this.hasil(); }
};
UBAH.saringLap = function (el) { var L = saringanLap(); L[el.name] = el.value; if (el.name === 'semester') L.bulan = ''; if (el.name === 'bulan') L.semester = ''; L.hal = 1; App.gambar({ tetap: true }); };
UBAH.tahunLap = function (el) { gantiTahun(el.value); };
AKSI.bukaSaring = function () { var L = saringanLap(); L.buka = !L.buka; App.gambar({ tetap: true }); };
AKSI.hapusSaring = function () { Ingat.lap = null; App.gambar({ tetap: true }); };
AKSI.halLap = function (el) { saringanLap().hal = +el.dataset.n; HAL.laporan.ulang(); };
AKSI.bukaKegiatan = function (el, e) { if (!e.target.closest('a')) App.ke('#/kegiatan/' + el.dataset.id); };

/* ---------- unduhan; pustaka PDF baru dimuat saat dibutuhkan ---------- */
var Ekspor = {
  _j: null,
  siapkan: function () { if (this._j) return this._j; var self = this; return (this._j = ['js/vendor/jspdf.umd.min.js', 'js/vendor/jspdf.plugin.autotable.min.js', 'js/vendor/font-pdf.js', 'js/ekspor.js?v=1.0.0'].reduce(function (p, s) { return p.then(function () { return new Promise(function (ok, no) { var x = document.createElement('script'); x.src = s; x.onload = ok; x.onerror = no; document.head.appendChild(x); }); }); }, Promise.resolve())).catch(function () { self._j = null; throw new GalatApi('JARINGAN', 'Berkas untuk membuat PDF belum bisa dimuat. Periksa internet.'); }); },
  unduh: function (blob, nama) { var a = document.createElement('a'), u = URL.createObjectURL(blob); a.href = u; a.download = nama; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 60000); }
};
AKSI.unduhPdf = function () {
  if (!S.idTahun) return; Ekspor.siapkan().catch(function () { });
  var t = Data.tahunIni(), L = Ingat.lap || {}, p = App.rute.nama === 'laporan' ? L.bulan || '' : S.bulan;
  Lembar.buka({ judul: 'Unduh rekap PDF', sub: 'Ukuran A4, siap cetak dan ditandatangani', isi: '<form class="form" data-f="pdf">' + isian({ id: 'periode', label: 'Periode', tipe: 'pilih', nilai: p, opsi: [['', 'Setahun (' + t.nama + ')']].concat(Aturan.daftarBulan(t.mulai).map(function (b) { return [b, Aturan.namaBulan(b)]; })) }) + '<span class="bantu">' + ik('info') + '<span>Kegiatan yang melewati dua bulan dihitung satu kali, di bulan mulainya.</span></span><button class="tb penuh" type="submit">' + ik('pdf', 'k') + 'Unduh PDF</button></form>' });
};
FORM.pdf = function (f, btn) { var b = f.periode.value; sibuk(btn, Ekspor.siapkan().then(function () { return jeda(30); }).then(function () { return Ekspor.pdf(b); }), 'Menyusun…').then(function () { Lembar.tutup(); roti('PDF siap'); }, galatRoti); };
AKSI.unduhExcel = function (el) { sibuk(el, Ekspor.siapkan().then(function () { return Ekspor.excel(hasilSaring(saringanLap()), saringanLap()); }), 'Menyusun…').then(function () { roti('Excel siap'); }, galatRoti); };

/* ================= PROFIL (F-14) ================= */
HAL.profil = {
  nav: 'profil', judul: 'Profil', sempit: true,
  isi: function () {
    var u = S.saya; return '<div class="tumpuk"><section class="kartu" style="text-align:center;padding-block:24px"><span class="avatar xl">' + esc(inisial(u.nama)) + '</span><h2 style="font-size:20px;line-height:28px">' + esc(u.nama) + '</h2><p class="kecil" style="margin:2px 0 10px">' + esc(S.sekolah.NamaSekolah) + '<br>@' + esc(u.username) + '</p><span class="st st-akan-datang">' + esc(u.role) + '</span></section>' +
      '<section class="kartu"><button type="button" class="menu-baris" data-a="gantiPassword">' + ik('gembok') + '<span>Ganti Password</span>' + ik('kanan', 'k') + '</button><button type="button" class="menu-baris" data-a="segarkan">' + ik('segar') + '<span>Segarkan data</span></button><button type="button" class="menu-baris merahkan" data-a="keluar">' + ik('keluar') + '<span>Keluar</span></button></section><p class="kecil" style="text-align:center">Versi 1.0.0</p></div>';
  }
};
AKSI.segarkan = function (el) { sibuk(el, Data.segarkan({ paksa: true }), 'Mengambil data terbaru…').then(function () { roti('Data sudah terbaru'); }, galatRoti); };
AKSI.keluar = function () { konfirmasi({ judul: 'Keluar dari aplikasi?', isi: 'Data di perangkat ini akan dikosongkan. Laporan yang belum disimpan akan hilang.', ya: 'Keluar' }).then(function (y) { if (y) Sesi.keluar(); }); };
function mata(id) { return '<button type="button" class="bulat ujung" data-a="mata" data-id="' + id + '" aria-label="Tampilkan password" aria-pressed="false">' + ik('mata') + '</button>'; }
AKSI.mata = function (el) { var i = document.getElementById(el.dataset.id), b = i.type === 'password'; i.type = b ? 'text' : 'password'; el.innerHTML = ik(b ? 'mataTutup' : 'mata'); el.setAttribute('aria-pressed', b); };
AKSI.gantiPassword = function () { Lembar.buka({ judul: 'Ganti Password', fokus: '#lama', isi: '<form class="form" data-f="password" novalidate><input type="text" name="username" autocomplete="username" value="' + esc(S.saya.username) + '" hidden>' + isian({ id: 'lama', label: 'Password lama', tipe: 'password', ujung: mata('lama'), attr: 'autocomplete="current-password"' }) + isian({ id: 'baru', label: 'Password baru', tipe: 'password', ujung: mata('baru'), attr: 'autocomplete="new-password"', bantu: 'Minimal 8 karakter, memuat huruf dan angka.' }) + isian({ id: 'ulangi', label: 'Ulangi password baru', tipe: 'password', ujung: mata('ulangi'), attr: 'autocomplete="new-password"' }) + '<button class="tb penuh" type="submit">Simpan</button></form>' }); };
FORM.password = function (f, btn) {
  var e = {}, c = Aturan.cekPassword(f.baru.value, S.saya.username); if (!f.lama.value) e.lama = 'Isi password lama.'; if (c) e.baru = c; else if (f.baru.value !== f.ulangi.value) e.ulangi = 'Tidak sama dengan password baru.'; if (!Aturan.kosong(e)) return tampilSalah(f, e);
  kirimForm(f, btn, API.panggil('auth.gantiPassword', { lama: f.lama.value, baru: f.baru.value })).then(function (r) { API.token = r.token; Simpanan.tulis('pkt_token', r.token); Lembar.tutup(); roti('Password diganti. Perangkat lain otomatis keluar.'); }, function () { });
};
