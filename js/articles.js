/* ============================================================
   TERNAK PINTAR — articles.js
   CRUD for articles shown on public landing page.
   ============================================================ */

(function () {
  'use strict';

  const CATEGORIES = ['Nutrisi', 'Kesehatan', 'Reproduksi', 'Manajemen', 'Teknologi', 'Kisah Sukses', 'Pasar', 'Lainnya'];
  const THUMBS = ['green', 'orange', 'sage'];
  const state = { search: '', status: 'all', editingId: null };

  const ArticlesModule = window.ArticlesModule = {
    render: function () {
      const root = document.getElementById('view-articles');
      const all = (Storage.get(Storage.KEYS.articles) || []).slice().sort(function (a, b) {
        return new Date(b.publishedAt) - new Date(a.publishedAt);
      });

      const filtered = all.filter(function (a) {
        if (state.status !== 'all' && a.status !== state.status) return false;
        if (state.search) {
          const q = state.search.toLowerCase();
          const hay = [a.title, a.category, a.author, a.excerpt].join(' ').toLowerCase();
          if (hay.indexOf(q) === -1) return false;
        }
        return true;
      });

      const published = all.filter(a => a.status === 'published').length;
      const draft = all.filter(a => a.status !== 'published').length;

      root.innerHTML =
        '<div class="page-head">' +
          '<div><h2>Artikel & Microblog</h2><p class="desc">' + published + ' terbit · ' + draft + ' draf · tampil di situs publik</p></div>' +
          '<div class="page-head-actions">' +
            '<a href="landing.html#artikel" target="_blank" class="btn btn-outline"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg> Lihat di Situs</a>' +
            '<button class="btn btn-primary" id="addArticleBtn"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg> Tulis Artikel</button>' +
          '</div>' +
        '</div>' +

        '<div class="bento mb-5">' +
          statCard('green', 'Total Artikel', all.length, 'artikel', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>') +
          statCard('blue', 'Sudah Terbit', published, 'artikel', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>') +
          statCard('orange', 'Draf', draft, 'artikel', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>') +
          statCard('sage', 'Kategori', countCats(all), 'kategori', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/></svg>') +
        '</div>' +

        '<div class="table-wrap">' +
          '<div class="table-toolbar">' +
            '<div class="search"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg><input type="search" id="artSearch" placeholder="Cari judul, kategori, penulis…" value="' + App.escapeHtml(state.search) + '" /></div>' +
            '<div class="filter-chips">' +
              '<button class="chip ' + (state.status === 'all' ? 'active' : '') + '" data-status="all">Semua</button>' +
              '<button class="chip ' + (state.status === 'published' ? 'active' : '') + '" data-status="published">Terbit</button>' +
              '<button class="chip ' + (state.status === 'draft' ? 'active' : '') + '" data-status="draft">Draf</button>' +
            '</div>' +
          '</div>' +
          (filtered.length === 0
            ? emptyState()
            : '<div class="table-scroll"><table class="data"><thead><tr><th>Judul</th><th>Kategori</th><th>Penulis</th><th>Tanggal</th><th>Status</th><th style="text-align:right;">Aksi</th></tr></thead><tbody>' +
              filtered.map(function (a) {
                return '<tr>' +
                  '<td><div class="cell-name">' + App.escapeHtml(a.title) + '</div><div class="cell-sub">' + App.escapeHtml((a.excerpt || '').slice(0,70)) + (a.excerpt && a.excerpt.length > 70 ? '…' : '') + '</div></td>' +
                  '<td><span class="badge plain">' + App.escapeHtml(a.category) + '</span></td>' +
                  '<td>' + App.escapeHtml(a.author || '-') + '</td>' +
                  '<td>' + window.formatDate(a.publishedAt) + '</td>' +
                  '<td>' + (a.status === 'published' ? '<span class="badge green">Terbit</span>' : '<span class="badge orange">Draf</span>') + '</td>' +
                  '<td><div class="row-actions">' +
                    '<button class="row-action view" data-action="view" data-id="' + a.id + '" aria-label="Lihat"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg></button>' +
                    '<button class="row-action edit" data-action="edit" data-id="' + a.id + '" aria-label="Edit"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg></button>' +
                    '<button class="row-action del" data-action="delete" data-id="' + a.id + '" aria-label="Hapus"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/></svg></button>' +
                  '</div></td>' +
                '</tr>';
              }).join('') + '</tbody></table></div>' +
              '<div class="table-foot"><span>Menampilkan ' + filtered.length + ' dari ' + all.length + ' artikel</span></div>'
          ) +
        '</div>';

      const si = document.getElementById('artSearch');
      if (si) si.addEventListener('input', function (e) { state.search = e.target.value; ArticlesModule.render(); });
      root.querySelectorAll('[data-status]').forEach(function (c) { c.addEventListener('click', function () { state.status = c.getAttribute('data-status'); ArticlesModule.render(); }); });
      const ab = document.getElementById('addArticleBtn');
      if (ab) ab.addEventListener('click', function () { ArticlesModule.openAdd(); });
      root.querySelectorAll('[data-action]').forEach(function (b) {
        b.addEventListener('click', function () {
          const a = b.getAttribute('data-action'); const id = b.getAttribute('data-id');
          if (a === 'view') ArticlesModule.view(id);
          else if (a === 'edit') ArticlesModule.openEdit(id);
          else if (a === 'delete') ArticlesModule.confirmDelete(id);
        });
      });
    },

    openAdd: function () { state.editingId = null; this.openForm(null); },
    openEdit: function (id) {
      const a = Storage.find(Storage.KEYS.articles, id);
      if (!a) return;
      state.editingId = id;
      this.openForm(a);
    },

    openForm: function (item) {
      const isEdit = !!item;
      App.modal({
        title: isEdit ? 'Edit Artikel' : 'Tulis Artikel Baru',
        xlarge: true,
        body:
          '<form id="artForm" novalidate><div class="form-section">' +
            '<div class="form-grid">' +
              '<div class="field full"><label for="title">Judul <span class="req">*</span></label><input type="text" id="title" value="' + App.escapeHtml(item ? item.title : '') + '" placeholder="Judul artikel" required /></div>' +
              selectField('category', 'Kategori', CATEGORIES, item ? item.category : 'Nutrisi', true) +
              selectField('thumbnail', 'Warna Thumbnail', THUMBS, item ? item.thumbnail : 'green', false) +
              '<div class="field"><label for="author">Penulis</label><input type="text" id="author" value="' + App.escapeHtml(item ? item.author || '' : 'Tim Ternak Pintar') + '" /></div>' +
              '<div class="field"><label for="publishedAt">Tanggal Terbit</label><input type="date" id="publishedAt" value="' + (item ? item.publishedAt : new Date().toISOString().slice(0,10)) + '" /></div>' +
              selectField('status', 'Status', ['published', 'draft'], item ? item.status : 'published', true) +
              '<div class="field full"><label for="excerpt">Ringkasan</label><textarea id="excerpt" placeholder="Ringkasan singkat artikel (1-2 kalimat)…" style="min-height:60px;">' + App.escapeHtml(item ? item.excerpt || '' : '') + '</textarea><span class="hint">Akan tampil di daftar artikel.</span></div>' +
              '<div class="field full"><label for="content">Konten Artikel <span class="req">*</span></label><textarea id="content" placeholder="Tulis isi artikel… pisahkan paragraf dengan baris kosong." style="min-height:240px;font-family:var(--font-body);">' + App.escapeHtml(item ? item.content || '' : '') + '</textarea><span class="hint">Pisahkan paragraf dengan baris kosong.</span></div>' +
            '</div>' +
          '</div>' +
          '<div class="form-actions"><button type="button" class="btn btn-outline" id="artCancel">Batal</button><button type="submit" class="btn btn-primary">' + (isEdit ? 'Simpan' : 'Terbitkan') + '</button></div></form>',
        onOpen: function () {
          document.getElementById('artCancel').addEventListener('click', function () { App.closeModal(); });
          document.getElementById('artForm').addEventListener('submit', function (e) { e.preventDefault(); ArticlesModule.save(); });
        }
      });
    },

    save: function () {
      const data = {
        title: document.getElementById('title').value.trim(),
        category: document.getElementById('category').value,
        thumbnail: document.getElementById('thumbnail').value,
        author: document.getElementById('author').value.trim() || 'Tim Ternak Pintar',
        publishedAt: document.getElementById('publishedAt').value || new Date().toISOString().slice(0,10),
        status: document.getElementById('status').value,
        excerpt: document.getElementById('excerpt').value.trim(),
        content: document.getElementById('content').value.trim()
      };
      if (!data.title || !data.content) { window.showToast('Judul dan konten wajib diisi.', 'error'); return; }

      if (state.editingId) {
        Storage.update(Storage.KEYS.articles, state.editingId, data);
        window.showToast('Artikel diperbarui.', 'success');
      } else {
        data.id = 'AR-' + Date.now().toString(36).toUpperCase();
        const today = new Date().toISOString();
        data.createdAt = today; data.updatedAt = today;
        const items = Storage.get(Storage.KEYS.articles) || [];
        items.push(data);
        Storage.write(Storage.KEYS.articles, items);
        window.showToast('Artikel "' + data.title.slice(0,30) + '" disimpan.', 'success');
      }
      App.closeModal();
      ArticlesModule.render();
    },

    view: function (id) {
      const a = Storage.find(Storage.KEYS.articles, id);
      if (!a) return;
      const paragraphs = (a.content || '').split(/\n\n+/);
      App.modal({
        title: a.title,
        large: true,
        body:
          '<div class="flex-between mb-3" style="flex-wrap:wrap;gap:8px;">' +
            '<span class="badge plain">' + App.escapeHtml(a.category) + '</span>' +
            (a.status === 'published' ? '<span class="badge green">Terbit</span>' : '<span class="badge orange">Draf</span>') +
          '</div>' +
          '<div class="article-meta mb-4" style="color:var(--color-text-muted);font-size:0.86rem;">' + window.formatDate(a.publishedAt) + ' · ' + App.escapeHtml(a.author) + '</div>' +
          '<p style="font-weight:600;font-size:1.02rem;margin-bottom:16px;">' + App.escapeHtml(a.excerpt || '') + '</p>' +
          paragraphs.map(function (p) { return '<p style="margin-bottom:14px;line-height:1.7;color:var(--color-text);">' + App.escapeHtml(p).replace(/\n/g, '<br>') + '</p>'; }).join('') +
          '<div class="divider"></div>' +
          '<div class="form-actions"><button class="btn btn-outline" id="artViewClose">Tutup</button><button class="btn btn-primary" id="artViewEdit">Edit Artikel</button></div>',
        onOpen: function () {
          document.getElementById('artViewClose').addEventListener('click', function () { App.closeModal(); });
          document.getElementById('artViewEdit').addEventListener('click', function () {
            App.closeModal();
            setTimeout(function () { ArticlesModule.openEdit(id); }, 200);
          });
        }
      });
    },

    confirmDelete: function (id) {
      const a = Storage.find(Storage.KEYS.articles, id);
      if (!a) return;
      App.confirm({
        title: 'Hapus Artikel?',
        text: '"' + App.escapeHtml(a.title.slice(0,40)) + '" akan dihapus permanen.',
        onConfirm: function () {
          Storage.remove(Storage.KEYS.articles, id);
          window.showToast('Artikel dihapus.', 'success');
          ArticlesModule.render();
        }
      });
    }
  };

  function statCard(color, label, value, unit, icon) {
    return '<div class="stat-card"><div class="stat-top"><div class="stat-ico ' + color + '">' + icon + '</div></div>' +
      '<div class="stat-value">' + value + (unit ? ' <span style="font-size:0.9rem;font-weight:600;color:var(--color-text-muted);">' + unit + '</span>' : '') + '</div>' +
      '<div class="stat-label">' + label + '</div></div>';
  }

  function selectField(id, label, options, value, required) {
    return '<div class="field"><label for="' + id + '">' + label + (required ? ' <span class="req">*</span>' : '') + '</label>' +
      '<select id="' + id + '">' + options.map(function (o) { return '<option value="' + o + '"' + (o === value ? ' selected' : '') + '>' + (o === 'published' ? 'Terbit' : o === 'draft' ? 'Draf' : o.charAt(0).toUpperCase() + o.slice(1)) + '</option>'; }).join('') + '</select></div>';
  }

  function countCats(all) {
    const set = {}; all.forEach(function (a) { set[a.category] = true; });
    return Object.keys(set).length;
  }

  function emptyState() {
    return '<div class="empty-state"><div class="empty-ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg></div><h4>Belum ada artikel</h4><p>Tulis artikel pertama untuk ditampilkan di situs publik Ternak Pintar.</p><button class="btn btn-primary" onclick="ArticlesModule.openAdd()"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg> Tulis Artikel</button></div>';
  }
})();
