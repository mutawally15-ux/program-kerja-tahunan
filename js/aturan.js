/**
 * Aturan.gs — aturan bisnis murni (tanpa layanan Google).
 * Berkas ini SAMA PERSIS dengan frontend/js/aturan.js, supaya hitungan di layar,
 * di PDF/Excel, dan di server selalu sama. Ubah satu, salin ke yang lain.
 */
var Aturan = (function () {
  'use strict';

  var BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  var BULAN3 = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  var HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  var HARI3 = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
  var PERAN = ['Kepala Sekolah', 'Admin', 'Guru'];
  var JENIS_AGENDA = ['Ujian', 'Libur', 'Pembagian Rapor', 'Agenda Sekolah'];
  var HASIL = ['Lancar', 'Lancar dengan catatan', 'Tidak lancar'];
  var STATUS = ['Terlaksana', 'Akan Datang', 'Berlangsung', 'Belum Dilaporkan', 'Perlu Perbaikan', 'Ditunda', 'Dibatalkan'];
  var ZONA = [['Asia/Jakarta', 'WIB (Asia/Jakarta)'], ['Asia/Makassar', 'WITA (Asia/Makassar)'], ['Asia/Jayapura', 'WIT (Asia/Jayapura)']];
  var BATAS = { program: 100, nama: 150, sasaran: 500, alasanMin: 5, alasan: 300, deskripsiMin: 20, deskripsi: 2000, kendala: 1000, tindak: 1000, link: 500, catatanMin: 5, catatan: 300, agenda: 150, keterangan: 300, tempel: 300 };

  /* ---------- tanggal: selalu teks yyyy-MM-dd, dihitung di UTC agar tidak bergeser ---------- */
  function dua(n) { return (n < 10 ? '0' : '') + n; }
  function buat(y, m, d) { return y + '-' + dua(m) + '-' + dua(d); }
  function pecah(s) { var a = String(s).split('-'); return { y: +a[0], m: +a[1], d: +a[2] }; }
  function akhirBulan(y, m) { return new Date(Date.UTC(y, m, 0)).getUTCDate(); }
  function tglValid(s) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(s))) return false;
    var p = pecah(s);
    return p.y >= 2000 && p.y <= 2100 && p.m >= 1 && p.m <= 12 && p.d >= 1 && p.d <= akhirBulan(p.y, p.m);
  }
  function keMs(s) { var p = pecah(s); return Date.UTC(p.y, p.m - 1, p.d); }
  function dariMs(ms) { var d = new Date(ms); return buat(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()); }
  function tambahHari(s, n) { return dariMs(keMs(s) + n * 86400000); }
  function selisihHari(a, b) { return Math.round((keMs(b) - keMs(a)) / 86400000); }
  function hariKe(s) { return new Date(keMs(s)).getUTCDay(); }
  function tambahBulan(s, n) {
    var p = pecah(s), t = p.y * 12 + (p.m - 1) + n, y = Math.floor(t / 12), m = t % 12 + 1;
    return buat(y, m, Math.min(p.d, akhirBulan(y, m)));
  }
  function bulanDari(s) { return String(s).slice(0, 7); }
  function rentangBulan(ym) { var p = pecah(ym + '-01'); return { mulai: ym + '-01', selesai: buat(p.y, p.m, akhirBulan(p.y, p.m)) }; }
  function sebulanPenuh(mulai, selesai) { var r = rentangBulan(bulanDari(mulai)); return mulai === r.mulai && selesai === r.selesai; }

  function tglPanjang(s) { var p = pecah(s); return p.d + ' ' + BULAN[p.m - 1] + ' ' + p.y; }
  function tglHari(s) { return HARI[hariKe(s)] + ', ' + tglPanjang(s); }
  function tglPendek(s) { var p = pecah(s); return p.d + ' ' + BULAN3[p.m - 1] + ' ' + p.y; }
  function namaBulan(ym) { var p = pecah(ym + '-01'); return BULAN[p.m - 1] + ' ' + p.y; }
  function rentang(mulai, selesai, panjang) {
    if (sebulanPenuh(mulai, selesai)) return 'Selama ' + namaBulan(bulanDari(mulai));
    var f = panjang ? tglPanjang : tglPendek;
    if (mulai === selesai) return f(mulai);
    var a = pecah(mulai), b = pecah(selesai), nm = panjang ? BULAN : BULAN3;
    if (a.y === b.y && a.m === b.m) return a.d + '–' + b.d + ' ' + nm[a.m - 1] + ' ' + a.y;
    if (a.y === b.y) return a.d + ' ' + nm[a.m - 1] + ' – ' + b.d + ' ' + nm[b.m - 1] + ' ' + b.y;
    return f(mulai) + ' – ' + f(selesai);
  }
  /* Juli–Desember = ganjil, Januari–Juni = genap (PRD 4.5) */
  function semester(ym) { var p = pecah(ym + '-01'); return p.m >= 7 ? 'Ganjil ' + p.y + '/' + (p.y + 1) : 'Genap ' + (p.y - 1) + '/' + p.y; }
  function daftarBulan(mulai) { var o = []; for (var i = 0; i < 12; i++) o.push(bulanDari(tambahBulan(mulai, i))); return o; }

  /* ---------- status kegiatan (PRD 4.4): yang pertama cocok dipakai ---------- */
  function status(keputusan, statusLaporan, mulai, selesai, hariIni) {
    if (keputusan === 'Dibatalkan') return 'Dibatalkan';
    if (keputusan === 'Ditunda') return 'Ditunda';
    if (statusLaporan === 'Dikembalikan') return 'Perlu Perbaikan';
    if (statusLaporan === 'Terkirim') return 'Terlaksana';
    if (hariIni > selesai) return 'Belum Dilaporkan';
    if (hariIni >= mulai) return 'Berlangsung';
    return 'Akan Datang';
  }

  /* ---------- capaian (PRD 4.5) ---------- */
  function hitung(daftar) {
    var h = { total: daftar.length, terlaksana: 0, belum: 0, akan: 0, batal: 0, lainnya: 0, penyebut: 0, persen: null };
    daftar.forEach(function (k) {
      if (k.status === 'Terlaksana') h.terlaksana++;
      else if (k.status === 'Belum Dilaporkan') h.belum++;
      else if (k.status === 'Dibatalkan') h.batal++;
      else h.lainnya++;
      if (k.status === 'Akan Datang') h.akan++;
    });
    h.penyebut = h.total - h.batal;
    h.persen = h.penyebut ? Math.round(h.terlaksana / h.penyebut * 100) : null;
    return h;
  }
  function persenTeks(h) { return h.persen === null ? '–' : h.persen + '%'; }

  /* ---------- pemeriksaan isian. Hasil: { kolom: 'pesan' } — kosong berarti lolos ---------- */
  function rapi(s, baris) {
    s = String(s === undefined || s === null ? '' : s).replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '');
    if (!baris) s = s.replace(/\s+/g, ' ');
    return s.trim();
  }
  function kosong(o) { return Object.keys(o).length === 0; }
  function panjang(e, k, v, min, maks, nama) {
    if (min && !v) e[k] = nama + ' wajib diisi.';
    else if (min && v.length < min) e[k] = nama + ' minimal ' + min + ' karakter.';
    else if (v.length > maks) e[k] = nama + ' maksimal ' + maks.toLocaleString('id-ID') + ' karakter.';
  }
  function cekTanggal(e, mulai, selesai, tahun) {
    if (!tglValid(mulai)) e.mulai = 'Tanggal mulai wajib diisi dengan benar.';
    if (!tglValid(selesai)) e.selesai = 'Tanggal selesai wajib diisi dengan benar.';
    if (e.mulai || e.selesai) return;
    if (selesai < mulai) e.selesai = 'Tanggal selesai sebelum tanggal mulai.';
    if (tahun) {
      if (mulai < tahun.mulai || mulai > tahun.selesai) e.mulai = 'Di luar periode ' + tahun.nama + ' (' + tglPendek(tahun.mulai) + ' – ' + tglPendek(tahun.selesai) + ').';
      else if (!e.selesai && selesai > tahun.selesai) e.selesai = 'Melewati akhir periode ' + tahun.nama + ' (' + tglPendek(tahun.selesai) + ').';
    }
  }
  function cekKegiatan(k, tahun) {
    var e = {};
    panjang(e, 'program', k.program, 1, BATAS.program, 'Program');
    panjang(e, 'nama', k.nama, 1, BATAS.nama, 'Nama kegiatan');
    panjang(e, 'sasaran', k.sasaran || '', 0, BATAS.sasaran, 'Sasaran');
    cekTanggal(e, k.mulai, k.selesai, tahun);
    return e;
  }
  function cekAgenda(a, tahun) {
    var e = {};
    panjang(e, 'nama', a.nama, 1, BATAS.agenda, 'Nama agenda');
    if (JENIS_AGENDA.indexOf(a.jenis) < 0) e.jenis = 'Pilih jenis agenda.';
    panjang(e, 'keterangan', a.keterangan || '', 0, BATAS.keterangan, 'Keterangan');
    cekTanggal(e, a.mulai, a.selesai, tahun);
    return e;
  }
  function linkSah(s) { return /^https:\/\/[^\s\/$.?#"'<>\\][^\s"'<>\\]*$/i.test(String(s)); }
  /* kirim = true: semua isian wajib harus lengkap; false: draf */
  function cekLaporan(l, kirim) {
    var e = {};
    panjang(e, 'deskripsi', l.deskripsi, kirim ? BATAS.deskripsiMin : 0, BATAS.deskripsi, 'Deskripsi pelaksanaan');
    if ((kirim || l.hasil) && HASIL.indexOf(l.hasil) < 0) e.hasil = 'Pilih hasil kegiatan.';
    panjang(e, 'kendala', l.kendala, 0, BATAS.kendala, 'Kendala');
    if (kirim && !l.kendala && l.hasil && l.hasil !== 'Lancar') e.kendala = 'Kendala wajib diisi jika hasilnya bukan Lancar.';
    panjang(e, 'tindak', l.tindak, 0, BATAS.tindak, 'Tindak lanjut');
    if (l.link) {
      if (l.link.length > BATAS.link) e.link = 'Link bukti maksimal ' + BATAS.link + ' karakter.';
      else if (!linkSah(l.link)) e.link = 'Link harus diawali https:// dan tanpa spasi.';
      else if (l.deskripsi.length < BATAS.deskripsiMin) e.link = 'Isi deskripsi minimal ' + BATAS.deskripsiMin + ' karakter dulu.';
    } else if (kirim) e.link = 'Link bukti wajib diisi.';
    return e;
  }
  function cekPassword(p, username) {
    p = String(p || '');
    if (p.length < 8) return 'Password minimal 8 karakter.';
    if (p.length > 100) return 'Password maksimal 100 karakter.';
    if (!/[A-Za-z]/.test(p) || !/\d/.test(p)) return 'Password harus memuat huruf dan angka.';
    if (p.toLowerCase() === String(username || '').toLowerCase()) return 'Password tidak boleh sama dengan username.';
    return '';
  }
  function cekPengguna(u) {
    var e = {};
    if (!/^[a-z0-9._@+-]{3,100}$/.test(u.username)) e.username = 'Username 3–100 karakter: huruf kecil, angka, titik, garis, atau email.';
    panjang(e, 'nama', u.nama, 1, 100, 'Nama lengkap');
    if (PERAN.indexOf(u.role) < 0) e.role = 'Pilih peran.';
    return e;
  }

  /* ---------- tabrakan dengan Ujian atau Libur (hanya peringatan) ---------- */
  function tabrakan(mulai, selesai, agenda) {
    if (!tglValid(mulai) || !tglValid(selesai) || sebulanPenuh(mulai, selesai)) return [];
    return agenda.filter(function (a) { return (a.jenis === 'Ujian' || a.jenis === 'Libur') && a.mulai <= selesai && a.selesai >= mulai; });
  }

  /* ---------- pengulangan: tiap pengulangan menjadi kegiatan terpisah ---------- */
  function ulangi(mulai, selesai, jenis, sampai, tahun) {
    var o = [{ mulai: mulai, selesai: selesai }];
    if (jenis !== 'mingguan' && jenis !== 'bulanan') return o;
    var lama = selisihHari(mulai, selesai), penuh = sebulanPenuh(mulai, selesai), batas = sampai < tahun.selesai ? sampai : tahun.selesai;
    for (var i = 1; i < 60; i++) {
      var m = jenis === 'mingguan' ? tambahHari(mulai, 7 * i) : tambahBulan(mulai, i);
      if (m > batas) break;
      var s = penuh ? rentangBulan(bulanDari(m)).selesai : tambahHari(m, lama);
      o.push({ mulai: m, selesai: s > tahun.selesai ? tahun.selesai : s });
    }
    return o;
  }

  /* ---------- geser tanggal saat menyalin kegiatan ke tahun lain ---------- */
  function geserTahun(mulai, selesai, tujuan) {
    var penuh = sebulanPenuh(mulai, selesai), p = pecah(mulai), lama = selisihHari(mulai, selesai);
    for (var y = pecah(tujuan.mulai).y; y <= pecah(tujuan.selesai).y; y++) {
      var m = buat(y, p.m, Math.min(p.d, akhirBulan(y, p.m)));
      if (m < tujuan.mulai || m > tujuan.selesai) continue;
      var q = pecah(selesai), ys = y + (q.y - p.y), s = buat(ys, q.m, Math.min(q.d, akhirBulan(ys, q.m)));
      if (penuh) s = rentangBulan(bulanDari(m)).selesai;
      if (s < m) s = tambahHari(m, lama);
      return { mulai: m, selesai: s > tujuan.selesai ? tujuan.selesai : s };
    }
    return null;
  }

  /* ---------- tempel dari Excel / Word ---------- */
  function bacaTanggal(s) {
    s = rapi(s).toLowerCase().replace(/^(senin|selasa|rabu|kamis|jumat|jum'at|sabtu|minggu),?\s+/, '');
    var m;
    if ((m = /^(\d{4})-(\d{1,2})-(\d{1,2})(?:[ t].*)?$/.exec(s))) return sah(+m[1], +m[2], +m[3]);
    if ((m = /^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2}|\d{4})$/.exec(s))) return sah(thn(m[3]), +m[2], +m[1]);
    if ((m = /^(\d{1,2})[\s\-]+([a-z]+)[\s\-]+(\d{2}|\d{4})$/.exec(s))) return sah(thn(m[3]), noBulan(m[2]), +m[1]);
    return '';
    function thn(t) { return t.length === 2 ? 2000 + +t : +t; }
    function sah(y, b, d) { var t = b ? buat(y, b, d) : ''; return tglValid(t) ? t : ''; }
  }
  function noBulan(t) {
    var lain = { january: 1, february: 2, march: 3, may: 5, june: 6, july: 7, august: 8, aug: 8, october: 10, oct: 10, december: 12, dec: 12, agt: 8, agst: 8, ags: 8, peb: 2, pebruari: 2, nop: 11, nopember: 11, sept: 9 };
    if (lain[t]) return lain[t];
    for (var i = 0; i < 12; i++) if (t === BULAN[i].toLowerCase() || t === BULAN3[i].toLowerCase()) return i + 1;
    return 0;
  }
  function bacaBulanSaja(s) { var m = /^([a-z]+)\s+(\d{4})$/.exec(rapi(s).toLowerCase()); if (!m || !noBulan(m[1])) return null; return rentangBulan(m[2] + '-' + dua(noBulan(m[1]))); }
  /* Pecah teks salinan tabel (TSV). Sel yang memuat baris baru dibungkus tanda kutip oleh Excel. */
  function pecahTsv(teks) {
    var baris = [], sel = [], isi = '', kutip = false, i = 0, t = String(teks || '').replace(/\r\n?/g, '\n'), awal = true;
    for (; i < t.length; i++) {
      var c = t[i];
      if (kutip) { if (c === '"') { if (t[i + 1] === '"') { isi += '"'; i++; } else kutip = false; } else isi += c; continue; }
      if (c === '"' && awal) { kutip = true; awal = false; continue; }
      if (c === '\t') { sel.push(isi); isi = ''; awal = true; continue; }
      if (c === '\n') { sel.push(isi); baris.push(sel); sel = []; isi = ''; awal = true; continue; }
      isi += c; awal = false;
    }
    if (isi || sel.length) { sel.push(isi); baris.push(sel); }
    return baris.filter(function (r) { return r.join('').trim() !== ''; });
  }
  /* orang: [{id, username, nama, aktif}], sudah: kegiatan yang sudah ada (untuk peringatan ganda) */
  function bacaTempel(teks, tahun, orang, sudah) {
    var ada = {}, urut = 0;
    (sudah || []).forEach(function (k) { ada[(k.nama + '|' + k.mulai).toLowerCase()] = 1; });
    var hasil = [];
    pecahTsv(teks).forEach(function (r, n) {
      if (n === 0 && /^program/i.test(rapi(r[0])) && /kegiatan/i.test(rapi(r[1]))) return;        // baris judul
      urut++;
      var o = { no: urut, asli: r.map(function (c) { return /[\t\n"]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c; }).join('\t'), salah: [], ingat: [],
        program: rapi(r[0]), nama: rapi(r[1]), mulai: '', selesai: '', pj: '', pjTeks: rapi(r[4]), sasaran: rapi(r[5], true) };
      if (r.length < 3) { o.salah.push('Kolom kurang. Pastikan disalin dari tabel dengan 6 kolom.'); hasil.push(o); return; }
      var bln = bacaBulanSaja(r[2]);
      if (bln && !rapi(r[3])) { o.mulai = bln.mulai; o.selesai = bln.selesai; }
      else {
        o.mulai = bacaTanggal(r[2]);
        o.selesai = rapi(r[3]) ? bacaTanggal(r[3]) : o.mulai;
        if (!o.mulai) o.salah.push(rapi(r[2]) ? 'Tanggal mulai "' + rapi(r[2]).slice(0, 30) + '" tidak dikenali. Pakai bentuk 25/07/2027.' : 'Tanggal mulai kosong.');
        else if (!o.selesai) o.salah.push('Tanggal selesai "' + rapi(r[3]).slice(0, 30) + '" tidak dikenali. Pakai bentuk 25/07/2027.');
      }
      var e = cekKegiatan(o, tahun);
      if (!o.mulai || !o.selesai) { delete e.mulai; delete e.selesai; }
      Object.keys(e).forEach(function (k) { o.salah.push(e[k]); });
      if (o.pjTeks) {
        var cari = o.pjTeks.replace(/^@/, '').toLowerCase();
        var c = orang.filter(function (u) { return u.username.toLowerCase() === cari; });
        if (!c.length) c = orang.filter(function (u) { return u.nama.toLowerCase() === cari; });
        if (c.length !== 1) o.salah.push('Penanggung jawab "' + o.pjTeks.slice(0, 40) + '" tidak ditemukan.');
        else if (!c[0].aktif) o.salah.push('Akun ' + c[0].nama + ' nonaktif.');
        else { o.pj = c[0].id; o.pjTeks = c[0].nama; }
      }
      var kunci = (o.nama + '|' + o.mulai).toLowerCase();
      if (ada[kunci]) o.ingat.push('Kegiatan dengan nama dan tanggal yang sama sudah ada.');
      ada[kunci] = 1;
      hasil.push(o);
    });
    return hasil;
  }

  return {
    BULAN: BULAN, BULAN3: BULAN3, HARI: HARI, HARI3: HARI3, PERAN: PERAN, JENIS_AGENDA: JENIS_AGENDA, HASIL: HASIL, STATUS: STATUS, ZONA: ZONA, BATAS: BATAS,
    buat: buat, pecah: pecah, akhirBulan: akhirBulan, tglValid: tglValid, tambahHari: tambahHari, tambahBulan: tambahBulan, selisihHari: selisihHari, hariKe: hariKe,
    bulanDari: bulanDari, rentangBulan: rentangBulan, sebulanPenuh: sebulanPenuh, tglPanjang: tglPanjang, tglHari: tglHari, tglPendek: tglPendek, namaBulan: namaBulan,
    rentang: rentang, semester: semester, daftarBulan: daftarBulan, status: status, hitung: hitung, persenTeks: persenTeks, rapi: rapi, kosong: kosong,
    cekKegiatan: cekKegiatan, cekTanggal: cekTanggal, cekAgenda: cekAgenda, linkSah: linkSah, cekLaporan: cekLaporan, cekPassword: cekPassword, cekPengguna: cekPengguna,
    tabrakan: tabrakan, ulangi: ulangi, geserTahun: geserTahun, bacaTanggal: bacaTanggal, pecahTsv: pecahTsv, bacaTempel: bacaTempel
  };
})();
if (typeof module !== 'undefined') module.exports = Aturan;
