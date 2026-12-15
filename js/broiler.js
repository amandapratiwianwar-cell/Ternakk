/* ============================================================
   TERNAK PINTAR — broiler.js
   Fokus peternakan ayam broiler. 8 fitur:
   Beranda, Kelola Periode, Catatan Harian, Timbang (ABW),
   Terima Pakan & OVK, Input Panen, Rekap Mingguan, Hasil & Estimasi.
   ============================================================ */
(function () {
  'use strict';

  const SAK_KG = 50;
  const pad = (n) => (n < 10 ? '0' : '') + n;
  const isoLocal = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const today = () => isoLocal(new Date());
  const addDays = (iso, n) => { const d = new Date(iso + 'T00:00:00'); d.setDate(d.getDate() + n); return isoLocal(d); };
  const diffDays = (a, b) => Math.round((new Date(b + 'T00:00:00') - new Date(a + 'T00:00:00')) / 86400000);
  const num = (v) => Number(v) || 0;
  const sum = (arr, k) => arr.reduce((s, x) => s + num(x[k]), 0);
  const fmt = (n, d) => Number(n || 0).toLocaleString('id-ID', { maximumFractionDigits: d || 0, minimumFractionDigits: d || 0 });
  const esc = (s) => App.escapeHtml(s == null ? '' : s);
  const byDate = (a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0);
  const K = () => Storage.KEYS;
  const col = (key, pid) => Storage.get(K()[key]).filter((x) => x.periodId === pid);

  const state = { tab: 'pakan', view: null };

  /* ---------- Periode aktif ---------- */
  function periods() { return Storage.get(K().periods); }
  function active() {
    const all = periods();
    const id = Storage.read(K().active);
    return all.find((p) => p.id === id) || all.find((p) => p.status === 'Aktif') || all[0] || null;
  }
  function setActive(id) { Storage.write(K().active, id); }

  /* ---------- Perhitungan ---------- */
  function calc(p) {
    const daily = col('daily', p.id).sort(byDate);
    const weigh = col('weigh', p.id).sort(byDate);
    const rec = col('receipt', p.id);
    const hv = col('harvest', p.id).sort(byDate);
    const dead = sum(daily, 'dead'), culled = sum(daily, 'culled'), depl = dead + culled;
    const hHeads = sum(hv, 'heads'), hKg = sum(hv, 'kg');
    const pop = Math.max(0, num(p.doc) - depl - hHeads);
    const feedSak = sum(daily, 'feedSak'), feedKg = feedSak * SAK_KG;
    const recSak = sum(rec.filter((r) => r.kind === 'pakan'), 'qty');
    const abw = weigh.length ? num(weigh[weigh.length - 1].abw) : 0;
    const dates = [].concat(daily, weigh, hv).map((x) => x.date).sort();
    const lastDate = dates.length ? dates[dates.length - 1] : p.startDate;
    const age = Math.max(1, diffDays(p.startDate, lastDate) + 1);
    const deplPct = p.doc ? (depl / p.doc) * 100 : 0;
    const estKg = hKg + (pop * abw) / 1000;
    const estHeads = hHeads + pop;
    const abwEstKg = estHeads ? estKg / estHeads : 0;
    const fcrEst = estKg > 0 ? feedKg / estKg : 0;
    const ipEst = fcrEst > 0 ? ((100 - deplPct) * abwEstKg) / (fcrEst * age) * 100 : 0;
    const hasFinal = hKg > 0 && recSak > 0;
    const hAge = hv.length ? Math.max(1, diffDays(p.startDate, hv[hv.length - 1].date) + 1) : age;
    const abwFinalKg = hHeads ? hKg / hHeads : 0;
    const fcrFinal = hKg > 0 ? feedKg / hKg : 0;
    const ipFinal = fcrFinal > 0 ? ((100 - deplPct) * abwFinalKg) / (fcrFinal * hAge) * 100 : 0;
    return { daily, weigh, rec, hv, dead, culled, depl, deplPct, hHeads, hKg, pop, feedSak, feedKg, recSak, abw, age,
      estKg, fcrEst, ipEst, hasFinal, abwFinalKg, fcrFinal, ipFinal, hAge };
  }

  /* ---------- UI helpers ---------- */
  const ICON_PLUS = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>';
  const ICON_STAT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>';

  function stat(color, label, value, unit) {
    return '<div class="stat-card"><div class="stat-top"><div class="stat-ico ' + color + '">' + ICON_STAT + '</div></div>' +
      '<div class="stat-value">' + value + ' <span style="font-size:0.9rem;font-weight:600;color:var(--color-text-muted);">' + (unit || '') + '</span></div>' +
      '<div class="stat-label">' + label + '</div></div>';
  }

  function periodSelect(p) {
    const all = periods();
    if (!all.length) return '';
    return '<select id="periodSel" aria-label="Pilih periode" style="min-width:170px;">' + all.map((x) =>
      '<option value="' + x.id + '"' + (p && x.id === p.id ? ' selected' : '') + '>' + esc(x.name) + ' · ' + x.status + '</option>').join('') + '</select>';
  }

  function emptyPeriod(root) {
    root.innerHTML = '<div class="card"><div class="empty-state"><h4>Belum ada periode</h4>' +
      '<p>Mulai dengan menambahkan periode pertama: nama, kode kandang, tanggal chick-in dan jumlah DOC.</p>' +
      '<button class="btn btn-primary" id="goPeriod">' + ICON_PLUS + ' Tambah Periode</button></div></div>';
    document.getElementById('goPeriod').onclick = () => { App.switchView('periods'); setTimeout(openPeriodForm, 50); };
  }

  /* kerangka halaman: judul, aksi, isi */
  function page(root, p, title, desc, actionBtn, body) {
    root.innerHTML = '<div class="page-head"><div><h2>' + title + '</h2><p class="desc">' + desc + '</p></div>' +
      '<div class="page-head-actions">' + periodSelect(p) + (actionBtn || '') + '</div></div>' + body;
    const sel = document.getElementById('periodSel');
    if (sel) sel.onchange = () => { setActive(sel.value); App.render(App.currentView); };
  }

  function table(heads, rows) {
    if (!rows.length) return '<div class="card"><div class="empty-state"><h4>Belum ada data</h4><p>Data yang dicatat akan tampil di sini.</p></div></div>';
    return '<div class="table-wrap"><div class="table-scroll"><table class="data"><thead><tr>' +
      heads.map((h) => '<th>' + h + '</th>').join('') + '</tr></thead><tbody>' +
      rows.map((r) => '<tr>' + r.map((c) => '<td>' + c + '</td>').join('') + '</tr>').join('') +
      '</tbody></table></div></div>';
  }

  function delBtn(key, id) {
    return '<button class="btn btn-outline" data-del="' + key + '" data-id="' + id + '" style="padding:4px 10px;">Hapus</button>';
  }
  function wireDelete(root, label, rerender) {
    root.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', () => {
      App.confirm({ title: 'Hapus ' + label + '?', text: 'Data yang dihapus tidak dapat dikembalikan.', onConfirm: () => {
        Storage.remove(K()[b.dataset.del], b.dataset.id);
        window.showToast('Data dihapus.', 'success'); rerender();
      } });
    }));
  }

  /* form modal generik */
  function openForm(opts) {
    const f = (x) => {
      let input;
      if (x.options) input = '<select id="f_' + x.id + '">' + x.options.map((o) => '<option' + (o === x.val ? ' selected' : '') + '>' + esc(o) + '</option>').join('') + '</select>';
      else if (x.type === 'textarea') input = '<textarea id="f_' + x.id + '" placeholder="' + esc(x.ph || '') + '">' + esc(x.val || '') + '</textarea>';
      else input = '<input id="f_' + x.id + '" type="' + (x.type || 'text') + '" value="' + esc(x.val == null ? '' : x.val) + '"' +
        (x.type === 'number' ? ' min="0" step="' + (x.step || 1) + '"' : '') + ' placeholder="' + esc(x.ph || '') + '" />';
      return '<div class="field' + (x.full ? ' full' : '') + '"><label for="f_' + x.id + '">' + x.label + (x.req ? ' <span class="req">*</span>' : '') + '</label>' + input + '</div>';
    };
    App.modal({
      title: opts.title,
      body: '<form id="bForm" novalidate><div class="form-grid">' + opts.fields.map(f).join('') + '</div>' +
        '<div class="form-actions"><button type="button" class="btn btn-outline" id="bCancel">Batal</button><button type="submit" class="btn btn-primary">Simpan</button></div></form>',
      onOpen: () => {
        document.getElementById('bCancel').onclick = () => App.closeModal();
        document.getElementById('bForm').onsubmit = (e) => {
          e.preventDefault();
          const v = {};
          for (const x of opts.fields) {
            v[x.id] = document.getElementById('f_' + x.id).value.trim();
            if (x.req && !v[x.id]) { window.showToast(x.label + ' wajib diisi.', 'warning'); return; }
          }
          if (opts.onSave(v) !== false) App.closeModal();
        };
      }
    });
  }

  function chart(id, type, labels, data, label, color) {
    const el = document.getElementById(id);
    if (!el || !window.Chart) return;
    App.charts[id] = new Chart(el, { type: type, data: { labels: labels, datasets: [{ label: label, data: data, borderColor: color, backgroundColor: color + (type === 'bar' ? 'CC' : '33'), fill: type === 'line', tension: 0.3 }] },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true } } } });
  }
  function chartCard(title, id, enough) {
    return '<div class="card"><div class="card-head"><h3>' + title + '</h3></div>' +
      (enough ? '<div style="height:220px;"><canvas id="' + id + '"></canvas></div>' : '<p class="text-muted text-sm">Grafik muncul setelah minimal 2 data tercatat.</p>') + '</div>';
  }

  /* ============================================================
     1. BERANDA
     ============================================================ */
  function renderDashboard() {
    const root = document.getElementById('view-dashboard');
    const p = active();
    if (!p) return emptyPeriod(root);
    const c = calc(p);
    const body = '<div class="bento mb-5">' +
      stat('green', 'Populasi', fmt(c.pop), 'ekor') + stat('red', 'Deplesi', fmt(c.deplPct, 2), '%') +
      stat('orange', 'ABW terakhir', fmt(c.abw), 'gram') + stat('blue', 'FCR estimasi', c.fcrEst ? fmt(c.fcrEst, 2) : '-', '') +
      stat('green', 'Pakan terpakai', fmt(c.feedKg), 'kg') + '</div>' +
      '<div class="card"><div class="card-head"><h3>Periode aktif</h3></div><p>' + esc(p.name) + ' · kandang ' + esc(p.code || '-') +
      ' · chick-in ' + window.formatDate(p.startDate) + ' · umur ' + c.age + ' hari · DOC ' + fmt(p.doc) + ' ekor</p></div>';
    page(root, p, 'Beranda', 'Ringkasan periode ' + esc(p.name), '', body);
  }

  /* ============================================================
     2. KELOLA PERIODE
     ============================================================ */
  function openPeriodForm() {
    openForm({ title: 'Periode Baru', fields: [
      { id: 'name', label: 'Nama periode', req: true, val: 'Periode ' + (periods().length + 1) },
      { id: 'code', label: 'Kode kandang', req: true, ph: 'K-01' },
      { id: 'farmer', label: 'Peternak' }, { id: 'location', label: 'Lokasi' },
      { id: 'startDate', label: 'Tanggal chick-in', type: 'date', req: true, val: today() },
      { id: 'doc', label: 'Jumlah DOC (ekor)', type: 'number', req: true, ph: '5000' }
    ], onSave: (v) => {
      if (num(v.doc) <= 0) { window.showToast('Jumlah DOC harus lebih dari 0.', 'warning'); return false; }
      const r = Storage.insert(K().periods, { name: v.name, code: v.code, farmer: v.farmer, location: v.location, startDate: v.startDate, doc: num(v.doc), status: 'Aktif' });
      setActive(r.id); window.showToast('Periode ditambahkan.', 'success'); renderPeriods();
    } });
  }
  function renderPeriods() {
    const root = document.getElementById('view-periods');
    const all = periods(), p = active();
    const rows = all.map((x) => {
      const c = calc(x);
      return ['<div class="cell-name">' + esc(x.name) + '</div><div class="cell-sub">' + esc(x.farmer || '') + '</div>', esc(x.code), esc(x.location || '-'),
        window.formatDate(x.startDate), fmt(x.doc), fmt(c.pop),
        '<span class="badge ' + (x.status === 'Aktif' ? 'green' : 'orange') + '">' + x.status + '</span>',
        '<button class="btn btn-outline" data-pick="' + x.id + '" style="padding:4px 10px;">Buka</button> ' +
        (x.status === 'Aktif' ? '<button class="btn btn-outline" data-fin="' + x.id + '" style="padding:4px 10px;">Selesaikan</button> ' : '') +
        '<button class="btn btn-outline" data-delp="' + x.id + '" style="padding:4px 10px;">Hapus</button>'];
    });
    page(root, p, 'Kelola Periode', all.length + ' periode · ' + all.filter((x) => x.status === 'Aktif').length + ' aktif',
      '<button class="btn btn-primary" id="addPeriod">' + ICON_PLUS + ' Periode Baru</button>',
      table(['Periode', 'Kandang', 'Lokasi', 'Chick-in', 'DOC', 'Populasi', 'Status', 'Aksi'], rows));
    document.getElementById('addPeriod').onclick = openPeriodForm;
    root.querySelectorAll('[data-pick]').forEach((b) => b.onclick = () => { setActive(b.dataset.pick); App.switchView('dashboard'); });
    root.querySelectorAll('[data-fin]').forEach((b) => b.onclick = () => App.confirm({ title: 'Selesaikan periode?', text: 'Status periode menjadi Selesai.', onConfirm: () => {
      Storage.update(K().periods, b.dataset.fin, { status: 'Selesai' }); window.showToast('Periode diselesaikan.', 'success'); renderPeriods(); } }));
    root.querySelectorAll('[data-delp]').forEach((b) => b.onclick = () => App.confirm({ title: 'Hapus periode?', text: 'Seluruh data periode ini ikut terhapus.', onConfirm: () => {
      ['daily', 'weigh', 'receipt', 'harvest'].forEach((k) => Storage.get(K()[k]).filter((x) => x.periodId === b.dataset.delp).forEach((x) => Storage.remove(K()[k], x.id)));
      Storage.remove(K().periods, b.dataset.delp); window.showToast('Periode dihapus.', 'success'); renderPeriods(); } }));
  }

  /* ============================================================
     3. CATATAN HARIAN
     ============================================================ */
  function renderDaily() {
    const root = document.getElementById('view-daily'), p = active();
    if (!p) return emptyPeriod(root);
    const c = calc(p);
    let cum = 0;
    const rows = c.daily.map((x) => { cum += num(x.dead) + num(x.culled);
      return [window.formatDate(x.date), diffDays(p.startDate, x.date) + 1, fmt(x.dead), fmt(x.culled), fmt(cum), fmt(x.feedSak, 1) + ' sak', fmt(num(x.feedSak) * SAK_KG) + ' kg', esc(x.feedType || '-'), esc(x.notes || ''), delBtn('daily', x.id)]; });
    page(root, p, 'Catatan Harian', 'Mati, afkir, dan pakan per hari', '<button class="btn btn-primary" id="addDaily">' + ICON_PLUS + ' Catat Hari Ini</button>',
      table(['Tanggal', 'Umur', 'Mati', 'Afkir', 'Deplesi kum.', 'Pakan', 'Pakan (kg)', 'Jenis', 'Catatan', 'Aksi'], rows));
    wireDelete(root, 'catatan harian', renderDaily);
    document.getElementById('addDaily').onclick = () => {
      const nextDate = c.daily.length ? addDays(c.daily[c.daily.length - 1].date, 1) : p.startDate; // tanggal otomatis maju satu hari
      openForm({ title: 'Catatan Harian', fields: [
        { id: 'date', label: 'Tanggal', type: 'date', req: true, val: nextDate },
        { id: 'dead', label: 'Ayam mati (ekor)', type: 'number', val: 0 }, { id: 'culled', label: 'Afkir (ekor)', type: 'number', val: 0 },
        { id: 'feedSak', label: 'Pakan (sak)', type: 'number', step: 0.5, val: 0 },
        { id: 'feedType', label: 'Jenis pakan', options: ['Pre-Starter', 'Starter', 'Finisher', 'Lainnya'], val: 'Starter' },
        { id: 'notes', label: 'Catatan', type: 'textarea', full: true }
      ], onSave: (v) => {
        if (c.daily.some((x) => x.date === v.date)) { window.showToast('Tanggal tersebut sudah dicatat.', 'warning'); return false; }
        Storage.insert(K().daily, { periodId: p.id, date: v.date, dead: num(v.dead), culled: num(v.culled), feedSak: num(v.feedSak), feedType: v.feedType, notes: v.notes });
        window.showToast('Catatan harian disimpan.', 'success'); renderDaily();
      } });
    };
  }

  /* ============================================================
     4. TIMBANG (ABW)
     ============================================================ */
  function renderWeigh() {
    const root = document.getElementById('view-weigh'), p = active();
    if (!p) return emptyPeriod(root);
    const c = calc(p);
    const rows = c.weigh.map((x) => [window.formatDate(x.date), x.age + ' hari', fmt(x.abw) + ' g', delBtn('weigh', x.id)]);
    page(root, p, 'Timbang (ABW)', 'ABW terakhir menjadi dasar estimasi FCR', '<button class="btn btn-primary" id="addWeigh">' + ICON_PLUS + ' Input Timbang</button>',
      table(['Tanggal', 'Umur', 'ABW', 'Aksi'], rows));
    wireDelete(root, 'data timbang', renderWeigh);
    document.getElementById('addWeigh').onclick = () => openForm({ title: 'Input Timbang', fields: [
      { id: 'date', label: 'Tanggal', type: 'date', req: true, val: today() },
      { id: 'age', label: 'Umur (hari)', type: 'number', req: true, val: Math.max(1, diffDays(p.startDate, today()) + 1) },
      { id: 'abw', label: 'ABW (gram)', type: 'number', req: true, ph: '850' }
    ], onSave: (v) => {
      if (num(v.abw) <= 0) { window.showToast('ABW harus lebih dari 0.', 'warning'); return false; }
      Storage.insert(K().weigh, { periodId: p.id, date: v.date, age: num(v.age), abw: num(v.abw) });
      window.showToast('Hasil timbang disimpan.', 'success'); renderWeigh();
    } });
  }

  /* ============================================================
     5. TERIMA PAKAN & OVK
     ============================================================ */
  function renderReceipt() {
    const root = document.getElementById('view-receipt'), p = active();
    if (!p) return emptyPeriod(root);
    const c = calc(p), kind = state.tab;
    const list = c.rec.filter((r) => r.kind === kind).sort(byDate);
    const totSak = c.recSak;
    const tabs = '<div class="filter-chips mb-4"><button class="chip ' + (kind === 'pakan' ? 'active' : '') + '" data-tab="pakan">Terima Pakan</button>' +
      '<button class="chip ' + (kind === 'ovk' ? 'active' : '') + '" data-tab="ovk">Terima OVK</button></div>';
    const total = kind === 'pakan' ? '<p class="text-sm mb-4"><b>Total pakan diterima:</b> ' + fmt(totSak, 1) + ' sak (' + fmt(totSak * SAK_KG / 1000, 2) + ' MT)</p>' : '';
    page(root, p, 'Terima Pakan & OVK', 'Surat jalan pakan; obat, vitamin dan kimia (OVK)', '<button class="btn btn-primary" id="addRec">' + ICON_PLUS + ' Terima ' + (kind === 'pakan' ? 'Pakan' : 'OVK') + '</button>',
      tabs + total + table(['Tanggal', 'No. SJ', 'Nama barang', 'Jumlah', 'Keterangan', 'Aksi'], list.map((x) => [window.formatDate(x.date), esc(x.sj || '-'), esc(x.item), fmt(x.qty, 1) + ' ' + esc(x.unit), esc(x.notes || ''), delBtn('receipt', x.id)])));
    wireDelete(root, 'data penerimaan', renderReceipt);
    root.querySelectorAll('[data-tab]').forEach((b) => b.onclick = () => { state.tab = b.dataset.tab; renderReceipt(); });
    document.getElementById('addRec').onclick = () => openForm({ title: 'Terima ' + (kind === 'pakan' ? 'Pakan' : 'OVK'), fields: [
      { id: 'date', label: 'Tanggal', type: 'date', req: true, val: today() }, { id: 'sj', label: 'No. SJ', req: true },
      { id: 'item', label: 'Nama barang', req: true, ph: kind === 'pakan' ? 'BR-1 Starter' : 'Vitamin / Vaksin ND' },
      { id: 'qty', label: kind === 'pakan' ? 'Jumlah (sak)' : 'Jumlah', type: 'number', step: 0.5, req: true }
    ].concat(kind === 'ovk' ? [{ id: 'unit', label: 'Satuan', options: ['botol', 'pcs', 'kg', 'liter', 'sak'], val: 'botol' }] : [])
      .concat([{ id: 'notes', label: 'Keterangan', type: 'textarea', full: true }]), onSave: (v) => {
      if (num(v.qty) <= 0) { window.showToast('Jumlah harus lebih dari 0.', 'warning'); return false; }
      Storage.insert(K().receipt, { periodId: p.id, kind: kind, date: v.date, sj: v.sj, item: v.item, qty: num(v.qty), unit: kind === 'pakan' ? 'sak' : v.unit, notes: v.notes });
      window.showToast('Data diterima disimpan.', 'success'); renderReceipt();
    } });
  }

  /* ============================================================
     6. INPUT PANEN
     ============================================================ */
  function renderHarvest() {
    const root = document.getElementById('view-harvest'), p = active();
    if (!p) return emptyPeriod(root);
    const c = calc(p);
    const sumCards = '<div class="bento mb-5">' + stat('green', 'Total ekor', fmt(c.hHeads), 'ekor') + stat('orange', 'Total kg', fmt(c.hKg, 1), 'kg') +
      stat('blue', 'Rata-rata bobot (ABW)', c.hHeads ? fmt(c.abwFinalKg, 2) : '-', 'kg/ekor') + '</div>';
    page(root, p, 'Input Panen', 'Setiap pengambilan panen tercatat per tanggal', '<button class="btn btn-primary" id="addHv">' + ICON_PLUS + ' Input Panen</button>',
      sumCards + table(['Tanggal', 'No. BTPA', 'Pembeli', 'Ekor', 'Kg', 'ABW (kg)', 'Aksi'], c.hv.map((x) => [window.formatDate(x.date), esc(x.btpa || '-'), esc(x.buyer || '-'), fmt(x.heads), fmt(x.kg, 1), x.heads ? fmt(x.kg / x.heads, 2) : '-', delBtn('harvest', x.id)])));
    wireDelete(root, 'data panen', renderHarvest);
    document.getElementById('addHv').onclick = () => openForm({ title: 'Input Panen', fields: [
      { id: 'date', label: 'Tanggal', type: 'date', req: true, val: today() }, { id: 'btpa', label: 'No. BTPA' },
      { id: 'buyer', label: 'Pembeli', ph: 'RPA ...' }, { id: 'heads', label: 'Jumlah ekor', type: 'number', req: true },
      { id: 'kg', label: 'Jumlah kg', type: 'number', step: 0.1, req: true }, { id: 'notes', label: 'Keterangan', type: 'textarea', full: true }
    ], onSave: (v) => {
      if (num(v.heads) <= 0 || num(v.kg) <= 0) { window.showToast('Ekor dan kg harus lebih dari 0.', 'warning'); return false; }
      if (num(v.heads) > c.pop) { window.showToast('Ekor panen melebihi populasi tersisa (' + fmt(c.pop) + ').', 'warning'); return false; }
      Storage.insert(K().harvest, { periodId: p.id, date: v.date, btpa: v.btpa, buyer: v.buyer, heads: num(v.heads), kg: num(v.kg), notes: v.notes });
      window.showToast('Panen disimpan.', 'success'); renderHarvest();
    } });
  }

  /* ============================================================
     7. REKAP MINGGUAN
     ============================================================ */
  function renderWeekly() {
    const root = document.getElementById('view-weekly'), p = active();
    if (!p) return emptyPeriod(root);
    const c = calc(p), wk = {};
    c.daily.forEach((x) => { const w = Math.floor(diffDays(p.startDate, x.date) / 7) + 1; wk[w] = wk[w] || { dead: 0, culled: 0, feed: 0 };
      wk[w].dead += num(x.dead); wk[w].culled += num(x.culled); wk[w].feed += num(x.feedSak) * SAK_KG; });
    const rows = Object.keys(wk).sort((a, b) => a - b).map((w) => ['Minggu ' + w + ' <span class="cell-sub">(umur ' + ((w - 1) * 7 + 1) + '–' + w * 7 + ' hari)</span>', fmt(wk[w].dead), fmt(wk[w].culled), fmt(wk[w].feed) + ' kg']);
    const tot = ['<b>Total</b>', '<b>' + fmt(c.dead) + '</b>', '<b>' + fmt(c.culled) + '</b>', '<b>' + fmt(c.feedKg) + ' kg</b>'];
    const dEnough = c.daily.length >= 2, wEnough = c.weigh.length >= 2;
    page(root, p, 'Rekap Mingguan', 'Minggu 1 = umur 1–7 hari', '',
      table(['Minggu', 'Mati', 'Afkir', 'Pakan'], rows.length ? rows.concat([tot]) : []) +
      '<div class="bento mt-5">' + chartCard('Deplesi harian', 'chDepl', dEnough) + chartCard('Pakan per hari (kg)', 'chFeed', dEnough) + chartCard('Pertumbuhan ABW (g)', 'chAbw', wEnough) + '</div>');
    if (dEnough) {
      const lb = c.daily.map((x) => String(diffDays(p.startDate, x.date) + 1));
      chart('chDepl', 'bar', lb, c.daily.map((x) => num(x.dead) + num(x.culled)), 'Deplesi', '#D9534F');
      chart('chFeed', 'line', lb, c.daily.map((x) => num(x.feedSak) * SAK_KG), 'Pakan (kg)', '#2F6B3A');
    }
    if (wEnough) chart('chAbw', 'line', c.weigh.map((x) => 'Hari ' + x.age), c.weigh.map((x) => x.abw), 'ABW (g)', '#E49A50');
  }

  /* ============================================================
     8. HASIL & ESTIMASI
     ============================================================ */
  function kv(label, value) { return '<div class="list-item"><div style="flex:1;">' + label + '</div><b>' + value + '</b></div>'; }
  function renderResult() {
    const root = document.getElementById('view-result'), p = active();
    if (!p) return emptyPeriod(root);
    const c = calc(p);
    const rekap = '<div class="card mb-4"><div class="card-head"><h3>Rekap kandang</h3></div><div class="list">' +
      kv('Populasi (sisa)', fmt(c.pop) + ' ekor') + kv('Mati', fmt(c.dead) + ' ekor') + kv('Afkir', fmt(c.culled) + ' ekor') + kv('Deplesi', fmt(c.deplPct, 2) + ' %') +
      kv('Pakan diterima', fmt(c.recSak, 1) + ' sak') + kv('Pakan terpakai', fmt(c.feedSak, 1) + ' sak (' + fmt(c.feedKg) + ' kg)') + kv('Sisa pakan', fmt(c.recSak - c.feedSak, 1) + ' sak') + '</div></div>';
    const est = '<div class="card mb-4"><div class="card-head"><h3>Estimasi jika sisa ayam dipanen sekarang</h3></div>' +
      (c.abw > 0 ? '<div class="list">' + kv('Total kg', fmt(c.estKg, 1) + ' kg') + kv('ABW terakhir', fmt(c.abw) + ' g') + kv('FCR', fmt(c.fcrEst, 2)) + kv('IP', fmt(c.ipEst)) + '</div>'
        : '<p class="text-muted text-sm">Isi data timbang (ABW) terlebih dahulu.</p>') + '</div>';
    const fin = '<div class="card"><div class="card-head"><h3>Hasil akhir</h3></div>' +
      (c.hasFinal ? '<div class="list">' + kv('Total panen', fmt(c.hHeads) + ' ekor / ' + fmt(c.hKg, 1) + ' kg') + kv('ABW panen', fmt(c.abwFinalKg, 2) + ' kg') + kv('Umur panen', c.hAge + ' hari') + kv('FCR', fmt(c.fcrFinal, 2)) + kv('IP', fmt(c.ipFinal)) + '</div>'
        : '<p class="text-muted text-sm">Muncul setelah data panen dan pakan diterima terisi.</p>') + '</div>';
    page(root, p, 'Hasil & Estimasi', 'FCR = pakan terpakai ÷ kg ayam · IP = (100 − deplesi%) × ABW(kg) ÷ (FCR × umur) × 100', '', rekap + est + fin);
  }

  window.BroilerModule = {
    render: function (view) {
      state.view = view;
      ({ dashboard: renderDashboard, periods: renderPeriods, daily: renderDaily, weigh: renderWeigh,
        receipt: renderReceipt, harvest: renderHarvest, weekly: renderWeekly, result: renderResult })[view]();
    }
  };
})();
