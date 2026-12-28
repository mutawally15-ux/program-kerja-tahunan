/* ekspor.js — rekap PDF siap cetak dan berkas Excel (.xlsx), dibuat langsung di perangkat.
   Hitungannya memakai Aturan.hitung yang sama dengan layar, jadi angkanya selalu cocok. */
'use strict';
(function () {
  function namaBerkas(s) { return s.replace(/[^\w.-]+/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, ''); }
  function laporanSah(k) { return k.laporan && k.laporan.status !== 'Draf' ? k.laporan : null; }

  /* ================= PDF ================= */
  Ekspor.pdf = function (bulan) {
    var t = Data.tahunIni(), s = S.sekolah, a = Data.ini().kegiatan.filter(function (k) { return !bulan || Aturan.bulanDari(k.mulai) === bulan; }).sort(urutTgl), h = Aturan.hitung(a);
    var ada = {}; Array.prototype.forEach.call(FONT_PDF.huruf, function (c) { ada[c] = 1; });
    var T = function (x) { return Array.from(String(x || '')).map(function (c) { return c === '\n' || ada[c] ? c : /\s/.test(c) ? ' ' : /\p{L}/u.test(c) ? '?' : ''; }).join(''); };   // huruf di luar font (mis. emoji) dilewati
    var d = new jspdf.jsPDF({ unit: 'mm', format: 'a4', compress: true }), W = 210, Hh = 297, m = 16, y = 18;
    d.addFileToVFS('n.ttf', FONT_PDF.normal); d.addFont('n.ttf', 'PJS', 'normal'); d.addFileToVFS('b.ttf', FONT_PDF.bold); d.addFont('b.ttf', 'PJS', 'bold');
    var huruf = function (g, u, w) { d.setFont('PJS', g).setFontSize(u).setTextColor(w || '#14262B'); };
    var cukup = function (n) { if (y + n > Hh - 20) { d.addPage(); y = 18; } };
    d.setProperties({ title: 'Rekap Program Kerja ' + (bulan ? Aturan.namaBulan(bulan) : 'Tahun ' + t.nama), subject: s.NamaSekolah || '', creator: 'Program Kerja Tahunan' });

    /* kepala: identitas sekolah */
    huruf('bold', 14); d.text(T(s.NamaSekolah || 'Nama Sekolah'), W / 2, y, { align: 'center' }); y += 5.5;
    if (s.AlamatSekolah) { huruf('normal', 9, '#4A6067'); d.splitTextToSize(T(s.AlamatSekolah), 150).forEach(function (b) { d.text(b, W / 2, y, { align: 'center' }); y += 4.2; }); }
    d.setDrawColor('#075162').setLineWidth(.7).line(m, y, W - m, y); y += 9;
    huruf('bold', 13, '#075162'); d.text('REKAP PROGRAM KERJA TAHUNAN', W / 2, y, { align: 'center' }); y += 5.5;
    huruf('normal', 10.5); d.text(bulan ? Aturan.namaBulan(bulan) + ' · Semester ' + Aturan.semester(bulan) : 'Tahun ' + T(t.nama) + ' (' + Aturan.namaBulan(Aturan.bulanDari(t.mulai)) + ' – ' + Aturan.namaBulan(Aturan.bulanDari(t.selesai)) + ')', W / 2, y, { align: 'center' }); y += 6;

    /* ringkasan capaian */
    var gaya = { font: 'PJS', fontSize: 9, textColor: '#14262B', lineColor: '#C5D7DF', lineWidth: .15, cellPadding: 1.9, overflow: 'linebreak', valign: 'middle' }, kepala = { fillColor: '#075162', textColor: '#FFFFFF', fontStyle: 'bold' };
    d.autoTable({ startY: y, margin: { left: m, right: m }, theme: 'grid', styles: Object.assign({}, gaya, { halign: 'center' }), headStyles: kepala, head: [['Jumlah kegiatan', 'Terlaksana', 'Belum Dilaporkan', 'Lainnya', 'Dibatalkan', 'Capaian']], body: [[h.total, h.terlaksana, h.belum, h.lainnya, h.batal, Aturan.persenTeks(h)]], bodyStyles: { fontStyle: 'bold', fontSize: 12 } });
    y = d.lastAutoTable.finalY + 4; huruf('normal', 8, '#4A6067'); d.text(['Capaian = Terlaksana dibagi seluruh kegiatan selain yang dibatalkan.', 'Kegiatan yang melewati dua bulan dihitung satu kali, di bulan mulainya.'], m, y); y += 12;

    /* tabel kegiatan */
    huruf('bold', 11, '#075162'); d.text('Daftar kegiatan', m, y); y += 2.5;
    d.autoTable({ startY: y, margin: { left: m, right: m, top: 18, bottom: 20 }, theme: 'grid', styles: gaya, headStyles: kepala, rowPageBreak: 'avoid', head: [['No', 'Tanggal', 'Kegiatan', 'Program', 'Penanggung jawab', 'Status', 'Hasil']],
      body: a.length ? a.map(function (k, i) { var l = laporanSah(k); return [i + 1, Aturan.rentang(k.mulai, k.selesai) + (k.mulaiAwal ? '\n(semula ' + Aturan.tglPendek(k.mulaiAwal) + ')' : ''), T(k.nama), T(k.program), T(namaOrang(k.pj)) || '–', k.status, l ? l.hasil : '–']; }) : [[{ content: 'Belum ada kegiatan.', colSpan: 7, styles: { halign: 'center' } }]],
      columnStyles: { 0: { cellWidth: 9, halign: 'center' }, 1: { cellWidth: 27 }, 2: { cellWidth: 47 }, 3: { cellWidth: 26 }, 4: { cellWidth: 29 }, 5: { cellWidth: 21 }, 6: { cellWidth: 19 } } });
    y = d.lastAutoTable.finalY + 10;

    /* uraian & link bukti */
    var ul = a.filter(laporanSah);
    if (ul.length) {
      cukup(28); huruf('bold', 11, '#075162'); d.text('Uraian pelaksanaan dan bukti', m, y); y += 6;
      ul.forEach(function (k) {
        var l = k.laporan, w = W - 2 * m - 7, x = m + 7;
        cukup(20); huruf('bold', 10); d.text(String(a.indexOf(k) + 1) + '.', m, y); d.splitTextToSize(T(k.nama), w).forEach(function (b) { d.text(b, x, y); y += 4.8; });
        huruf('normal', 8.5, '#4A6067'); d.text(d.splitTextToSize(Aturan.rentang(k.mulai, k.selesai, true) + ' · ' + k.status + ' · Hasil: ' + l.hasil, w), x, y); y += 4.8;
        var par = function (judul, isi) { if (!isi) return; if (judul) { cukup(10); huruf('bold', 9); d.text(judul, x, y); y += 4.4; } huruf('normal', 9.5); d.splitTextToSize(T(isi), w).forEach(function (b) { cukup(5); huruf('normal', 9.5); d.text(b, x, y); y += 4.7; }); y += 1; };
        par('', l.deskripsi); par('Kendala', l.kendala); par('Tindak lanjut', l.tindak);
        if (l.link && Aturan.linkSah(l.link)) { cukup(10); huruf('bold', 9); d.text('Link bukti', x, y); y += 4.4; huruf('normal', 9, '#0B5A9C'); d.splitTextToSize(l.link, w).forEach(function (b) { cukup(5); huruf('normal', 9, '#0B5A9C'); d.textWithLink(b, x, y, { url: l.link }); y += 4.5; }); }
        y += 4;
      });
    }

    /* tanda tangan */
    cukup(48); y += 4; var tx = W - m - 70; huruf('normal', 10); d.text('Tanggal: ' + Aturan.tglPanjang(S.hariIni), tx, y); y += 5; d.text('Kepala Sekolah,', tx, y); y += 26;
    huruf('bold', 10); var nm = T(s.NamaKepalaSekolah); if (nm) d.text(d.splitTextToSize(nm, 70), tx, y); d.setDrawColor('#14262B').setLineWidth(.25).line(tx, y + 1.5, tx + 66, y + 1.5); y += 6; huruf('normal', 9.5); d.text('NIP ' + (T(s.NIPKepalaSekolah) || '................................'), tx, y);

    var n = d.getNumberOfPages(); for (var i = 1; i <= n; i++) { d.setPage(i); huruf('normal', 8, '#4A6067'); d.text('Program Kerja Tahunan · dicetak ' + Aturan.tglPanjang(S.hariIni), m, Hh - 9); d.text('Halaman ' + i + ' dari ' + n, W - m, Hh - 9, { align: 'right' }); }
    var b = d.output('blob'); Ekspor.unduh(b, namaBerkas('Rekap-' + (bulan ? Aturan.namaBulan(bulan) : t.nama) + '-' + (s.NamaSekolah || 'Sekolah')) + '.pdf'); return b;
  };

  /* ================= XLSX (tanpa pustaka) ================= */
  var X = function (s) { return String(s === null || s === undefined ? '' : s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };
  function kolom(i) { var s = ''; for (i++; i; i = Math.floor((i - 1) / 26)) s = String.fromCharCode(65 + (i - 1) % 26) + s; return s; }
  var CRC = (function () { var t = []; for (var i = 0; i < 256; i++) { var c = i; for (var j = 0; j < 8; j++) c = c & 1 ? 0xEDB88320 ^ c >>> 1 : c >>> 1; t[i] = c >>> 0; } return t; })();
  function zip(berkas) {
    var enc = new TextEncoder(), bag = [], pusat = [], pos = 0, a2 = function (n) { return [n & 255, n >>> 8 & 255]; }, a4 = function (n) { return a2(n & 65535).concat(a2(n >>> 16)); };
    Object.keys(berkas).forEach(function (n) {
      var nm = enc.encode(n), d = enc.encode(berkas[n]), c = -1; for (var i = 0; i < d.length; i++) c = CRC[(c ^ d[i]) & 255] ^ c >>> 8; c = (c ^ -1) >>> 0;
      var k = [20, 0, 0, 8, 0, 0, 0, 0, 33, 88].concat(a4(c), a4(d.length), a4(d.length), a2(nm.length), [0, 0]);
      bag.push(new Uint8Array([80, 75, 3, 4].concat(k)), nm, d); pusat.push(new Uint8Array([80, 75, 1, 2, 20, 0].concat(k, [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], a4(pos))), nm); pos += 30 + nm.length + d.length;
    });
    var up = pusat.reduce(function (s, x) { return s + x.length; }, 0), j = Object.keys(berkas).length;
    return new Blob(bag.concat(pusat, [new Uint8Array([80, 75, 5, 6, 0, 0, 0, 0].concat(a2(j), a2(j), a4(up), a4(pos), [0, 0]))]), { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }
  /* sel: teks, angka, {tgl}, {link}, {k: gaya, v}. Semua teks ditulis sebagai teks (inlineStr), tidak pernah menjadi rumus. */
  function lembar(baris, lebar, o) {
    var tautan = [], isi = baris.map(function (b, r) {
      return '<row r="' + (r + 1) + '">' + b.map(function (v, c) {
        var ref = kolom(c) + (r + 1), g = o.kepala && r === 0 ? 1 : 2; if (v === null || v === undefined || v === '') return '<c r="' + ref + '" s="' + g + '"/>';
        if (v.tgl !== undefined) return v.tgl ? '<c r="' + ref + '" s="3"><v>' + (Aturan.selisihHari('2000-01-01', v.tgl) + 36526) + '</v></c>' : '<c r="' + ref + '" s="3"/>';
        var obj = typeof v === 'object'; if (obj && v.link) { tautan.push([ref, v.link]); v = v.link; g = 4; } else if (obj && v.k) { g = v.k; v = v.v; }
        if (typeof v === 'number') return '<c r="' + ref + '" s="' + g + '"><v>' + v + '</v></c>';
        if (g === 2 && /^[=+\-@]/.test(v)) g = 5; return '<c r="' + ref + '" s="' + g + '" t="inlineStr"><is><t xml:space="preserve">' + X(v) + '</t></is></c>';
      }).join('') + '</row>';
    }).join('');
    var akhir = kolom(baris[0].length - 1) + baris.length;
    return { xml: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' + (o.kepala ? '<sheetViews><sheetView workbookViewId="0"' + (o.utama ? ' tabSelected="1"' : '') + '><pane xSplit="2" ySplit="1" topLeftCell="C2" activePane="bottomRight" state="frozen"/></sheetView></sheetViews>' : '') + '<cols>' + lebar.map(function (w, i) { return '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + w + '" customWidth="1"/>'; }).join('') + '</cols><sheetData>' + isi + '</sheetData>' + (o.kepala && baris.length > 1 ? '<autoFilter ref="A1:' + akhir + '"/>' : '') + (tautan.length ? '<hyperlinks>' + tautan.map(function (t, i) { return '<hyperlink ref="' + t[0] + '" r:id="rId' + (i + 1) + '"/>'; }).join('') + '</hyperlinks>' : '') + '<pageMargins left="0.4" right="0.4" top="0.5" bottom="0.5" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="landscape"/></worksheet>',
      rel: tautan.length ? '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + tautan.map(function (t, i) { return '<Relationship Id="rId' + (i + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink" Target="' + X(encodeURI(decodeSah(t[1]))) + '" TargetMode="External"/>'; }).join('') + '</Relationships>' : '' };
  }
  function decodeSah(u) { try { return decodeURI(u); } catch (e) { return u.replace(/%(?![0-9a-f]{2})/gi, '%25'); } }

  Ekspor.excel = function (a, L) {
    var t = Data.tahunIni(), s = S.sekolah, h = Aturan.hitung(a);
    var judul = ['No', 'ID', 'Program', 'Nama Kegiatan', 'Tanggal Mulai', 'Tanggal Selesai', 'Mulai (jadwal asli)', 'Selesai (jadwal asli)', 'Penanggung Jawab', 'Sasaran', 'Status', 'Alasan Tunda/Batal', 'Deskripsi Pelaksanaan', 'Hasil', 'Kendala', 'Tindak Lanjut', 'Link Bukti', 'Status Laporan', 'Catatan Kepala Sekolah', 'Dilaporkan Oleh', 'Dilaporkan Pada', 'Terakhir Diubah'];
    var rekap = lembar([judul].concat(a.map(function (k, i) { var l = k.laporan || {}; return [i + 1, k.id, k.program, k.nama, { tgl: k.mulai }, { tgl: k.selesai }, { tgl: k.mulaiAwal }, { tgl: k.selesaiAwal }, namaOrang(k.pj), k.sasaran, k.status, k.alasan, l.deskripsi, l.hasil, l.kendala, l.tindak, l.link ? (Aturan.linkSah(l.link) ? { link: l.link } : l.link) : '', l.status, l.catatan, namaOrang(l.oleh), l.pada, l.diubah || k.diubah]; })), [5, 10, 20, 34, 13, 13, 13, 13, 26, 28, 17, 26, 60, 18, 36, 36, 44, 14, 32, 24, 19, 19], { kepala: true, utama: true });
    var saring = [['Semester', L.semester], ['Bulan', L.bulan && Aturan.namaBulan(L.bulan)], ['Program', L.program], ['Penanggung jawab', L.pj === '-' ? 'Belum ditentukan' : namaOrang(L.pj)], ['Status', L.status], ['Kata cari', L.q]].filter(function (x) { return x[1]; });
    var B = function (x) { return { k: 6, v: x }; }, ring = lembar([[B(s.NamaSekolah || 'Nama Sekolah'), ''], ['Tahun', t.nama], ['Diunduh', Aturan.tglPanjang(S.hariIni)], ['Saringan', saring.length ? saring.map(function (x) { return x[0] + ': ' + x[1]; }).join('; ') : 'Semua kegiatan'], ['', ''], [B('Ringkasan capaian'), ''], ['Jumlah kegiatan', h.total], ['Terlaksana', h.terlaksana], ['Belum Dilaporkan', h.belum], ['Lainnya', h.lainnya], ['Dibatalkan (tidak dihitung)', h.batal], [B('Capaian'), B(Aturan.persenTeks(h))]], [30, 60], {});
    var CT = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', f = '<font><sz val="11"/><name val="Calibri"/></font>', gr = '<border><left/><right/><top/><bottom/></border><border><left style="thin"><color rgb="FFC5D7DF"/></left><right style="thin"><color rgb="FFC5D7DF"/></right><top style="thin"><color rgb="FFC5D7DF"/></top><bottom style="thin"><color rgb="FFC5D7DF"/></bottom></border>', al = '<alignment vertical="top" wrapText="1"/>';
    var xf = function (n, fo, fi, x, q) { return '<xf numFmtId="' + n + '" fontId="' + fo + '" fillId="' + fi + '" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"' + (q ? ' quotePrefix="1"' : '') + '>' + (x || al) + '</xf>'; };
    var berkas = {
      '[Content_Types].xml': CT + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/worksheets/sheet2.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>',
      '_rels/.rels': CT + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>',
      'xl/workbook.xml': CT + '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Kegiatan" sheetId="1" r:id="rId1"/><sheet name="Ringkasan" sheetId="2" r:id="rId2"/></sheets>' + (a.length ? '<definedNames><definedName name="_xlnm._FilterDatabase" localSheetId="0" hidden="1">Kegiatan!$A$1:$' + kolom(judul.length - 1) + '$' + (a.length + 1) + '</definedName></definedNames>' : '') + '</workbook>',
      'xl/_rels/workbook.xml.rels': CT + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet2.xml"/><Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>',
      'xl/styles.xml': CT + '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="dd/mm/yyyy"/></numFmts><fonts count="4">' + f + '<font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font><font><u/><sz val="11"/><color rgb="FF0B5A9C"/><name val="Calibri"/></font><font><b/><sz val="12"/><color rgb="FF075162"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF075162"/></patternFill></fill></fills><borders count="2">' + gr + '</borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="7"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' + xf(0, 1, 2, '<alignment vertical="center" wrapText="1"/>') + xf(0, 0, 0) + xf(164, 0, 0, '<alignment horizontal="center" vertical="top"/>') + xf(0, 2, 0) + xf(0, 0, 0, '', true) + xf(0, 3, 0) + '</cellXfs></styleSheet>',
      'xl/worksheets/sheet1.xml': rekap.xml, 'xl/worksheets/sheet2.xml': ring.xml
    };
    if (rekap.rel) berkas['xl/worksheets/_rels/sheet1.xml.rels'] = rekap.rel;
    var b = zip(berkas); Ekspor.unduh(b, namaBerkas('Rekap-' + (L.bulan ? Aturan.namaBulan(L.bulan) : L.semester || t.nama) + '-' + (s.NamaSekolah || 'Sekolah')) + '.xlsx'); return b;
  };
})();
