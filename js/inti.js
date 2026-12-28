/* inti.js — sambungan ke server, sesi, dan data.
   Prinsip kecepatan: satu tahun penuh diambil sekali, lalu semua menu, bulan, dan detail digambar dari data di HP (0 panggilan).
   Pembaruan berjalan di latar dan hanya mengunduh ulang bila isi di server memang berubah. */
'use strict';

/* Keadaan aplikasi */
var S = { saya: null, tahun: [], sekolah: {}, hariIni: '', idTahun: '', bulan: '', data: {}, pengguna: null, sidikBoot: '', sidikPengguna: '' };

/* Penyimpanan di HP. Dikosongkan saat Keluar. */
var Simpanan = {
  _m: {},
  baca: function (k) { try { var v = localStorage.getItem(k); return v === null ? (this._m[k] || null) : v; } catch (e) { return this._m[k] || null; } },
  tulis: function (k, v) { this._m[k] = v; try { localStorage.setItem(k, v); } catch (e) { } },
  hapus: function (k) { delete this._m[k]; try { localStorage.removeItem(k); } catch (e) { } }
};

function GalatApi(kode, pesan, isian) { this.kode = kode || 'SERVER'; this.message = pesan || 'Terjadi kesalahan. Coba lagi.'; this.isian = isian || null; }
GalatApi.prototype = Object.create(Error.prototype);
function jeda(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
function acakId() { var a = new Uint8Array(12); crypto.getRandomValues(a); return Array.prototype.map.call(a, function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); }

/* ================= API ================= */
var API = {
  url: String((window.APP_CONFIG || {}).GAS_URL || ''), token: '', sesi: 0, putus: false, hitung: 0,
  BACA: { 'batch': 1, 'auth.login': 1, 'auth.boot': 1, 'data.tahun': 1, 'pengguna.daftar': 1 },
  SEKALI: { 'auth.gantiPassword': 1, 'pengguna.simpan': 1, 'pengguna.reset': 1 },        // hasilnya memuat password: tidak dikirim ulang otomatis
  siap: function () { return !!this.demo || /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(this.url) || /^http:\/\/(localhost|127\.0\.0\.1):\d+\//.test(this.url); },

  /* text/plain = permintaan sederhana, tanpa preflight CORS yang ditolak Apps Script */
  angkut: function (isi, batas) {
    var c = new AbortController(), t = setTimeout(function () { c.abort(); }, batas);
    return fetch(this.url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: isi, redirect: 'follow', credentials: 'omit', signal: c.signal })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); })
      .then(function (s) { clearTimeout(t); return JSON.parse(s); }, function (e) { clearTimeout(t); throw e; });
  },
  _coba: function (req, ke) {
    var self = this, baca = this.BACA[req.action], boleh = !this.SEKALI[req.action];
    self.hitung++;
    return this.angkut(JSON.stringify(req), baca ? 45000 : 60000).then(function (res) {
      self.aturPutus(false);
      if (!res.ok && res.error && res.error.code === 'SERVER_BUSY' && ke < 4) return jeda(500 * (ke + 1)).then(function () { return self._coba(req, ke + 1); });
      return res;
    }, function (e) {
      if (boleh && ke < 2) return jeda(700 * (ke + 1)).then(function () { return self._coba(req, ke + 1); });    // tulis memakai _idem, jadi aman diulang
      if (e instanceof SyntaxError) throw new GalatApi('SERVER', 'Server membalas tidak sesuai. Coba lagi sebentar. Bila terus terjadi, Admin perlu memeriksa deployment Apps Script (akses: Siapa saja).');
      self.aturPutus(true);
      throw new GalatApi('JARINGAN', boleh ? 'Tidak dapat terhubung ke server. Periksa internet, lalu coba lagi.' : 'Koneksi terputus. Muat ulang halaman untuk memastikan hasilnya sebelum mencoba lagi.');
    });
  },
  panggil: function (action, payload, o) {
    o = o || {}; payload = Object.assign({}, payload);
    var self = this, tulis = !this.BACA[action], sesi = this.sesi;
    if (tulis) { payload._idem = acakId(); Data.epoch++; }
    if (!o.diam) Bilah.mulai();
    return this._coba({ action: action, token: this.token, payload: payload }, 0).then(function (res) {
      if (!o.diam) Bilah.selesai();
      if (self.sesi !== sesi) throw new GalatApi('BATAL', 'Sesi sudah berganti.');
      self.serapToken(res);
      if (!res.ok) {
        var e = res.error || {};
        if (e.code === 'AUTH_REQUIRED' && action !== 'auth.login') Sesi.berakhir();
        throw new GalatApi(e.code, e.message, e.fields);
      }
      if (tulis) { Data.epoch++; if (!(res.data && res.data.delta && Data.terapkan(res.data.delta, res.data.sidik))) Data.basi(); }
      return o.lengkap ? res : res.data;
    }, function (e) { if (!o.diam) Bilah.selesai(); throw e; });
  },
  serapToken: function (res) {
    var t = res.tokenBaru; (Array.isArray(res.data) ? res.data : []).concat(res.sesudah || []).forEach(function (r) { if (r && r.tokenBaru) t = r.tokenBaru; });
    if (t) { this.token = t; Simpanan.tulis('pkt_token', t); }
  },
  aturPutus: function (b) { if (this.putus === b) return; this.putus = b; var el = document.getElementById('putus'); if (el) el.hidden = !b; },
  hangatkan: function () { if (!this.siap() || this.demo) return; try { fetch(this.url + '?w=1', { mode: 'no-cors', credentials: 'omit' }).catch(function () { }); } catch (e) { } }
};

/* Bilah tipis di atas layar, hanya untuk proses yang memang ditunggu pengguna */
var Bilah = { n: 0, el: null, mulai: function () { this.el = this.el || document.getElementById('bilah'); if (++this.n === 1) { this.el.classList.remove('jalan'); void this.el.offsetWidth; this.el.classList.add('jalan'); } }, selesai: function () { if (--this.n <= 0) { this.n = 0; this.el.classList.remove('jalan'); } } };

/* ================= SESI ================= */
var Sesi = {
  masuk: function (username, password) {
    return API.panggil('auth.login', { username: username, password: password, _sesudah: [['auth.boot', {}], ['data.tahun', {}]] }, { lengkap: true }).then(function (res) {
      Sesi.bersih(); API.token = res.data.token; Simpanan.tulis('pkt_token', API.token);
      var b = res.sesudah && res.sesudah[0], d = res.sesudah && res.sesudah[1];
      if (!b || !b.ok || !d || !d.ok) return Data.muatAwal();
      Data.pasangBoot(b.data); Data.pasangTahun(d.data); Data.simpan();
    });
  },
  bersih: function () {
    API.token = ''; API.sesi++; Data.epoch++; Data.jalan = null; Data._t = {}; Data._antre = {};
    S.saya = null; S.tahun = []; S.sekolah = {}; S.idTahun = ''; S.bulan = ''; S.data = {}; S.pengguna = null; S.sidikBoot = ''; S.sidikPengguna = '';
    Simpanan.hapus('pkt_token'); Simpanan.hapus('pkt_data'); if (window.bersihkanLayar) window.bersihkanLayar();
  },
  keluar: function () { this.bersih(); App.mulaiDariGerbang(''); },
  berakhir: function () { if (!S.saya && !API.token) return; this.bersih(); App.mulaiDariGerbang('Silakan masuk lagi.'); }
};

/* ================= DATA ================= */
var Data = {
  epoch: 0, jalan: null, SEGAR: 30000, _t: {}, _antre: {},
  ini: function () { return S.data[S.idTahun] || null; },
  tahunIni: function () { return this.tahun(S.idTahun); },
  tahun: function (id) { return S.tahun.filter(function (t) { return t.id === id; })[0] || null; },
  kegiatan: function (id) { var d = this.ini(); return d && d.kegiatan.filter(function (k) { return k.id === id; })[0] || null; },

  pasangBoot: function (b) {
    if (!b || b.sama) return false;
    S.saya = b.saya; S.tahun = b.tahun; S.sekolah = b.sekolah; S.hariIni = b.hariIni; S.sidikBoot = b.sidik || '';
    if (!this.tahun(S.idTahun)) { var a = S.tahun.filter(function (t) { return t.status === 'Aktif'; })[0]; a = a || S.tahun[0]; S.idTahun = a ? a.id : ''; S.bulan = ''; }
    if (!S.bulan) S.bulan = this.bulanAwal(this.tahunIni());
    return true;
  },
  /* Bulan berjalan; bila hari ini di luar periode, bulan terdekat */
  bulanAwal: function (t) { if (!t) return ''; var h = S.hariIni; return Aturan.bulanDari(h < t.mulai ? t.mulai : h > t.selesai ? t.selesai : h); },
  pasangTahun: function (d) {
    if (!d || d.sama) return false;
    S.hariIni = d.hariIni; S.data[d.idTahun] = d; this._t[d.idTahun] = Date.now(); return true;
  },
  /* Pertama kali tanpa simpanan */
  muatAwal: function () {
    return API.panggil('batch', { calls: [{ action: 'auth.boot' }, { action: 'data.tahun' }] }).then(function (h) {
      Data.periksaBatch(h); Data.pasangBoot(h[0].data); Data.pasangTahun(h[1].data); Data.simpan();
    });
  },
  periksaBatch: function (h) { h.forEach(function (r) { if (!r.ok) { if (r.error.code === 'AUTH_REQUIRED') Sesi.berakhir(); throw new GalatApi(r.error.code, r.error.message); } }); },
  muatTahun: function (id, diam) {
    if (S.data[id]) return Promise.resolve(S.data[id]);
    if (this._antre[id]) return this._antre[id];
    var ep = this.epoch, self = this;
    return (this._antre[id] = API.panggil('data.tahun', { idTahun: id }, { diam: diam }).then(function (d) { delete self._antre[id]; if (ep !== self.epoch && diam) return null; self.pasangTahun(d); self.simpan(); return d; }, function (e) { delete self._antre[id]; throw e; }));
  },
  pasangPengguna: function (d) { if (!d || d.sama) return false; S.pengguna = d.daftar; S.sidikPengguna = d.sidik; return true; },
  muatPengguna: function () {
    if (S.pengguna) return Promise.resolve(S.pengguna);
    if (this._antre.pengguna) return this._antre.pengguna;
    var self = this;
    return (this._antre.pengguna = API.panggil('pengguna.daftar', {}, { diam: true }).then(function (d) { delete self._antre.pengguna; self.pasangPengguna(d); return d; }, function (e) { delete self._antre.pengguna; throw e; }));
  },
  /* Siapkan beberapa tahun sekaligus dalam satu panggilan (dipakai saat daftar tahun dibuka) */
  siapkanTahun: function (daftar) {
    var self = this, ep = this.epoch, id = daftar.filter(function (x) { return !S.data[x] && !self._antre[x]; }); if (!id.length) return;
    var j = API.panggil('batch', { calls: id.map(function (x) { return { action: 'data.tahun', payload: { idTahun: x } }; }) }, { diam: true }).then(function (h) { if (ep === self.epoch) h.forEach(function (r) { if (r.ok) self.pasangTahun(r.data); }); });
    id.forEach(function (x) { self._antre[x] = j.then(function () { delete self._antre[x]; return S.data[x] || self.muatTahun(x); }, function (e) { delete self._antre[x]; throw e; }); self._antre[x].catch(function () { }); });
  },
  basi: function () { this._t = {}; },
  /* Dipanggil setiap pindah halaman: bila data sudah >30 detik, periksa ke server di latar */
  segarkanBilaLama: function () { if (S.saya && Date.now() - (this._t[S.idTahun] || 0) > this.SEGAR) this.segarkan(); },
  segarkan: function (o) {
    o = o || {}; if (!S.saya) return Promise.resolve();
    if (this.jalan && !o.paksa) return this.jalan;
    var self = this, ep = this.epoch, id = S.idTahun, d = S.data[id];
    this._t[id] = Date.now();
    var calls = [{ action: 'auth.boot', payload: { sidik: o.paksa ? '' : S.sidikBoot } }, { action: 'data.tahun', payload: { idTahun: id, sidik: d ? d.sidik : '' } }];
    if (o.paksa) calls[0].payload._segar = true;
    if (S.pengguna) calls.push({ action: 'pengguna.daftar', payload: { sidik: S.sidikPengguna } });
    var j = this.jalan = API.panggil('batch', { calls: calls }, { diam: !o.paksa }).then(function (h) {
      if (self.jalan === j) self.jalan = null;
      if (ep !== self.epoch) return;                                            // ada penyimpanan di tengah jalan: buang hasil lama
      if (!h[1].ok && h[1].error.code === 'NOT_FOUND') { S.idTahun = ''; S.sidikBoot = ''; if (h[0].ok && !h[0].data.sama) self.pasangBoot(h[0].data); return self.segarkan(); }
      self.periksaBatch(h);
      var lama = S.idTahun, b = self.pasangBoot(h[0].data), t = self.pasangTahun(h[1].data), p = false;
      if (h[2]) p = self.pasangPengguna(h[2].data);
      if (lama !== S.idTahun && !S.data[S.idTahun]) return self.muatTahun(S.idTahun, true).then(function () { App.gambarDiam(); });
      if (b || t || p) { self.simpan(); App.gambarDiam(); }
    }, function (e) { if (self.jalan === j) self.jalan = null; if (o.paksa) throw e; });
    return j;
  },
  /* Hasil simpan langsung dipasang ke data di HP, tanpa mengunduh ulang */
  terapkan: function (x, sidik) {
    var d = S.data[x.idTahun]; if (!d) return false;
    var ganti = function (daftar, baru, hapus) {
      if (hapus) daftar = daftar.filter(function (y) { return hapus.indexOf(y.id) < 0; });
      if (baru) { var m = {}; baru.forEach(function (y) { m[y.id] = y; }); daftar = daftar.map(function (y) { var z = m[y.id]; if (z) delete m[y.id]; return z || y; }); baru.forEach(function (y) { if (m[y.id]) daftar.push(y); }); }
      return daftar;
    };
    d.kegiatan = ganti(d.kegiatan, x.kegiatan, x.hapusKegiatan); d.agenda = ganti(d.agenda, x.agenda, x.hapusAgenda);
    var t = this.tahun(x.idTahun); if (t) t.jumlah = d.kegiatan.length;
    var utuh = !!sidik && d.sidik === sidik[0];                                 // tidak ada perubahan lain di server: data di HP sudah lengkap
    if (utuh) { d.sidik = sidik[1]; this._t[x.idTahun] = Date.now(); if (S.sidikBoot === sidik[0]) S.sidikBoot = sidik[1]; if (S.sidikPengguna === sidik[0]) S.sidikPengguna = sidik[1]; }
    this.simpan(); return utuh;
  },
  simpan: function () { clearTimeout(this._s); this._s = setTimeout(function () { if (!S.saya) return; var a = S.tahun.filter(function (t) { return t.status === 'Aktif'; })[0]; Simpanan.tulis('pkt_data', JSON.stringify({ saya: S.saya, tahun: S.tahun, sekolah: S.sekolah, hariIni: S.hariIni, sidik: S.sidikBoot, idTahun: S.idTahun, data: (a && S.data[a.id]) || Data.ini() })); }, 400); },
  /* Buka ulang aplikasi: tampil seketika dari simpanan, lalu diperiksa ke server di latar */
  pulihkan: function () {
    API.token = Simpanan.baca('pkt_token') || ''; if (!API.token) return false;
    try {
      var o = JSON.parse(Simpanan.baca('pkt_data')); if (!o || !o.saya) return false;
      var aktif = (o.tahun || []).filter(function (t) { return t.status === 'Aktif'; })[0];
      this.pasangBoot(o); if (o.data) S.data[o.data.idTahun] = o.data;
      if (aktif && S.data[aktif.id]) { S.idTahun = aktif.id; S.bulan = this.bulanAwal(aktif); }
      return !!S.data[S.idTahun];
    } catch (e) { return false; }
  }
};
