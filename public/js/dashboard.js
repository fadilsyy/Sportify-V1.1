document.addEventListener('DOMContentLoaded', async () => {
  const currentUser = ApiClient.getUser();
  const navUserEl = document.getElementById('nav-user-name');
  if (currentUser && navUserEl) {
    navUserEl.textContent = currentUser.nama_pengguna;
  }

  const TIPE_BADGES = {
    IN: { badge: 'sp-badge-up', label: 'Barang Masuk' },
    OUT: { badge: 'sp-badge-down', label: 'Barang Keluar' },
    PINJAM: { badge: 'sp-badge-warn', label: 'Dipinjam' },
    KEMBALI: { badge: 'sp-badge-sea', label: 'Dikembalikan' },
    CREATE: { badge: 'sp-badge-primary', label: 'Barang Baru' },
    UPDATE: { badge: 'sp-badge-neutral', label: 'Data Diubah' },
    STATUS: { badge: 'sp-badge-neutral', label: 'Kondisi Diubah' }
  };

  function setPanelStatus(panelId, countId, count, activeBorderClass, activeBadgeClass) {
    const panel = document.getElementById(panelId);
    const countEl = document.getElementById(countId);
    if (countEl) {
      countEl.textContent = String(count);
      countEl.className = `sp-badge ${count > 0 ? activeBadgeClass : 'sp-badge-neutral'} kpi-num shrink-0`;
    }
    if (panel) {
      panel.classList.remove('border-t-sp-line', 'border-t-sp-warn', 'border-t-sp-down');
      panel.classList.add(count > 0 ? activeBorderClass : 'border-t-sp-line');
    }
  }

  function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function formatWaktuWIB(isoString) {
    if (!isoString) return '-';
    return new Intl.DateTimeFormat('id-ID', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit'
    }).format(new Date(isoString));
  }

  function animateCount(el, targetValue) {
    if (!el) return;
    const finalVal = Number(targetValue) || 0;
    const prefersReduced =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced || finalVal <= 0) {
      el.textContent = String(finalVal);
      return;
    }

    const duration = 420;
    const startTime = performance.now();

    function step(now) {
      const progress = Math.min((now - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = String(Math.round(finalVal * eased));
      if (progress < 1) {
        requestAnimationFrame(step);
      } else {
        el.textContent = String(finalVal);
      }
    }

    requestAnimationFrame(step);
  }

  function renderErrorFallback(message) {
    const safeMsg = escapeHtml(message || 'Gagal memuat data dashboard.');
    const errorCardHtml = `<p class="text-sp-down bg-sp-down-soft rounded-field p-3 text-center">${safeMsg}</p>`;

    ['kpi-total-jenis', 'kpi-total-aset', 'kpi-total-tersedia', 'kpi-total-dipinjam', 'kpi-unit-baik'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.textContent = '-';
    });
    const subEl = document.getElementById('kpi-kategori-sub');
    if (subEl) subEl.textContent = 'Data tidak tersedia';
    const sesiEl = document.getElementById('kpi-sesi-pinjam');
    if (sesiEl) sesiEl.textContent = 'Data tidak tersedia';

    ['list-peminjaman-aktif', 'list-stok-menipis', 'list-kondisi-perhatian'].forEach((id) => {
      const container = document.getElementById(id);
      if (container) container.innerHTML = errorCardHtml;
    });

    const logsTbody = document.getElementById('dashboard-recent-logs');
    if (logsTbody) {
      logsTbody.innerHTML = `<tr><td colspan="5" class="py-6 px-4 text-center text-sp-down font-medium">${safeMsg} Muat ulang halaman untuk mencoba kembali.</td></tr>`;
    }
  }

  try {
    const res = await ApiClient.request('/api/dashboard/summary');
    const { kpi, watchlist, recent_movements } = res.data;

    // Render KPI dengan animasi count-up (nilai akhir tetap akurat)
    animateCount(document.getElementById('kpi-total-jenis'), kpi.total_jenis);
    document.getElementById('kpi-kategori-sub').textContent = `${kpi.jenis_sport} Sport • ${kpi.jenis_nonsport} Non-Sport`;
    animateCount(document.getElementById('kpi-total-aset'), kpi.total_unit_aset);
    animateCount(document.getElementById('kpi-total-tersedia'), kpi.total_unit_tersedia);
    animateCount(document.getElementById('kpi-total-dipinjam'), kpi.total_unit_dipinjam);
    document.getElementById('kpi-sesi-pinjam').textContent = `${kpi.total_sesi_pinjam_aktif} sesi peminjaman aktif`;
    animateCount(document.getElementById('kpi-unit-baik'), kpi.total_unit_baik);
    document.getElementById('kpi-unit-cukup').textContent = kpi.total_unit_cukup;
    document.getElementById('kpi-unit-rusak').textContent = kpi.total_unit_rusak;

    // Watchlist 1: Peminjaman Aktif
    const pinjamContainer = document.getElementById('list-peminjaman-aktif');
    setPanelStatus('panel-peminjaman-aktif', 'count-peminjaman-aktif', watchlist.peminjaman_aktif.length, 'border-t-sp-warn', 'sp-badge-warn');
    if (!watchlist.peminjaman_aktif.length) {
      pinjamContainer.innerHTML =
        '<p class="text-sp-muted py-5 px-2 text-center">Tidak ada unit yang sedang dipinjam. Peminjaman baru dapat dicatat di halaman Data Inventaris.</p>';
    } else {
      pinjamContainer.innerHTML = watchlist.peminjaman_aktif
        .slice(0, 5)
        .map(
          (t) => `
            <div class="py-2.5 flex items-center justify-between gap-2">
              <div class="min-w-0">
                <p class="font-bold text-sp-text truncate">${escapeHtml(t.peminjam)}</p>
                <p class="text-sp-faint truncate">${escapeHtml(t.barang?.nama_barang || 'Barang')} &bull; ${formatWaktuWIB(t.borrowed_at)}</p>
              </div>
              <span class="sp-badge sp-badge-warn shrink-0 kpi-num">
                ${t.jumlah} ${escapeHtml(t.barang?.satuan || 'unit')}
              </span>
            </div>
          `
        )
        .join('');
    }

    // Watchlist 2: Stok Menipis
    const menipisContainer = document.getElementById('list-stok-menipis');
    setPanelStatus('panel-stok-menipis', 'count-stok-menipis', watchlist.stok_menipis.length, 'border-t-sp-warn', 'sp-badge-warn');
    if (!watchlist.stok_menipis.length) {
      menipisContainer.innerHTML =
        '<p class="text-sp-muted py-5 px-2 text-center">Semua stok tersedia di rak aman (&gt; 2 unit).</p>';
    } else {
      menipisContainer.innerHTML = watchlist.stok_menipis
        .slice(0, 5)
        .map(
          (b) => `
            <div class="py-2.5 flex items-center justify-between gap-2">
              <div class="min-w-0">
                <p class="font-bold text-sp-text truncate">${escapeHtml(b.nama_barang)}</p>
                <p class="text-sp-faint font-mono truncate">${escapeHtml(b.kode_barang)} &bull; Dipinjam: ${b.stok_dipinjam}</p>
              </div>
              <span class="sp-badge shrink-0 kpi-num ${
                b.stok_tersedia === 0
                  ? 'sp-badge-down'
                  : 'sp-badge-warn'
              }">
                Sisa ${b.stok_tersedia} ${escapeHtml(b.satuan)}
              </span>
            </div>
          `
        )
        .join('');
    }

    // Watchlist 3: Kondisi Rusak / Cukup
    const kondisiContainer = document.getElementById('list-kondisi-perhatian');
    setPanelStatus('panel-kondisi-perhatian', 'count-kondisi-perhatian', watchlist.kondisi_perlu_perhatian.length, 'border-t-sp-down', 'sp-badge-down');
    if (!watchlist.kondisi_perlu_perhatian.length) {
      kondisiContainer.innerHTML =
        '<p class="text-sp-muted py-5 px-2 text-center">Seluruh unit aset dalam kondisi Baik.</p>';
    } else {
      kondisiContainer.innerHTML = watchlist.kondisi_perlu_perhatian
        .slice(0, 5)
        .map(
          (b) => `
            <div class="py-2.5 flex items-center justify-between gap-2">
              <div class="min-w-0">
                <p class="font-bold text-sp-text truncate">${escapeHtml(b.nama_barang)}</p>
                <p class="text-sp-faint font-mono truncate">${escapeHtml(b.kode_barang)}</p>
              </div>
              <div class="flex gap-1 shrink-0 kpi-num">
                ${b.stok_rusak > 0 ? `<span class="sp-badge sp-badge-down">${b.stok_rusak} Rusak</span>` : ''}
                ${b.stok_cukup > 0 ? `<span class="sp-badge sp-badge-warn">${b.stok_cukup} Cukup</span>` : ''}
              </div>
            </div>
          `
        )
        .join('');
    }

    // Recent Audit Logs
    const logsTbody = document.getElementById('dashboard-recent-logs');
    if (!recent_movements.length) {
      logsTbody.innerHTML =
        '<tr><td colspan="5" class="py-8 px-4 text-center text-sp-muted">Belum ada aktivitas tercatat. Catat barang masuk atau peminjaman melalui Data Inventaris.</td></tr>';
    } else {
      logsTbody.innerHTML = recent_movements
        .map((row, rowIndex) => {
          const style = TIPE_BADGES[row.tipe] || { badge: 'sp-badge-neutral', label: row.tipe };
          return `
            <tr class="sp-row-in sp-row" style="animation-delay: ${Math.min(rowIndex, 12) * 25}ms;">
              <td class="text-sp-muted whitespace-nowrap">${formatWaktuWIB(row.created_at)}</td>
              <td class="whitespace-nowrap">
                <span class="sp-badge ${style.badge}">${escapeHtml(style.label)}</span>
              </td>
              <td class="font-semibold text-sp-text whitespace-nowrap">
                ${escapeHtml(row.barang?.nama_barang || '-')}
              </td>
              <td class="text-sp-text">${escapeHtml(row.keterangan || '-')}</td>
              <td class="text-sp-muted whitespace-nowrap">${escapeHtml(row.petugas?.nama_pengguna || 'Sistem')}</td>
            </tr>
          `;
        })
        .join('');
    }
  } catch (err) {
    console.error('Gagal memuat dashboard:', err);
    renderErrorFallback(err.message || 'Gagal memuat data dashboard.');
  }
});
