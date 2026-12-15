/* ============================================================
   TERNAK PINTAR — main.js
   Landing page interactions: nav toggle, scroll reveal,
   dynamic articles, article modal, toast utility.
   ============================================================ */

(function () {
  'use strict';

  /* ---------- Toast utility (global) ---------- */
  window.showToast = function (message, type) {
    type = type || 'info';
    const wrap = document.getElementById('toastWrap');
    if (!wrap) return;
    const icons = {
      success: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>',
      error: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>',
      warning: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
      info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>'
    };
    const el = document.createElement('div');
    el.className = 'toast ' + type;
    el.innerHTML = (icons[type] || icons.info) + '<span>' + message + '</span>';
    wrap.appendChild(el);
    setTimeout(function () {
      el.classList.add('hide');
      setTimeout(function () { el.remove(); }, 260);
    }, 3200);
  };

  /* ---------- Format helpers (global) ---------- */
  window.formatRupiah = function (n) {
    n = Number(n) || 0;
    return 'Rp ' + n.toLocaleString('id-ID');
  };
  window.formatDate = function (iso, opts) {
    if (!iso) return '-';
    const d = new Date(iso);
    if (isNaN(d)) return iso;
    opts = opts || { day: 'numeric', month: 'short', year: 'numeric' };
    return d.toLocaleDateString('id-ID', opts);
  };
  window.formatDateTime = function (iso) {
    if (!iso) return '-';
    const d = new Date(iso);
    if (isNaN(d)) return iso;
    return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) +
      ' · ' + d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
  };
  window.relativeDate = function (iso) {
    if (!iso) return '';
    const d = new Date(iso);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const diff = Math.round((d - today) / 86400000);
    if (diff === 0) return 'Hari ini';
    if (diff === 1) return 'Besok';
    if (diff === -1) return 'Kemarin';
    if (diff > 0 && diff <= 7) return diff + ' hari lagi';
    if (diff < 0 && diff >= -7) return Math.abs(diff) + ' hari lalu';
    return window.formatDate(iso);
  };

  /* ---------- Navigation toggle (mobile) ---------- */
  const menuToggle = document.getElementById('menuToggle');
  const mainNav = document.getElementById('mainNav');
  if (menuToggle && mainNav) {
    menuToggle.addEventListener('click', function () {
      const open = mainNav.classList.toggle('open');
      menuToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    mainNav.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () {
        mainNav.classList.remove('open');
        menuToggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  /* ---------- Smooth scroll for hash links ---------- */
  document.querySelectorAll('a[href^="#"]').forEach(function (link) {
    link.addEventListener('click', function (e) {
      const href = link.getAttribute('href');
      if (!href || href === '#') return;
      const target = document.querySelector(href);
      if (!target) return;
      e.preventDefault();
      const headerOffset = 80;
      const top = target.getBoundingClientRect().top + window.pageYOffset - headerOffset;
      window.scrollTo({ top: top, behavior: 'smooth' });
    });
  });

  /* ---------- Scroll reveal ---------- */
  const revealEls = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && revealEls.length) {
    const io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('in'); });
  }

  /* ---------- Articles ---------- */
  function renderArticles() {
    const grid = document.getElementById('articlesGrid');
    if (!grid) return;
    Storage.ensureSeed();
    const articles = (Storage.get(Storage.KEYS.articles) || [])
      .filter(a => a.status === 'published')
      .sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt))
      .slice(0, 3);

    if (!articles.length) {
      grid.innerHTML = '<div class="empty-state" style="grid-column: 1/-1;"><div class="empty-ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg></div><h4>Belum ada artikel</h4><p>Artikel akan muncul di sini setelah diterbitkan dari dashboard.</p></div>';
      return;
    }

    const catIcons = {
      'Nutrisi': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 22s4-2 10-2 10 2 10 2"/><path d="M7 22V8a3 3 0 0 1 3-3h4a3 3 0 0 1 3 3v14"/></svg>',
      'Kesehatan': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>',
      'Reproduksi': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>',
      'Manajemen': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="9" y1="21" x2="9" y2="9"/></svg>'
    };
    const thumbClass = { green: 't1', orange: 't2', sage: 't3' };

    grid.innerHTML = articles.map(function (a) {
      const icon = catIcons[a.category] || catIcons['Manajemen'];
      const tc = thumbClass[a.thumbnail] || 't1';
      const excerpt = (a.excerpt || '').slice(0, 120) + ((a.excerpt || '').length > 120 ? '…' : '');
      return '<article class="article-card reveal">' +
        '<div class="article-thumb ' + tc + '">' +
          '<span class="cat">' + escapeHtml(a.category) + '</span>' +
          icon +
        '</div>' +
        '<div class="article-body">' +
          '<div class="article-meta">' +
            '<span>' + window.formatDate(a.publishedAt) + '</span>' +
            '<span>· ' + escapeHtml(a.author || 'Tim Ternak Pintar') + '</span>' +
          '</div>' +
          '<h3>' + escapeHtml(a.title) + '</h3>' +
          '<p>' + escapeHtml(excerpt) + '</p>' +
          '<a href="#" class="article-link" data-article-id="' + a.id + '">Baca selengkapnya ' +
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M12 5l7 7-7 7"/></svg>' +
          '</a>' +
        '</div>' +
      '</article>';
    }).join('');

    // re-observe new reveals
    grid.querySelectorAll('.reveal').forEach(function (el) {
      if ('IntersectionObserver' in window) {
        const io2 = new IntersectionObserver(function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) { entry.target.classList.add('in'); io2.unobserve(entry.target); }
          });
        }, { threshold: 0.1 });
        io2.observe(el);
      } else { el.classList.add('in'); }
    });

    // bind click
    grid.querySelectorAll('.article-link').forEach(function (link) {
      link.addEventListener('click', function (e) {
        e.preventDefault();
        openArticle(link.getAttribute('data-article-id'));
      });
    });
  }

  function openArticle(id) {
    const article = Storage.find(Storage.KEYS.articles, id);
    if (!article) { window.showToast('Artikel tidak ditemukan.', 'error'); return; }
    const modal = document.getElementById('articleModal');
    const body = document.getElementById('articleModalBody');
    const title = document.getElementById('articleModalTitle');
    title.textContent = article.title;
    const paragraphs = (article.content || '').split(/\n\n+/);
    body.innerHTML =
      '<div class="article-meta" style="margin-bottom: 12px; color: var(--color-text-muted); font-size: 0.86rem;">' +
        '<span>' + window.formatDate(article.publishedAt) + '</span>' +
        '<span>· ' + escapeHtml(article.author || 'Tim Ternak Pintar') + '</span>' +
        '<span class="badge plain" style="margin-left: auto;">' + escapeHtml(article.category) + '</span>' +
      '</div>' +
      '<p style="font-weight:600;font-size:1.02rem;margin-bottom:16px;color:var(--color-text);">' + escapeHtml(article.excerpt || '') + '</p>' +
      paragraphs.map(function (p) { return '<p style="margin-bottom:14px;color:var(--color-text);line-height:1.7;">' + escapeHtml(p).replace(/\n/g, '<br>') + '</p>'; }).join('');
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  function closeArticleModal() {
    const modal = document.getElementById('articleModal');
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  const articleModalClose = document.getElementById('articleModalClose');
  const articleModal = document.getElementById('articleModal');
  if (articleModalClose) articleModalClose.addEventListener('click', closeArticleModal);
  if (articleModal) {
    articleModal.addEventListener('click', function (e) { if (e.target === articleModal) closeArticleModal(); });
  }
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && articleModal && articleModal.classList.contains('open')) closeArticleModal();
  });

  /* ---------- "Lihat Semua" link ---------- */
  const seeAll = document.getElementById('seeAllArticles');
  if (seeAll) {
    seeAll.addEventListener('click', function (e) {
      e.preventDefault();
      window.showToast('Untuk mengelola artikel, masuk ke dashboard.', 'info');
      setTimeout(function () { window.location.href = 'login.html'; }, 900);
    });
  }

  /* ---------- Escape helper ---------- */
  function escapeHtml(s) {
    if (s == null) return '';
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* ---------- Init ---------- */
  document.addEventListener('DOMContentLoaded', function () {
    Storage.ensureSeed();
    renderArticles();
  });
})();
