document.addEventListener('DOMContentLoaded', () => {
  const currentUser = ApiClient.getUser();
  const navUserEl = document.getElementById('nav-user-name');
  if (currentUser && navUserEl) {
    navUserEl.textContent = currentUser.nama_pengguna;
  }

  const TIPE_STYLES = {
    IN: {
      label: 'Barang Masuk',
      badge: 'sp-badge-neutral',
      qtyClass: 'text-sp-text',
      prefix: '+'
    },
    OUT: {
      label: 'Barang Keluar',
      badge: 'sp-badge-down',
      qtyClass: 'text-sp-down',
      prefix: '-'
    },
    PINJAM: {
      label: 'Dipinjam',
      badge: 'sp-badge-warn',
      qtyClass: 'text-sp-warn',
      prefix: ''
    },
    KEMBALI: {
      label: 'Dikembalikan',
      badge: 'sp-badge-neutral',
      qtyClass: 'text-sp-text',
      prefix: '+'
    },
    CREATE: {
      label: 'Barang Baru',
      badge: 'sp-badge-neutral',
      qtyClass: 'text-sp-text',
      prefix: ''
    },
    UPDATE: {
      label: 'Data Diubah',
      badge: 'sp-badge-neutral',
      qtyClass: 'text-sp-muted',
      prefix: 'Δ '
    },
    STATUS: {
      label: 'Kondisi Diubah',
      badge: 'sp-badge-neutral',
      qtyClass: 'text-sp-muted',
      prefix: ''
    }
  };

  function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function formatTanggalWIB(isoString) {
    if (!isoString) return '-';
    return new Intl.DateTimeFormat('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(new Date(isoString));
  }

  const searchInput = document.getElementById('riwayat-search');
  const tipeSelect = document.getElementById('riwayat-tipe');
  const startInput = document.getElementById('riwayat-start');
  const endInput = document.getElementById('riwayat-end');
  const tableBody = document.getElementById('riwayat-table-body');

  const filterMenuContainer = document.getElementById('filter-menu-container');
  const btnFilter = document.getElementById('btn-filter');
  const filterTypePopup = document.getElementById('filter-type-popup');
  const activeFiltersRow = document.getElementById('active-filters-row');
  const activeFilterChipsEl = document.getElementById('active-filter-chips');
  const btnClearAllFilters = document.getElementById('btn-clear-all-filters');
  const chipTanggalEl = document.getElementById('chip-riwayat-tanggal');
  const dateErrorEl = document.getElementById('riwayat-date-error');
  const btnSortDirection = document.getElementById('btn-sort-direction');
  const iconSortDirection = document.getElementById('icon-sort-direction');
  const labelSortDirection = document.getElementById('label-sort-direction');

  let cachedRows = [];
  let sortDirection = 'desc';

  function updateSortButtonUI() {
    const isDesc = sortDirection === 'desc';
    if (labelSortDirection) {
      labelSortDirection.textContent = isDesc ? 'Turun' : 'Naik';
    }
    if (iconSortDirection) {
      iconSortDirection.classList.toggle('rotate-180', isDesc);
    }
    if (btnSortDirection) {
      btnSortDirection.setAttribute(
        'aria-label',
        isDesc
          ? 'Urutan Waktu turun (terbaru dulu). Klik untuk mengubah arah urutan'
          : 'Urutan Waktu naik (terlama dulu). Klik untuk mengubah arah urutan'
      );
    }
  }

  const activeChipState = {
    tipe: false,
    tanggal: false
  };

  function syncFilterChipsUI() {
    if (activeFilterChipsEl) {
      ['tipe', 'tanggal'].forEach((type) => {
        const chipEl = activeFilterChipsEl.querySelector(`[data-chip-type="${type}"]`);
        if (chipEl) {
          chipEl.classList.toggle('hidden', !activeChipState[type]);
        }
      });
    }

    if (activeFiltersRow) {
      const hasAny = activeChipState.tipe || activeChipState.tanggal;
      activeFiltersRow.classList.toggle('hidden', !hasAny);
      activeFiltersRow.classList.toggle('flex', hasAny);
    }

    if (filterTypePopup) {
      filterTypePopup.querySelectorAll('.filter-type-option').forEach((opt) => {
        const type = opt.getAttribute('data-filter-type');
        const indicator = opt.querySelector('[data-active-indicator]');
        if (indicator) {
          indicator.classList.toggle('hidden', !activeChipState[type]);
        }
      });
    }
  }

  function validateDateRange() {
    const startVal = startInput.value;
    const endVal = endInput.value;
    const invalid = Boolean(startVal && endVal && startVal > endVal);

    if (dateErrorEl) {
      dateErrorEl.textContent = invalid ? 'Tanggal awal tidak boleh lebih besar dari tanggal akhir.' : '';
      dateErrorEl.classList.toggle('hidden', !invalid);
    }
    if (chipTanggalEl) {
      chipTanggalEl.classList.toggle('border', invalid);
      chipTanggalEl.classList.toggle('border-sp-down', invalid);
      chipTanggalEl.classList.toggle('bg-sp-down-soft', invalid);
    }
    return !invalid;
  }

  function setFilterPopupOpen(open) {
    if (!filterTypePopup || !btnFilter) return;
    filterTypePopup.classList.toggle('hidden', !open);
    btnFilter.setAttribute('aria-expanded', String(open));
  }

  const urlParams = new URLSearchParams(window.location.search);
  if (urlParams.get('tipe')) {
    tipeSelect.value = urlParams.get('tipe').toUpperCase();
    activeChipState.tipe = true;
  }
  syncFilterChipsUI();

  let debounceTimer = null;

  function renderTableSkeleton() {
    const row = `
      <tr>
        <td class="py-4 px-4"><div class="h-4 w-28 sp-skeleton"></div></td>
        <td class="py-4 px-4"><div class="h-5 w-16 rounded-full sp-skeleton"></div></td>
        <td class="py-4 px-4"><div class="h-4 w-36 sp-skeleton"></div></td>
        <td class="py-4 px-4"><div class="h-4 w-14 ml-auto sp-skeleton"></div></td>
        <td class="py-4 px-4"><div class="h-4 w-20 ml-auto sp-skeleton"></div></td>
        <td class="py-4 px-4"><div class="h-4 w-44 sp-skeleton"></div></td>
        <td class="py-4 px-4"><div class="h-4 w-20 sp-skeleton"></div></td>
      </tr>
    `;
    tableBody.innerHTML = row + row + row;
  }

  function renderRiwayatRows(rows) {
    if (!rows.length) {
      tableBody.innerHTML = `
        <tr>
          <td colspan="7" class="py-10 px-4 text-center text-sp-muted">
            Tidak ada log aktivitas inventaris yang sesuai filter saat ini. Coba reset filter atau lakukan mutasi di Data Inventaris.
          </td>
        </tr>
      `;
      return;
    }

    const sortedRows = [...rows].sort((a, b) => {
      const timeA = a.created_at ? new Date(a.created_at).getTime() : 0;
      const timeB = b.created_at ? new Date(b.created_at).getTime() : 0;
      return sortDirection === 'asc' ? timeA - timeB : timeB - timeA;
    });

    tableBody.innerHTML = sortedRows
      .map((row, rowIndex) => {
        const style = TIPE_STYLES[row.tipe] || {
          label: row.tipe,
          badge: 'sp-badge-neutral',
          qtyClass: 'text-sp-text',
          prefix: ''
        };

        const kodeBarang = row.barang ? row.barang.kode_barang : '-';
        const namaBarang = row.barang ? row.barang.nama_barang : 'Barang';
        const satuan = row.barang ? row.barang.satuan : 'unit';
        const petugas = row.petugas ? row.petugas.nama_pengguna : 'Sistem';

        const qtyCell =
          row.tipe === 'STATUS' || (row.tipe === 'UPDATE' && row.jumlah === 0)
            ? `<span class="text-xs text-sp-faint">-</span>`
            : `<span class="font-bold ${style.qtyClass}">${style.prefix}${row.jumlah}</span> <span class="text-xs text-sp-muted">${escapeHtml(satuan)}</span>`;

        return `
          <tr class="sp-row-in sp-row" style="animation-delay: ${Math.min(rowIndex, 12) * 25}ms;">
            <td class="text-xs text-sp-muted whitespace-nowrap">
              ${formatTanggalWIB(row.created_at)}
            </td>
            <td class="whitespace-nowrap">
              <span class="sp-badge ${style.badge}">
                ${escapeHtml(style.label)}
              </span>
            </td>
            <td>
              <div class="font-semibold text-sp-text">${escapeHtml(namaBarang)}</div>
              <div class="text-xs font-mono text-sp-faint">${escapeHtml(kodeBarang)}</div>
            </td>
            <td class="text-right whitespace-nowrap kpi-num">
              ${qtyCell}
            </td>
            <td class="text-right text-xs text-sp-muted whitespace-nowrap kpi-num">
              ${row.stok_sebelum} &rarr; <strong class="text-sp-text">${row.stok_sesudah}</strong>
            </td>
            <td class="text-xs text-sp-text max-w-sm">
              ${escapeHtml(row.keterangan || '-')}
            </td>
            <td class="text-xs font-medium text-sp-muted whitespace-nowrap">
              ${escapeHtml(petugas)}
            </td>
          </tr>
        `;
      })
      .join('');
  }

  async function loadRiwayatLengkap() {
    if (!validateDateRange()) return;
    renderTableSkeleton();
    const params = new URLSearchParams();
    if (searchInput.value.trim()) params.append('search', searchInput.value.trim());
    if (tipeSelect.value) params.append('tipe', tipeSelect.value);
    if (startInput.value) params.append('startDate', startInput.value);
    if (endInput.value) params.append('endDate', endInput.value);

    const query = params.toString() ? `?${params.toString()}` : '';

    try {
      const res = await ApiClient.request(`/api/stok/riwayat${query}`);
      cachedRows = res.data || [];
      const meta = res.meta || {
        total_transaksi: 0,
        total_unit_masuk: 0,
        total_unit_keluar: 0,
        total_unit_pinjam: 0
      };

      animateCount(document.getElementById('stat-total-trx'), meta.total_transaksi);
      animateCount(document.getElementById('stat-total-in'), meta.total_unit_masuk, { prefix: '+' });
      animateCount(document.getElementById('stat-total-out'), meta.total_unit_keluar, { prefix: '-' });
      animateCount(document.getElementById('stat-total-pinjam'), meta.total_unit_pinjam || 0);

      renderRiwayatRows(cachedRows);
    } catch (err) {
      cachedRows = [];
      tableBody.innerHTML = `
        <tr>
          <td colspan="7" class="py-8 px-4 text-center text-sp-down font-medium">${escapeHtml(err.message)}</td>
        </tr>
      `;
    }
  }

  searchInput.addEventListener('input', () => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(loadRiwayatLengkap, 300);
  });

  tipeSelect.addEventListener('change', loadRiwayatLengkap);

  [startInput, endInput].forEach((el) => {
    el.addEventListener('change', () => {
      if (validateDateRange()) {
        loadRiwayatLengkap();
      }
    });
  });

  if (btnFilter) {
    btnFilter.addEventListener('click', (e) => {
      e.stopPropagation();
      const isOpen = filterTypePopup && !filterTypePopup.classList.contains('hidden');
      setFilterPopupOpen(!isOpen);
    });
  }

  if (filterTypePopup) {
    filterTypePopup.querySelectorAll('.filter-type-option').forEach((opt) => {
      opt.addEventListener('click', () => {
        const type = opt.getAttribute('data-filter-type');
        if (!type) return;
        activeChipState[type] = true;
        syncFilterChipsUI();
        setFilterPopupOpen(false);
        if (type === 'tipe') tipeSelect.focus();
        if (type === 'tanggal') startInput.focus();
      });
    });
  }

  if (activeFilterChipsEl) {
    activeFilterChipsEl.querySelectorAll('[data-remove-chip]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const type = btn.getAttribute('data-remove-chip');
        if (!type) return;
        activeChipState[type] = false;
        if (type === 'tipe') {
          tipeSelect.value = '';
        } else if (type === 'tanggal') {
          startInput.value = '';
          endInput.value = '';
          validateDateRange();
        }
        syncFilterChipsUI();
        loadRiwayatLengkap();
      });
    });
  }

  if (btnClearAllFilters) {
    btnClearAllFilters.addEventListener('click', () => {
      searchInput.value = '';
      tipeSelect.value = '';
      startInput.value = '';
      endInput.value = '';
      activeChipState.tipe = false;
      activeChipState.tanggal = false;
      validateDateRange();
      syncFilterChipsUI();
      loadRiwayatLengkap();
    });
  }

  document.addEventListener('click', (e) => {
    if (filterMenuContainer && !filterMenuContainer.contains(e.target)) {
      setFilterPopupOpen(false);
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      setFilterPopupOpen(false);
    }
  });

  if (btnSortDirection) {
    btnSortDirection.addEventListener('click', () => {
      sortDirection = sortDirection === 'desc' ? 'asc' : 'desc';
      updateSortButtonUI();
      renderRiwayatRows(cachedRows);
    });
  }

  updateSortButtonUI();
  loadRiwayatLengkap();
});
