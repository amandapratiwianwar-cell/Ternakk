/* ============================================================
   TERNAK PINTAR — dashboard.js
   App shell controller: view routing, modal/confirm helpers,
   plus Dashboard Overview rendering (stats + charts + lists).
   Exposes window.App as the shared application controller.
   ============================================================ */

(function () {
  'use strict';

  /* ---------- App controller ---------- */
  const App = window.App = {
    currentView: null,
    charts: {},

    views: {
      dashboard: { title: 'Beranda', subtitle: 'Ringkasan periode ayam broiler aktif' },
      periods: { title: 'Kelola Periode', subtitle: 'Periode, kandang, dan jumlah DOC' },
      daily: { title: 'Catatan Harian', subtitle: 'Ayam mati, afkir, dan pakan per hari' },
      weigh: { title: 'Timbang (ABW)', subtitle: 'Bobot rata-rata ayam per umur' },
      receipt: { title: 'Terima Pakan & OVK', subtitle: 'Surat jalan pakan, obat, vitamin, kimia' },
      harvest: { title: 'Input Panen', subtitle: 'Data panen per tanggal dan pembeli' },
      weekly: { title: 'Rekap Mingguan', subtitle: 'Tabel dan grafik per minggu' },
      result: { title: 'Hasil & Estimasi', subtitle: 'Rekap kandang, FCR, dan IP' },
      articles: { title: 'Artikel', subtitle: 'Kelola artikel untuk situs publik' },
      settings: { title: 'Pengaturan', subtitle: 'Preferensi aplikasi dan data' }
    },

    switchView: function (view) {
      if (!this.views[view]) view = 'dashboard';
      this.currentView = view;

      // Toggle sections
      document.querySelectorAll('.view').forEach(function (sec) {
        sec.classList.add('hidden');
      });
      const target = document.getElementById('view-' + view);
      if (target) {
        target.classList.remove('hidden');
        target.classList.add('view-enter');
        setTimeout(function () { target.classList.remove('view-enter'); }, 320);
      }

      // Update topbar
      const meta = this.views[view];
      document.getElementById('viewTitle').textContent = meta.title;
      document.getElementById('viewSubtitle').textContent = meta.subtitle;

      // Update active nav
      document.querySelectorAll('.nav-item[data-view]').forEach(function (btn) {
        btn.classList.toggle('active', btn.getAttribute('data-view') === view);
      });

      // Close mobile sidebar
      const sb = document.getElementById('sidebar');
      const bd = document.getElementById('sidebarBackdrop');
      if (sb) sb.classList.remove('open');
      if (bd) bd.classList.remove('show');

      // Render
      this.render(view);

      // Hash
      if (window.location.hash !== '#' + view) {
        history.replaceState(null, '', '#' + view);
      }
      // Scroll content to top
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },

    render: function (view) {
      // Destroy existing charts to avoid canvas reuse errors
      Object.values(this.charts).forEach(function (c) { try { c.destroy(); } catch (e) {} });
      this.charts = {};

      const bv = function () { window.BroilerModule.render(view); };
      const renderers = {
        dashboard: bv, periods: bv, daily: bv, weigh: bv, receipt: bv, harvest: bv, weekly: bv, result: bv,
        articles: function () { if (window.ArticlesModule) window.ArticlesModule.render(); },
        settings: function () { DashboardView.renderSettings(); }
      };
      const fn = renderers[view];
      if (typeof fn === 'function') {
        try { fn(); } catch (e) {
          console.error('Render error for view', view, e);
          App.showRenderError(view, e);
        }
      }
      // Re-render lucide icons if present
      if (window.lucide) { try { window.lucide.createIcons(); } catch (e) {} }
    },

    /* ---------- Visible error fallback ---------- */
    showRenderError: function (view, error) {
      const target = document.getElementById('view-' + view);
      if (!target) return;
      const msg = (error && (error.message || String(error))) || 'Unknown error';
      const stack = (error && error.stack) ? '<pre style="background:#fbf6f6;border:1px solid #e5cdc8;padding:12px;border-radius:8px;font-size:0.78rem;overflow:auto;max-height:200px;color:#7a3b3b;white-space:pre-wrap;">' + App.escapeHtml(stack) + '</pre>' : '';
      target.innerHTML =
        '<div class="card" style="border-color:var(--color-danger);background:var(--color-danger-bg);">' +
          '<div class="card-head"><h3 style="color:var(--color-danger);">Gagal memuat konten</h3></div>' +
          '<p style="margin-bottom:12px;font-size:0.92rem;">Terjadi kesalahan saat menampilkan view <strong>"' + App.escapeHtml(view) + '"</strong>.</p>' +
          '<p style="font-family:monospace;font-size:0.86rem;background:#fff;border:1px solid var(--color-border);padding:8px 12px;border-radius:6px;margin-bottom:12px;">' + App.escapeHtml(msg) + '</p>' +
          stack +
          '<div style="margin-top:16px;display:flex;gap:8px;flex-wrap:wrap;">' +
            '<button class="btn btn-primary" onclick="location.reload()">Muat Ulang Halaman</button>' +
            '<button class="btn btn-outline" onclick="App.switchView(\'dashboard\')">Kembali ke Dashboard</button>' +
            '<a href="landing.html" class="btn btn-outline">Ke Halaman Publik</a>' +
          '</div>' +
          '<div style="margin-top:16px;padding:12px;background:#fff;border-radius:8px;font-size:0.82rem;color:var(--color-text-muted);">' +
            '<strong style="color:var(--color-text);">Kemungkinan penyebab:</strong><br>' +
            '• Koneksi internet terputus saat memuat pustaka Chart.js dari CDN<br>' +
            '• Browser memblokir skrip pihak ketiga<br>' +
            '• Cache browser usang — coba muat ulang dengan Ctrl+Shift+R' +
          '</div>' +
        '</div>';
    },

    /* ---------- Chart placeholder when Chart.js CDN fails ---------- */
    showChartPlaceholder: function (container) {
      if (!container) return;
      container.innerHTML = '<div style="display:flex;align-items:center;justify-content:center;height:100%;min-height:180px;color:var(--color-text-muted);font-size:0.86rem;text-align:center;padding:16px;">' +
        '<div><div style="margin-bottom:6px;font-size:1.4rem;">📊</div>Grafik tidak dapat dimuat.<br><span style="font-size:0.78rem;">Pustaka Chart.js gagal dimuat dari CDN.</span></div>' +
      '</div>';
    },

    /* ---------- Modal ---------- */
    modal: function (opts) {
      const overlay = document.getElementById('appModal');
      const title = document.getElementById('appModalTitle');
      const body = document.getElementById('appModalBody');
      const dialog = document.getElementById('appModalDialog');
      title.textContent = opts.title || '';
      dialog.classList.toggle('modal-lg', !!opts.large);
      dialog.classList.toggle('modal-xl', !!opts.xlarge);
      dialog.classList.toggle('modal-sm', !!opts.small);
      body.innerHTML = opts.body || '';
      overlay.classList.add('open');
      overlay.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
      if (typeof opts.onOpen === 'function') opts.onOpen();
      // Store close handler
      this._modalOnClose = opts.onClose;
    },

    closeModal: function () {
      const overlay = document.getElementById('appModal');
      overlay.classList.remove('open');
      overlay.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
      if (typeof this._modalOnClose === 'function') {
        const fn = this._modalOnClose;
        this._modalOnClose = null;
        fn();
      }
    },

    alert: function (opts) {
      this.modal({
        title: opts.title || 'Informasi',
        body: (opts.icon || '') + '<p style="text-align:center;color:var(--color-text-muted);margin-bottom:var(--space-5);">' + (opts.body || '') + '</p>' +
          '<div style="text-align:center;"><button class="btn btn-primary" id="alertOk">' + (opts.okText || 'Tutup') + '</button></div>',
        onOpen: function () {
          const ok = document.getElementById('alertOk');
          if (ok) ok.addEventListener('click', function () { App.closeModal(); });
        }
      });
    },

    confirm: function (opts) {
      const overlay = document.getElementById('confirmModal');
      document.getElementById('confirmTitle').textContent = opts.title || 'Konfirmasi';
      document.getElementById('confirmText').textContent = opts.text || 'Lanjutkan?';
      const okBtn = document.getElementById('confirmOk');
      okBtn.textContent = opts.okText || 'Ya, Hapus';
      okBtn.style.background = opts.danger === false ? 'var(--color-primary)' : 'var(--color-danger)';
      overlay.classList.add('open');
      overlay.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';

      const cancelBtn = document.getElementById('confirmCancel');
      const onOk = function () { cleanup(); if (typeof opts.onConfirm === 'function') opts.onConfirm(); };
      const onCancel = function () { cleanup(); if (typeof opts.onCancel === 'function') opts.onCancel(); };
      function cleanup() {
        overlay.classList.remove('open');
        overlay.setAttribute('aria-hidden', 'true');
        document.body.style.overflow = '';
        okBtn.removeEventListener('click', onOk);
        cancelBtn.removeEventListener('click', onCancel);
      }
      okBtn.addEventListener('click', onOk);
      cancelBtn.addEventListener('click', onCancel);
    },

    /* ---------- Loading ---------- */
    loading: function (show) {
      const el = document.getElementById('loadingOverlay');
      if (el) el.classList.toggle('show', !!show);
    },

    /* ---------- Refresh nav badges ---------- */
    refreshBadges: function () {
      const badge = document.getElementById('navLivestockCount');
      if (badge) badge.textContent = (Storage.get(Storage.KEYS.periods) || []).length;
      const dot = document.getElementById('notifDot');
      if (dot) dot.style.display = 'none';
    },

    /* ---------- CSV export ---------- */
    exportCSV: function (filename, rows) {
      if (!rows || !rows.length) { window.showToast('Tidak ada data untuk diekspor.', 'warning'); return; }
      const headers = Object.keys(rows[0]);
      const escape = function (v) {
        if (v == null) return '';
        v = String(v).replace(/"/g, '""');
        return /[",\n]/.test(v) ? '"' + v + '"' : v;
      };
      const csv = [headers.join(',')].concat(rows.map(function (r) {
        return headers.map(function (h) { return escape(r[h]); }).join(',');
      })).join('\n');
      const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename || 'export.csv';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      window.showToast('CSV berhasil diunduh: ' + (filename || 'export.csv'), 'success');
    },

    /* ---------- HTML escape ---------- */
    escapeHtml: function (s) {
      if (s == null) return '';
      return String(s).replace(/[&<>"']/g, function (c) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
      });
    }
  };

  /* ---------- Modal wiring ---------- */
  document.getElementById('appModalClose').addEventListener('click', function () { App.closeModal(); });
  document.getElementById('appModal').addEventListener('click', function (e) {
    if (e.target.id === 'appModal') App.closeModal();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      const m = document.getElementById('appModal');
      const c = document.getElementById('confirmModal');
      if (m.classList.contains('open')) App.closeModal();
      if (c.classList.contains('open')) document.getElementById('confirmCancel').click();
    }
  });

  /* ============================================================
     Dashboard View (Overview)
     ============================================================ */
  const DashboardView = {
    render: function () { window.BroilerModule.render('dashboard'); },

    renderSettings: function () {
      const root = document.getElementById('view-settings');
      const s = Storage.read(Storage.KEYS.settings) || Storage.defaultSettings();
      root.innerHTML =
        '<div class="page-head"><div><h2>Pengaturan</h2><p class="desc">Kelola preferensi aplikasi dan data peternakan.</p></div></div>' +

        '<div class="card mb-4">' +
          '<div class="card-head"><h3>Profil Peternakan</h3></div>' +
          '<div class="form-grid">' +
            '<div class="field"><label for="setName">Nama Peternakan</label><input id="setName" value="' + App.escapeHtml(s.farmName) + '"/></div>' +
            '<div class="field"><label for="setOwner">Nama Pemilik</label><input id="setOwner" value="' + App.escapeHtml(s.ownerName) + '"/></div>' +
            '<div class="field"><label for="setEmail">Email</label><input id="setEmail" type="email" value="' + App.escapeHtml(s.email) + '"/></div>' +
            '<div class="field"><label for="setPhone">Telepon</label><input id="setPhone" value="' + App.escapeHtml(s.phone) + '"/></div>' +
            '<div class="field full"><label for="setAddress">Alamat</label><textarea id="setAddress">' + App.escapeHtml(s.address) + '</textarea></div>' +
          '</div>' +
          '<div class="form-actions"><button class="btn btn-outline" id="cancelSettings">Batal</button><button class="btn btn-primary" id="saveSettings">Simpan Perubahan</button></div>' +
        '</div>' +

        '<div class="card mb-4">' +
          '<div class="card-head"><h3>Data & Penyimpanan</h3></div>' +
          '<div class="settings-grid">' +
            '<div class="card" style="background: var(--color-surface-alt); border: 1px solid var(--color-border-soft); padding: var(--space-4);">' +
              '<div class="text-sm font-bold mb-2">Total Periode</div>' +
              '<div style="font-family:var(--font-heading);font-weight:800;font-size:1.6rem;color:var(--color-primary);">' + (Storage.get(Storage.KEYS.periods) || []).length + '</div>' +
            '</div>' +
            '<div class="card" style="background: var(--color-surface-alt); border: 1px solid var(--color-border-soft); padding: var(--space-4);">' +
              '<div class="text-sm font-bold mb-2">Total Catatan Harian</div>' +
              '<div style="font-family:var(--font-heading);font-weight:800;font-size:1.6rem;color:var(--color-primary);">' + (Storage.get(Storage.KEYS.daily) || []).length + '</div>' +
            '</div>' +
            '<div class="card" style="background: var(--color-surface-alt); border: 1px solid var(--color-border-soft); padding: var(--space-4);">' +
              '<div class="text-sm font-bold mb-2">Total Artikel</div>' +
              '<div style="font-family:var(--font-heading);font-weight:800;font-size:1.6rem;color:var(--color-primary);">' + (Storage.get(Storage.KEYS.articles) || []).length + '</div>' +
            '</div>' +
            '<div class="card" style="background: var(--color-surface-alt); border: 1px solid var(--color-border-soft); padding: var(--space-4);">' +
              '<div class="text-sm font-bold mb-2">Penyimpanan</div>' +
              '<div style="font-family:var(--font-heading);font-weight:800;font-size:1rem;color:var(--color-primary);">localStorage Browser</div>' +
            '</div>' +
          '</div>' +
          '<div class="divider"></div>' +
          '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:var(--space-3);">' +
            '<div><div class="text-sm font-bold mb-2">Reset Data Demo</div><p class="text-xs text-muted">Menghapus semua perubahan dan memulihkan data demo awal. Tindakan ini tidak dapat dibatalkan.</p></div>' +
            '<button class="btn btn-outline" id="resetDataBtn" style="color: var(--color-danger); border-color: var(--color-danger);">Reset Data Demo</button>' +
          '</div>' +
        '</div>' +

        '<div class="card">' +
          '<div class="card-head"><h3>Catatan Keamanan</h3></div>' +
          '<p class="text-sm text-muted">Aplikasi ini menggunakan autentikasi demo berbasis browser dan localStorage. Data tidak terenkripsi dan tidak cocok untuk produksi nyata. Untuk penggunaan produksi, sambungkan ke backend dengan otentikasi yang aman.</p>' +
        '</div>';

      const saveBtn = document.getElementById('saveSettings');
      if (saveBtn) saveBtn.addEventListener('click', function () {
        const updated = {
          farmName: document.getElementById('setName').value.trim() || s.farmName,
          ownerName: document.getElementById('setOwner').value.trim() || s.ownerName,
          email: document.getElementById('setEmail').value.trim() || s.email,
          phone: document.getElementById('setPhone').value.trim() || s.phone,
          address: document.getElementById('setAddress').value.trim() || s.address
        };
        const cur = Storage.read(Storage.KEYS.settings) || {};
        Storage.write(Storage.KEYS.settings, Object.assign({}, cur, updated));
        // Update user too
        const u = Auth.getUser() || {};
        u.name = updated.ownerName;
        u.email = updated.email;
        Storage.write(Storage.KEYS.user, u);
        document.getElementById('sidebarUserName').textContent = u.name;
        document.getElementById('sidebarUserEmail').textContent = u.email;
        document.getElementById('sidebarAvatar').textContent = (u.name || 'P').charAt(0).toUpperCase();
        window.showToast('Pengaturan berhasil disimpan.', 'success');
      });

      const cancelBtn = document.getElementById('cancelSettings');
      if (cancelBtn) cancelBtn.addEventListener('click', function () { DashboardView.renderSettings(); });

      const resetBtn = document.getElementById('resetDataBtn');
      if (resetBtn) resetBtn.addEventListener('click', function () {
        App.confirm({
          title: 'Reset Semua Data?',
          text: 'Seluruh data demo akan dikembalikan ke kondisi awal. Perubahan yang Anda buat akan hilang.',
          okText: 'Ya, Reset',
          onConfirm: function () {
            Storage.resetAll();
            window.showToast('Data demo berhasil direset.', 'success');
            App.switchView('dashboard');
          }
        });
      });
    }
  };

  window.DashboardView = DashboardView;
})();
