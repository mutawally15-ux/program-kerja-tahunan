/* app.js — rute, kerangka halaman, dan awal aplikasi */
'use strict';
/* Satu tempat untuk membaca dan mengubah alamat halaman (#/…) */
var Alamat = { baca: function () { return location.hash; }, ke: function (h) { location.hash = h; }, ganti: function (h) { location.replace(h); }, mundur: function () { history.back(); } };
var App = {
  rute: { nama: 'bulan' }, riwayat: [], gulir: {},
  NAV: [['bulan', 'kalender', 'Bulan Ini'], ['kalender', 'kalenderHari', 'Kalender'], ['laporan', 'grafik', 'Laporan', ['Kepala Sekolah', 'Admin']], ['kelola', 'atur', 'Kelola', ['Admin']], ['profil', 'orang', 'Profil']],
  KELOLA: { kegiatan: 'kKegiatan', tempel: 'kTempel', agenda: 'kAgenda', tahun: 'kTahun', pengguna: 'kPengguna', pengaturan: 'kPengaturan' },

  baca: function () {
    var a = Alamat.baca().replace(/^#\/?/, '').split('/').map(function (x) { try { return decodeURIComponent(x); } catch (e) { return ''; } });
    if (a[0] === 'kegiatan' && a[1]) return { nama: a[2] === 'laporan' ? 'isiLaporan' : 'kegiatan', id: a[1] };
    if (a[0] === 'kelola' && a[1] === 'kegiatan' && a[2]) return { nama: 'kForm', id: a[2] === 'baru' ? '' : a[2] };
    if (a[0] === 'kelola' && this.KELOLA[a[1]]) return { nama: this.KELOLA[a[1]] };
    return { nama: ['bulan', 'kalender', 'laporan', 'kelola', 'profil'].indexOf(a[0]) >= 0 ? a[0] : 'bulan' };
  },
  ke: function (h, ganti) { if (Alamat.baca() === h) return this.gambar(); if (ganti) { this._ganti = true; Alamat.ganti(h); } else Alamat.ke(h); },
  /* Kembali ke halaman sebelumnya; bila dibuka langsung dari link, ke halaman induknya */
  mundur: function (h) { var r = this.riwayat; if (r.length > 1 && r[r.length - 2] === h) Alamat.mundur(); else this.ke(h, true); },
  nilai: function (v) { return typeof v === 'function' ? v(this.rute) : v; },

  /* Kerangka (menu) digambar sekali; pindah halaman hanya mengganti isinya */
  kerangka: function () {
    var u = S.saya, nav = this.NAV.filter(function (n) { return !n[3] || n[3].indexOf(u.role) >= 0; }), a = function (n) { return '<a href="#/' + n[0] + '" data-nav="' + n[0] + '">' + ik(n[1]) + '<span>' + n[2] + '</span></a>'; };
    document.getElementById('app').innerHTML = '<div class="rangka"><aside class="sisi"><div class="merek"><span class="lk">' + ik('topi') + '</span><span>Program Kerja Tahunan<small>' + esc(S.sekolah.NamaSekolah) + '</small></span></div><nav aria-label="Menu utama">' + nav.map(a).join('') + '</nav><button type="button" class="lonceng" data-a="tindakLanjut">' + ik('lonceng') + '<span>Perlu ditindaklanjuti</span><span class="titik angka" data-tl hidden></span></button><button type="button" data-a="keluar">' + ik('keluar') + '<span>Keluar</span></button></aside>' +
      '<div class="utama" id="utama"><p class="putus" id="putus"' + (API.putus ? '' : ' hidden') + '>' + ik('putus', 'k') + 'Tidak ada koneksi. Menampilkan data yang tersimpan di perangkat ini.</p><header id="puncak"></header><main id="isi"></main></div></div><nav class="bawah" id="bawah" aria-label="Menu utama">' + nav.map(a).join('') + '</nav>';
  },
  gambar: function (o) {
    o = o || {}; if (!S.saya) return;
    if (!document.getElementById('isi')) this.kerangka();
    var r = this.rute, h = HAL[r.nama], self = this, isi = document.getElementById('isi'), no = this._no = (this._no || 0) + 1;
    if (h.peran && h.peran.indexOf(S.saya.role) < 0) return this.ke('#/bulan', true);
    var butuh = S.idTahun && !S.data[S.idTahun] ? Data.muatTahun(S.idTahun) : null, p2 = !butuh && h.perlu && h.perlu(); butuh = butuh || p2;
    var anak = this.nilai(h.anak), judul = this.nilai(h.judul);
    var kepala = anak ? '<div><button type="button" class="bulat" data-a="mundur" data-ke="' + anak + '" aria-label="Kembali">' + ik('kembali') + '</button><h1>' + esc(judul) + '</h1>' + (!butuh && h.alat ? h.alat(r) : '') + '</div>' : '<div><span class="merek">' + ik('topi', 'b') + '<span>Program Kerja Tahunan</span></span><button type="button" class="bulat" data-a="tindakLanjut" aria-label="Perlu ditindaklanjuti">' + ik('lonceng') + '<span class="titik" data-tl2 hidden></span></button></div>';
    var pk = document.getElementById('puncak'); pk.className = 'puncak ' + (anak ? 'anak' : 'induk'); if (pk._h !== kepala) { pk.innerHTML = kepala; pk._h = kepala; }
    document.title = judul + ' · Program Kerja Tahunan';
    $$('[data-nav]').forEach(function (x) { if (x.dataset.nav === h.nav) x.setAttribute('aria-current', 'page'); else x.removeAttribute('aria-current'); });
    document.getElementById('bawah').hidden = !!h.tanpaNav; document.getElementById('utama').classList.toggle('tanpa-nav', !!h.tanpaNav);
    isi.className = 'isi' + (h.sempit ? ' sempit' : '');
    if (butuh) {
      var tunda = setTimeout(function () { if (no === self._no) isi.innerHTML = tulang(); }, 90);                      // kerangka abu-abu hanya bila memang menunggu
      return butuh.then(function () { clearTimeout(tunda); if (no === self._no) self.gambar(o); }, function (e) { clearTimeout(tunda); if (no === self._no && S.saya) isi.innerHTML = layarGagal(e.message); });
    }
    isi.innerHTML = h.isi(r); if (!o.diam && !o.tetap) { void isi.offsetWidth; isi.classList.add('masuk'); }
    if (h.pasang) h.pasang(isi);
    var n = S.idTahun && Data.ini() ? tindakLanjut().length : 0, a1 = $('[data-tl]'), a2 = $('[data-tl2]'); a1.hidden = !n; a1.textContent = n; if (a2) a2.hidden = !n;
  },
  /* Data berubah: gambar ulang tanpa menggeser layar. Formulir yang sedang diisi tidak diganggu. */
  gambarDiam: function (paksa) { if (!S.saya || !HAL[this.rute.nama]) return; if ((HAL[this.rute.nama].tetap || (Lembar.el && !paksa)) && !paksa) { this._tunda = true; return; } var y = scrollY, f = document.activeElement, id = f && f.id, m = f && f.selectionStart; this.gambar({ diam: true }); scrollTo(0, y); if (id && f.tagName === 'INPUT' && !Lembar.el) { var b = document.getElementById(id); if (b && b !== document.activeElement) { b.focus({ preventScroll: true }); try { b.setSelectionRange(m, m); } catch (e) { } } } },

  pindah: function () {
    var h = Alamat.baca() || '#/bulan', r = this.riwayat, lama = r[r.length - 1], mundur = r.length > 1 && r[r.length - 2] === h;
    if (lama) this.gulir[lama] = this._y || 0;
    if (mundur) r.pop(); else if (lama !== h) { if (this._ganti) r.pop(); r.push(h); } this._ganti = false;
    Lembar.tutup(); this.rute = this.baca(); if (!S.saya) return;
    this.gambar(); scrollTo(0, mundur ? this.gulir[h] || 0 : 0); Data.segarkanBilaLama();
  },

  /* ---------- masuk ---------- */
  gerbang: function (pesan) {
    var isi = API.siap() ? '<form class="kartu form" data-f="masuk" novalidate>' + isian({ id: 'username', label: 'Username', ph: 'Masukkan username', attr: 'autocomplete="username" autocapitalize="off" spellcheck="false"' }) + isian({ id: 'password', label: 'Password', tipe: 'password', ph: 'Masukkan password', ujung: mata('password'), attr: 'autocomplete="current-password"' }) + '<p class="galat" id="galatMasuk" role="alert"' + (pesan ? '' : ' hidden') + '>' + ik('awas') + '<span>' + esc(pesan) + '</span></p><button class="tb penuh" type="submit">Masuk</button></form>'
      : '<div class="kartu">' + kosong('link', 'Alamat server belum diisi', 'Buka berkas js/config.js, ganti GAS_URL dengan URL aplikasi web dari Apps Script yang berakhiran /exec, lalu unggah ulang.') + '</div>';
    document.title = 'Masuk · Program Kerja Tahunan';
    document.getElementById('app').innerHTML = '<main class="gerbang"><span class="logo">' + ik('topi') + '</span><h1>Program Kerja Tahunan</h1><p>' + esc(Simpanan.baca('pkt_sekolah') || 'RKT digital sekolah') + '</p>' + isi + '</main>';
  },
  mulaiDariGerbang: function (pesan) { Lembar.tutup(); this.riwayat = []; this.gulir = {}; this.gerbang(pesan); API.hangatkan(); },
  selesaiMasuk: function () { Simpanan.tulis('pkt_sekolah', S.sekolah.NamaSekolah || ''); this.riwayat = [Alamat.baca() || '#/bulan']; this.rute = this.baca(); this.kerangka(); this.gambar(); this.siapkan(); },
  siapkan: function () { var f = function () { if (!S.saya) return; if (admin()) Data.muatPengguna().catch(function () { }); }; if (window.requestIdleCallback) requestIdleCallback(f, { timeout: 2500 }); else setTimeout(f, 900); },

  mulai: function () {
    var self = this;
    addEventListener('hashchange', function () { self.pindah(); });
    addEventListener('scroll', function () { self._y = scrollY; }, { passive: true });
    var geserJendela = matchMedia('(min-width:1024px)'); geserJendela.addEventListener('change', function () { if (S.saya && !HAL[self.rute.nama].tetap) self.gambar({ tetap: true }); });
    document.addEventListener('visibilitychange', function () { if (!document.hidden) Data.segarkanBilaLama(); });
    addEventListener('online', function () { API.aturPutus(false); Data.segarkan(); });
    addEventListener('storage', function (e) { if (e.key === 'pkt_token' && !e.newValue && S.saya) Sesi.keluar(); });        // keluar di tab lain = keluar di sini

    document.addEventListener('click', function (e) {
      var el = e.target.closest('[data-a]'); if (el && !el.disabled && AKSI[el.dataset.a]) { AKSI[el.dataset.a](el, e); return; }
      var n = e.target.closest('a[href^="#/"]'); if (n && Lembar.el && Lembar.el.contains(n) && n.getAttribute('href') === Alamat.baca()) Lembar.tutup();
    });
    document.addEventListener('submit', function (e) { var f = e.target; if (!f.dataset.f) return; e.preventDefault(); var b = e.submitter || $('button[type=submit]', f); if (FORM[f.dataset.f] && !(b && b.disabled)) FORM[f.dataset.f](f, b); });
    document.addEventListener('change', function (e) { var u = UBAH[e.target.dataset.u || e.target.name]; if (u) u(e.target); });
    document.addEventListener('input', function (e) { var t = e.target, c = t.id && $('[data-hitung="' + t.id + '"]'), w = t.closest('.isian.salah'); if (c) c.textContent = rb(t.value.length) + ' / ' + rb(t.maxLength); if (w) { w.classList.remove('salah'); var p = $('.pesan', w); if (p) p.textContent = ''; } });

    if (Data.pulihkan()) { this.selesaiMasuk(); Data.segarkan(); }                                                         // buka ulang: langsung tampil
    else if (API.token && API.siap()) {
      document.getElementById('app').innerHTML = '<div class="isi" style="max-width:1280px">' + tulang() + '</div>';
      Data.muatAwal().then(function () { self.selesaiMasuk(); }, function (e) { if (API.token) document.getElementById('app').innerHTML = '<div class="isi sempit">' + layarGagal(e.message) + '</div>'; });
    } else { this.gerbang(''); API.hangatkan(); }
    if ('serviceWorker' in navigator && /^https:|localhost|127\.0\.0\.1/.test(location.origin) && !API.demo) navigator.serviceWorker.register('sw.js').catch(function () { });
  }
};
AKSI.tutupLembar = function () { Lembar.tutup(); };
AKSI.mundur = function (el) { App.mundur(el.dataset.ke); };
AKSI.cobaLagi = function () { if (S.saya) App.gambar(); else location.reload(); };
FORM.masuk = function (f, btn) {
  var g = $('#galatMasuk'), tampil = function (p) { g.hidden = false; $('span', g).textContent = p; };
  if (!f.username.value.trim() || !f.password.value) return tampil('Isi username dan password.'); g.hidden = true;
  sibuk(btn, Sesi.masuk(f.username.value, f.password.value), 'Memeriksa…').then(function () { App.selesaiMasuk(); }, function (e) { tampil(e.message); });
};
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { App.mulai(); }); else App.mulai();
