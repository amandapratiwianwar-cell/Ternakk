/* ============================================================
   TERNAK PINTAR — storage.js
   Data layer: localStorage wrapper + sample data + reusable CRUD
   Designed so it can later be swapped for a REST API backend.
   ============================================================ */

const Storage = (function () {
  const PREFIX = 'ternakpintar_';
  const VERSION = '2.0.0';
  const VERSION_KEY = PREFIX + 'version';
  const KEYS = {
    auth: PREFIX + 'auth',
    user: PREFIX + 'user',
    periods: PREFIX + 'periods',
    daily: PREFIX + 'daily',
    weigh: PREFIX + 'weigh',
    receipt: PREFIX + 'receipt',
    harvest: PREFIX + 'harvest',
    active: PREFIX + 'active',
    articles: PREFIX + 'articles',
    settings: PREFIX + 'settings'
  };

  /* ---------- Low-level helpers ---------- */
  function read(key) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      console.warn('[Storage] Gagal membaca key', key, e);
      return null;
    }
  }

  function write(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      console.error('[Storage] Gagal menulis key', key, e);
      return false;
    }
  }

  function remove(key) {
    localStorage.removeItem(key);
  }

  function uid(prefix) {
    return (prefix || 'id') + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  /* ---------- Generic collection CRUD ---------- */
  function getAll(key) {
    return read(key) || [];
  }

  function getById(key, id) {
    const items = getAll(key);
    return items.find(i => i.id === id) || null;
  }

  function insert(key, item) {
    const items = getAll(key);
    const now = new Date().toISOString();
    const record = Object.assign({ id: uid('rec'), createdAt: now, updatedAt: now }, item);
    items.push(record);
    write(key, items);
    return record;
  }

  function update(key, id, patch) {
    const items = getAll(key);
    const idx = items.findIndex(i => i.id === id);
    if (idx === -1) return null;
    items[idx] = Object.assign({}, items[idx], patch, { updatedAt: new Date().toISOString() });
    write(key, items);
    return items[idx];
  }

  function removeRecord(key, id) {
    const items = getAll(key);
    const next = items.filter(i => i.id !== id);
    write(key, next);
    return items.length !== next.length;
  }

  /* ---------- Sample data (ayam broiler) ---------- */
  function sampleBroiler() {
    const iso = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    const dayAt = (start, n) => { const d = new Date(start + 'T00:00:00'); d.setDate(d.getDate() + n); return iso(d); };
    const ago = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return iso(d); };
    const abwAt = (a) => Math.round(42 + 0.8 * a * a + 14 * a);
    const out = { periods: [], daily: [], weigh: [], receipt: [], harvest: [] };
    const build = (id, name, code, doc, startDate, days, finished) => {
      out.periods.push({ id: id, name: name, code: code, farmer: 'Pak Darto', location: 'Bandung, Jawa Barat', startDate: startDate, doc: doc, status: finished ? 'Selesai' : 'Aktif' });
      let pop = doc;
      for (let a = 1; a <= days; a++) {
        const dead = a <= 7 ? (a % 2 ? 3 : 2) : (a % 3 === 0 ? 2 : 1), culled = a % 6 === 0 ? 1 : 0;
        pop -= dead + culled;
        const feedKg = pop * (0.01 + 0.0042 * a);
        out.daily.push({ id: id + '_d' + a, periodId: id, date: dayAt(startDate, a - 1), dead: dead, culled: culled, feedSak: Math.round(feedKg / 50 * 2) / 2, feedType: a <= 10 ? 'Pre-Starter' : a <= 24 ? 'Starter' : 'Finisher', notes: '' });
        if (a % 7 === 0) out.weigh.push({ id: id + '_w' + a, periodId: id, date: dayAt(startDate, a - 1), age: a, abw: abwAt(a) });
      }
      const sak = (n) => Math.round(n);
      const totalSak = out.daily.filter((x) => x.periodId === id).reduce((s, x) => s + x.feedSak, 0);
      out.receipt.push({ id: id + '_r1', periodId: id, kind: 'pakan', date: startDate, sj: 'SJ-' + code + '-001', item: 'BR-1 Pre-Starter/Starter', qty: sak(totalSak * 0.55), unit: 'sak', notes: 'Pengiriman awal' });
      out.receipt.push({ id: id + '_r2', periodId: id, kind: 'pakan', date: dayAt(startDate, 13), sj: 'SJ-' + code + '-002', item: 'BR-2 Finisher', qty: sak(totalSak * 0.5), unit: 'sak', notes: '' });
      out.receipt.push({ id: id + '_o1', periodId: id, kind: 'ovk', date: startDate, sj: 'SJ-' + code + '-OVK1', item: 'Vitamin & elektrolit', qty: 10, unit: 'botol', notes: '' });
      out.receipt.push({ id: id + '_o2', periodId: id, kind: 'ovk', date: dayAt(startDate, 3), sj: 'SJ-' + code + '-OVK2', item: 'Vaksin ND-IB', qty: 5, unit: 'botol', notes: '' });
      if (finished) {
        const h1 = Math.round(pop * 0.6), h2 = pop - h1, abwKg = abwAt(days) / 1000;
        out.harvest.push({ id: id + '_h1', periodId: id, date: dayAt(startDate, days - 1), btpa: 'BTPA-0101', buyer: 'RPA Maju Jaya', heads: h1, kg: Math.round(h1 * abwKg * 10) / 10, notes: '' });
        out.harvest.push({ id: id + '_h2', periodId: id, date: dayAt(startDate, days), btpa: 'BTPA-0102', buyer: 'RPA Sentosa', heads: h2, kg: Math.round(h2 * abwKg * 10) / 10, notes: '' });
      }
    };
    build('per_demo0', 'Periode 1', 'K-01', 4500, ago(70), 35, true);
    build('per_demo1', 'Periode 2', 'K-01', 5000, ago(23), 24, false);
    return out;
  }

  function sampleArticles() {
    const today = new Date();
    const iso = (d) => d.toISOString().slice(0, 10);
    const daysAgo = (n) => { const d = new Date(today); d.setDate(d.getDate() - n); return iso(d); };
    return [
      {
        id: 'AR-001', title: 'Mengenal FCR dan IP: Ukuran Keberhasilan Ayam Broiler',
        category: 'Manajemen', author: 'Tim Ternak Pintar', publishedAt: daysAgo(3), status: 'published',
        thumbnail: 'green',
        excerpt: 'FCR dan IP adalah dua angka utama untuk menilai hasil satu periode pemeliharaan ayam broiler. Pelajari cara menghitung dan memperbaikinya.',
        content: 'FCR (Feed Conversion Ratio) adalah pakan terpakai dibagi total kg ayam yang dipanen. Semakin kecil FCR, semakin efisien pakan.\n\nIP (Indeks Performa) = (100 - deplesi%) x ABW (kg) / (FCR x umur panen) x 100. Semakin tinggi IP, semakin baik performa kandang.\n\nCara memperbaiki:\n- Timbang ABW rutin tiap minggu\n- Jaga kualitas dan penyimpanan pakan\n- Tekan deplesi lewat vaksinasi dan sanitasi kandang',
        createdAt: daysAgo(3), updatedAt: daysAgo(3)
      },
      {
        id: 'AR-002', title: 'Pentingnya Vaksinasi Routine pada Ternak Ayam',
        category: 'Kesehatan', author: 'drh. Budi Santoso', publishedAt: daysAgo(8), status: 'published',
        thumbnail: 'orange',
        excerpt: 'Vaksinasi merupakan langkah pencegahan penyakit yang krusial dalam beternak ayam. Artikel ini membahas jadwal dan jenis vaksin yang dianjurkan.',
        content: 'Vaksinasi merupakan langkah pencegahan penyakit yang krusial dalam beternak ayam. Penyakit seperti Newcastle Disease (ND) dan Gumboro dapat menyebabkan kematian massal dan kerugian ekonomi yang besar.\n\nJadwal Vaksinasi yang Dianjurkan:\n- Hari ke-4: Vaksin ND (tetes mata)\n- Hari ke-8: Vaksin Gumboro (air minum)\n- Hari ke-14: Vaksin ND (ulangan)\n- Hari ke-21: Vaksin Gumboro (ulangan)\n- Minggu ke-6: Vaksin ND Killed\n\nTips Pelaksanaan Vaksinasi:\n1. Gunakan vaksin yang masih aktif (perhatikan tanggal kadaluarsa)\n2. Hindari vaksinasi saat ayam stres atau sakit\n3. Berikan multivitamin sebelum dan sesudah vaksinasi\n4. Catat setiap vaksinasi pada sistem pencatatan ternak\n\nVaksinasi rutin yang konsisten akan menjaga kesehatan dan produktivitas ternak ayam Anda.',
        createdAt: daysAgo(8), updatedAt: daysAgo(8)
      },
      {
        id: 'AR-003', title: 'Mengatur Brooding Anak Ayam (DOC) di Minggu Pertama',
        category: 'Manajemen', author: 'Tim Ternak Pintar', publishedAt: daysAgo(15), status: 'published',
        thumbnail: 'sage',
        excerpt: 'Minggu pertama menentukan performa sepanjang periode. Suhu, pakan, dan air minum perlu dijaga sejak DOC datang.',
        content: 'Minggu pertama adalah fase paling kritis pada ayam broiler.\n\nPoin utama:\n- Panaskan kandang sebelum DOC datang (sekitar 32-34 derajat Celsius di bawah brooder)\n- Beri air minum hangat dengan vitamin saat chick-in\n- Amati penyebaran ayam: berkumpul berarti kedinginan, menjauh berarti kepanasan\n- Catat ayam mati dan afkir setiap hari untuk memantau deplesi',
        createdAt: daysAgo(15), updatedAt: daysAgo(15)
      },
      {
        id: 'AR-004', title: 'Tips Mencatat Keuangan Peternakan agar Tidak Bocor',
        category: 'Manajemen', author: 'Tim Ternak Pintar', publishedAt: daysAgo(22), status: 'published',
        thumbnail: 'green',
        excerpt: 'Banyak peternak gagal karena tidak punya pencatatan keuangan yang rapi. Simak tips mencatat keuangan peternakan dengan benar.',
        content: 'Banyak peternak gagal bukan karena tidak pandai beternak, melainkan karena tidak punya pencatatan keuangan yang rapi. Tanpa pencatatan yang baik, sulit mengetahui apakah peternakan benar-benar untung atau rugi.\n\nTips Mencatat Keuangan Peternakan:\n\n1. Pisahkan Keuangan Pribadi dan Usaha\nGunakan rekening terpisah untuk usaha peternakan agar tidak bercampur dengan kebutuhan pribadi.\n\n2. Catat Setiap Transaksi\nKecil atau besar, setiap transaksi harus dicatat. Termasuk pembelian pakan, obat, upah pekerja, hingga pembelian satu sak pakan.\n\n3. Kategorikan dengan Rapi\nKelompokkan pengeluaran: pembelian ternak, pakan, medis, operasional, dan lainnya. Begitu juga pemasukan dari penjualan ayam hasil panen.\n\n4. Rutin Evaluasi\nLakukan evaluasi minimal bulanan. Bandingkan pemasukan dan pengeluaran untuk melihat profitabilitas.\n\n5. Gunakan Sistem Digital\nSistem seperti Ternak Pintar memudahkan pencatatan dan analisis keuangan secara real-time, kapan pun dibutuhkan.\n\nDengan pencatatan yang baik, Anda dapat membuat keputusan bisnis yang lebih tepat dan mengembangkan usaha peternakan dengan lebih optimistik.',
        createdAt: daysAgo(22), updatedAt: daysAgo(22)
      }
    ];
  }

  function defaultSettings() {
    return {
      farmName: 'Kandang Ayam Maju Bersama',
      ownerName: 'Pak Darto',
      email: 'pakdarto@ternakpintar.id',
      phone: '0812-3456-7890',
      address: 'Jl. Raya Peternakan No. 12, Bandung, Jawa Barat',
      currency: 'IDR',
      theme: 'light',
      autoBackup: true
    };
  }

  /* ---------- Initialize ---------- */
  function ensureSeed() {
    const currentVersion = read(VERSION_KEY);
    if (currentVersion === VERSION) return false;

    if (!read(KEYS.periods)) {
      const d = sampleBroiler();
      ['periods', 'daily', 'weigh', 'receipt', 'harvest'].forEach(k => write(KEYS[k], d[k]));
      write(KEYS.active, 'per_demo1');
    }
    // Migrasi: ganti artikel contoh lama (multi-ternak) dengan artikel ayam
    if (currentVersion !== VERSION) write(KEYS.articles, sampleArticles());
    if (!read(KEYS.settings)) write(KEYS.settings, defaultSettings());

    write(VERSION_KEY, VERSION);
    return true;
  }

  function resetAll() {
    Object.values(KEYS).forEach(k => remove(k));
    remove(VERSION_KEY);
    ensureSeed();
  }

  /* ---------- Public API ---------- */
  return {
    KEYS,
    uid,
    ensureSeed,
    resetAll,
    get: getAll,
    find: getById,
    insert,
    update,
    remove: removeRecord,
    read,
    write,
    defaultSettings
  };
})();
