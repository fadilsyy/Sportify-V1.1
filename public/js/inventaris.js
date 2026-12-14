document.addEventListener("DOMContentLoaded", () => {
  const currentUser = ApiClient.getUser();
  const navUserEl = document.getElementById("nav-user-name");
  if (currentUser && navUserEl) {
    navUserEl.textContent = currentUser.nama_pengguna;
  }

  const CATEGORY_HINTS = {
    Sport:
      "Contoh: Bola (basket, futsal, voli, sepak bola), raket badminton, bet tenis meja, shuttlecock, net, matras senam, dan perlengkapan latihan olahraga utama.",
    "Non-Sport":
      "Contoh: Peluit, stopwatch, papan skor, pompa bola, rompi latihan, cone, dan sarana pendukung.",
  };

  const FILTER_TYPE_META = {
    nama: { label: "Nama", sortKey: "nama" },
    kategori: { label: "Kategori", sortKey: "kategori" },
    kondisi: { label: "Kondisi", sortKey: "kondisi" },
    status: { label: "Status", sortKey: "status" },
    tanggal_ditambahkan: {
      label: "Tanggal ditambahkan",
      sortKey: "ditambahkan",
    },
    tanggal_diubah: { label: "Tanggal diubah", sortKey: "diubah" },
  };

  const SORT_KEY_LABELS = {
    kode: "Kode",
    nama: "Nama",
    kategori: "Kategori",
    kondisi: "Kondisi",
    status: "Status",
    ditambahkan: "Tanggal ditambahkan",
    diubah: "Tanggal diubah",
  };

  // Elemen Tabel & Filter
  const tableBody = document.getElementById("barang-table-body");
  const toastAlert = document.getElementById("toast-alert");
  const searchInput = document.getElementById("filter-search");
  const filterMenuContainer = document.getElementById("filter-menu-container");
  const btnFilter = document.getElementById("btn-filter");
  const filterTypePopup = document.getElementById("filter-type-popup");
  const filterTypeOptions = Array.from(
    document.querySelectorAll(".filter-type-option"),
  );
  const activeFiltersRow = document.getElementById("active-filters-row");
  const activeFilterChipsEl = document.getElementById("active-filter-chips");
  const btnClearAllFilters = document.getElementById("btn-clear-all-filters");
  const btnSortDirection = document.getElementById("btn-sort-direction");
  const iconSortDirection = document.getElementById("icon-sort-direction");
  const labelSortDirection = document.getElementById("label-sort-direction");

  const paginationBar = document.getElementById("pagination-bar");
  const btnPagePrev = document.getElementById("btn-page-prev");
  const btnPageNext = document.getElementById("btn-page-next");
  const inputPageNumber = document.getElementById("input-page-number");
  const labelTotalPages = document.getElementById("label-total-pages");
  const paginationStatus = document.getElementById("pagination-status");

  // Elemen Modal 1: Tambah / Edit Barang
  const modalBarang = document.getElementById("modal-barang");
  const modalTitle = document.getElementById("modal-title");
  const modalError = document.getElementById("modal-error");
  const formBarang = document.getElementById("form-barang");
  const kategoriSelect = document.getElementById("kategori");
  const kategoriHint = document.getElementById("kategori-hint");
  const createStokWrapper = document.getElementById("create-stok-wrapper");
  const editKondisiWrapper = document.getElementById("edit-kondisi-wrapper");
  const editTotalBadge = document.getElementById("edit-total-badge");
  const editStokNote = document.getElementById("edit-stok-note");

  // Elemen Modal 2: Barang Masuk (IN)
  const modalMasuk = document.getElementById("modal-masuk");
  const formMasuk = document.getElementById("form-masuk");
  const masukError = document.getElementById("masuk-error");

  // Elemen Modal 3: Barang Keluar (OUT) dengan Checkbox Kondisi
  const modalKeluar = document.getElementById("modal-keluar");
  const formKeluar = document.getElementById("form-keluar");
  const keluarError = document.getElementById("keluar-error");
  const keluarTotalPill = document.getElementById("keluar-total-pill");
  const wrapperAlasanLainnya = document.getElementById(
    "wrapper-alasan-lainnya",
  );
  const inputAlasanLainnya = document.getElementById("keluar-alasan-lainnya");

  // Elemen Modal 4: Peminjaman & Pengembalian
  const modalPinjam = document.getElementById("modal-pinjam");
  const formPinjam = document.getElementById("form-pinjam");
  const pinjamError = document.getElementById("pinjam-error");
  const activePinjamList = document.getElementById("active-pinjam-list");

  // Elemen Modal 5: Atur Kondisi Fisik Batch
  const modalKondisi = document.getElementById("modal-kondisi");
  const formKondisi = document.getElementById("form-kondisi");
  const kondisiError = document.getElementById("kondisi-error");
  const selectKondisiDari = document.getElementById("kondisi-dari");
  const selectKondisiKe = document.getElementById("kondisi-ke");
  const inputKondisiJumlah = document.getElementById("kondisi-jumlah");
  const kondisiMaxHint = document.getElementById("kondisi-max-hint");
  const wrapperKondisiKet = document.getElementById(
    "wrapper-kondisi-keterangan",
  );
  const inputKondisiKet = document.getElementById("kondisi-keterangan");

  const ALL_MODALS = [
    modalBarang,
    modalMasuk,
    modalKeluar,
    modalPinjam,
    modalKondisi,
  ];

  let cachedItems = [];
  let activeKeluarItem = null;
  let activeKondisiItem = null;
  let debounceTimer = null;
  let lastTriggerEl = null;

  // State filter chip & urutan di memori halaman
  // Urutan elemen di array mencerminkan urutan penambahan chip (terakhir = prioritas kunci urutan)
  let activeChips = [];
  let sortDirection = "asc";

  // State pagination di memori halaman
  let currentPage = 1;
  let totalPages = 1;
  let loadRequestId = 0;

  function createDefaultChipState(type) {
    if (type === "nama") {
      return { type: "nama", dateError: "" };
    }
    if (type === "kategori") {
      return { type: "kategori", value: "", dateError: "" };
    }
    if (type === "kondisi") {
      return { type: "kondisi", values: [], dateError: "" };
    }
    if (type === "status") {
      return { type: "status", value: "", dateError: "" };
    }
    if (type === "tanggal_ditambahkan" || type === "tanggal_diubah") {
      return { type: type, from: "", to: "", dateError: "" };
    }
    return null;
  }

  function getActiveSortKey() {
    if (!activeChips.length) return "kode";
    const lastChip = activeChips[activeChips.length - 1];
    const meta = FILTER_TYPE_META[lastChip.type];
    return meta ? meta.sortKey : "kode";
  }

  function getKondisiChip() {
    return activeChips.find((c) => c.type === "kondisi") || null;
  }

  function updateSortButtonUI() {
    const activeKey = getActiveSortKey();
    const keyLabel = SORT_KEY_LABELS[activeKey] || "Kode";
    const dirLabel = sortDirection === "desc" ? "Turun" : "Naik";

    if (labelSortDirection) {
      labelSortDirection.textContent = dirLabel;
    }
    if (iconSortDirection) {
      if (sortDirection === "desc") {
        iconSortDirection.classList.add("rotate-180");
      } else {
        iconSortDirection.classList.remove("rotate-180");
      }
    }
    if (btnSortDirection) {
      btnSortDirection.setAttribute(
        "aria-label",
        `Urutan ${keyLabel} ${dirLabel.toLowerCase()}. Klik untuk mengubah arah urutan`,
      );
    }
  }

  function syncPopupMenuIndicators() {
    const activeTypes = new Set(activeChips.map((c) => c.type));
    filterTypeOptions.forEach((opt) => {
      const type = opt.getAttribute("data-filter-type");
      const indicator = opt.querySelector("[data-active-indicator]");
      const isActive = activeTypes.has(type);
      opt.setAttribute("aria-checked", isActive ? "true" : "false");
      if (indicator) {
        if (isActive) {
          indicator.classList.remove("hidden");
        } else {
          indicator.classList.add("hidden");
        }
      }
    });
  }

  function isFilterPopupOpen() {
    return Boolean(
      filterTypePopup && !filterTypePopup.classList.contains("hidden"),
    );
  }

  function openFilterPopup() {
    if (!filterTypePopup || !btnFilter) return;
    syncPopupMenuIndicators();
    filterTypePopup.classList.remove("hidden");
    btnFilter.setAttribute("aria-expanded", "true");
  }

  function closeFilterPopup({ restoreFocus = false } = {}) {
    if (!filterTypePopup || !btnFilter) return;
    filterTypePopup.classList.add("hidden");
    btnFilter.setAttribute("aria-expanded", "false");
    if (restoreFocus) {
      btnFilter.focus();
    }
  }

  function focusChipByType(type) {
    const chipEl = activeFilterChipsEl
      ? activeFilterChipsEl.querySelector(`[data-chip-type="${type}"]`)
      : null;
    if (!chipEl) return;
    const focusable = chipEl.querySelector(
      "select, input, button[data-remove-chip]",
    );
    if (focusable && typeof focusable.focus === "function") {
      focusable.focus();
    }
  }

  function validateDateChipBounds(chip) {
    if (
      !chip ||
      (chip.type !== "tanggal_ditambahkan" && chip.type !== "tanggal_diubah")
    ) {
      return true;
    }
    if (chip.from && chip.to && chip.from > chip.to) {
      chip.dateError =
        "Tanggal mulai tidak boleh lebih besar dari tanggal akhir.";
      return false;
    }
    chip.dateError = "";
    return true;
  }

  function hasAnyInvalidDateChip() {
    return activeChips.some((chip) => !validateDateChipBounds(chip));
  }

  function escapeHtml(str) {
    if (str === null || str === undefined) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function formatWaktuWIB(isoString) {
    if (!isoString) return "-";
    return new Intl.DateTimeFormat("id-ID", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(isoString));
  }

  function formatTanggalDitambahkanWIB(isoString) {
    if (!isoString) return "-";
    const parsed = new Date(isoString);
    if (Number.isNaN(parsed.getTime())) return "-";
    return new Intl.DateTimeFormat("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      timeZone: "Asia/Jakarta",
    }).format(parsed);
  }

  function showToast(message, type = "success") {
    toastAlert.textContent = message;
    toastAlert.classList.remove("hidden", "sp-toast-ok", "sp-toast-err");
    toastAlert.classList.add("sp-toast");

    if (type === "error") {
      toastAlert.classList.add("sp-toast-err");
    } else {
      toastAlert.classList.add("sp-toast-ok");
    }

    setTimeout(() => {
      toastAlert.classList.add("hidden");
    }, 4500);
  }

  function showBoxError(el, msg) {
    el.textContent = msg;
    el.classList.remove("hidden");
  }

  function hideBoxError(el) {
    el.classList.add("hidden");
    el.textContent = "";
  }

  function openModal(modalEl) {
    if (isFilterPopupOpen()) {
      closeFilterPopup({ restoreFocus: false });
    }
    lastTriggerEl = document.activeElement;
    modalEl.classList.remove("hidden");
    const closeBtn = modalEl.querySelector("[data-close-modal]");
    const firstInput = modalEl.querySelector(
      'input:not([type="hidden"]):not(:disabled), select:not(:disabled), textarea:not(:disabled)',
    );
    if (firstInput) {
      setTimeout(() => firstInput.focus(), 20);
    } else if (closeBtn) {
      setTimeout(() => closeBtn.focus(), 20);
    }
  }

  function closeModal(modalEl) {
    modalEl.classList.add("hidden");
    if (
      lastTriggerEl &&
      typeof lastTriggerEl.focus === "function" &&
      document.body.contains(lastTriggerEl)
    ) {
      lastTriggerEl.focus();
      lastTriggerEl = null;
    }
  }

  document.querySelectorAll("[data-close-modal]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetId = btn.getAttribute("data-close-modal");
      const targetEl = document.getElementById(targetId);
      if (targetEl) closeModal(targetEl);
    });
  });

  // Tutup modal dengan klik backdrop atau tombol Escape
  ALL_MODALS.forEach((modalEl) => {
    if (!modalEl) return;
    modalEl.addEventListener("click", (e) => {
      if (e.target === modalEl) {
        closeModal(modalEl);
      }
    });
  });

  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    const openModalEl = ALL_MODALS.find(
      (m) => m && !m.classList.contains("hidden"),
    );
    if (openModalEl) {
      closeModal(openModalEl);
      return;
    }
    if (isFilterPopupOpen()) {
      closeFilterPopup({ restoreFocus: true });
    }
  });

  document.addEventListener("click", (e) => {
    if (!isFilterPopupOpen()) return;
    if (filterMenuContainer && !filterMenuContainer.contains(e.target)) {
      closeFilterPopup({ restoreFocus: false });
    }
  });

  function renderChipControlsHtml(chip) {
    const label = FILTER_TYPE_META[chip.type]
      ? FILTER_TYPE_META[chip.type].label
      : chip.type;

    if (chip.type === "nama") {
      return `
        <span class="text-xs font-semibold text-sp-text">${escapeHtml(label)}</span>
      `;
    }

    if (chip.type === "kategori") {
      return `
        <label class="inline-flex items-center gap-1.5 text-xs font-semibold text-sp-text">
          <span>${escapeHtml(label)}</span>
          <select
            data-chip-input="kategori"
            aria-label="Nilai filter Kategori"
            class="sp-field w-auto min-h-[32px] px-2 py-1 text-xs font-medium"
          >
            <option value="" ${chip.value === "" ? "selected" : ""}>Semua</option>
            <option value="Sport" ${chip.value === "Sport" ? "selected" : ""}>Sport</option>
            <option value="Non-Sport" ${chip.value === "Non-Sport" ? "selected" : ""}>Non-Sport</option>
          </select>
        </label>
      `;
    }

    if (chip.type === "kondisi") {
      const hasBaik = chip.values.includes("Baik");
      const hasCukup = chip.values.includes("Cukup");
      const hasRusak = chip.values.includes("Rusak");
      return `
        <fieldset class="inline-flex flex-wrap items-center gap-2 text-xs font-medium text-sp-text">
          <legend class="sr-only">Nilai filter Kondisi</legend>
          <span class="font-semibold">${escapeHtml(label)}:</span>
          <label class="inline-flex items-center gap-1 cursor-pointer min-h-[32px] px-1">
            <input type="checkbox" data-chip-kondisi="Baik" ${hasBaik ? "checked" : ""} class="accent-[var(--sp-primary)]">
            <span>Baik</span>
          </label>
          <label class="inline-flex items-center gap-1 cursor-pointer min-h-[32px] px-1">
            <input type="checkbox" data-chip-kondisi="Cukup" ${hasCukup ? "checked" : ""} class="accent-[var(--sp-primary)]">
            <span>Cukup</span>
          </label>
          <label class="inline-flex items-center gap-1 cursor-pointer min-h-[32px] px-1">
            <input type="checkbox" data-chip-kondisi="Rusak" ${hasRusak ? "checked" : ""} class="accent-[var(--sp-primary)]">
            <span>Rusak</span>
          </label>
        </fieldset>
      `;
    }

    if (chip.type === "status") {
      return `
        <label class="inline-flex items-center gap-1.5 text-xs font-semibold text-sp-text">
          <span>${escapeHtml(label)}</span>
          <select
            data-chip-input="status"
            aria-label="Nilai filter Status"
            class="sp-field w-auto min-h-[32px] px-2 py-1 text-xs font-medium"
          >
            <option value="" ${chip.value === "" ? "selected" : ""}>Semua</option>
            <option value="TERSEDIA" ${chip.value === "TERSEDIA" ? "selected" : ""}>Tersedia</option>
            <option value="DIPINJAM" ${chip.value === "DIPINJAM" ? "selected" : ""}>Dipinjam</option>
          </select>
        </label>
      `;
    }

    if (chip.type === "tanggal_ditambahkan" || chip.type === "tanggal_diubah") {
      const errorHtml = chip.dateError
        ? `<span role="alert" class="text-[11px] font-medium text-sp-down">${escapeHtml(chip.dateError)}</span>`
        : "";
      return `
        <div class="inline-flex flex-wrap items-center gap-1.5 text-xs text-sp-text">
          <span class="font-semibold">${escapeHtml(label)}:</span>
          <label class="inline-flex items-center gap-1">
            <span class="text-[11px] text-sp-muted">Dari</span>
            <input
              type="date"
              data-chip-date="from"
              value="${escapeHtml(chip.from)}"
              aria-label="${escapeHtml(label)} dari tanggal"
              class="sp-field w-auto min-h-[32px] px-2 py-1 text-xs"
            >
          </label>
          <label class="inline-flex items-center gap-1">
            <span class="text-[11px] text-sp-muted">Sampai</span>
            <input
              type="date"
              data-chip-date="to"
              value="${escapeHtml(chip.to)}"
              aria-label="${escapeHtml(label)} sampai tanggal"
              class="sp-field w-auto min-h-[32px] px-2 py-1 text-xs"
            >
          </label>
          ${errorHtml}
        </div>
      `;
    }

    return "";
  }

  function renderActiveChips() {
    if (!activeFilterChipsEl || !activeFiltersRow) return;

    if (!activeChips.length) {
      activeFilterChipsEl.innerHTML = "";
      activeFiltersRow.classList.add("hidden");
      activeFiltersRow.classList.remove("flex");
      updateSortButtonUI();
      syncPopupMenuIndicators();
      return;
    }

    activeFiltersRow.classList.remove("hidden");
    activeFiltersRow.classList.add("flex");

    activeFilterChipsEl.innerHTML = activeChips
      .map((chip) => {
        const label = FILTER_TYPE_META[chip.type]
          ? FILTER_TYPE_META[chip.type].label
          : chip.type;
        const borderClass = chip.dateError
          ? "border border-sp-down bg-sp-down-soft"
          : "";

        return `
          <div
            data-chip-type="${escapeHtml(chip.type)}"
            class="sp-chip flex-wrap py-1 ${borderClass}"
          >
            ${renderChipControlsHtml(chip)}
            <button
              type="button"
              data-remove-chip="${escapeHtml(chip.type)}"
              aria-label="Hapus filter ${escapeHtml(label)}"
              class="sp-btn sp-btn-ghost sp-btn-sm min-h-[32px] min-w-[32px] px-1.5 text-sp-muted hover:text-sp-down"
            >
              <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M18 6 6 18M6 6l12 12"></path>
              </svg>
            </button>
          </div>
        `;
      })
      .join("");

    updateSortButtonUI();
    syncPopupMenuIndicators();
  }

  function addOrFocusFilterChip(type) {
    if (!FILTER_TYPE_META[type]) return;
    const existing = activeChips.find((c) => c.type === type);
    closeFilterPopup({ restoreFocus: false });

    if (existing) {
      focusChipByType(type);
      return;
    }

    const newChip = createDefaultChipState(type);
    if (!newChip) return;
    activeChips.push(newChip);
    renderActiveChips();
    focusChipByType(type);
    reloadFromFirstPage();
  }

  function removeFilterChip(type) {
    const idx = activeChips.findIndex((c) => c.type === type);
    if (idx === -1) return;
    activeChips.splice(idx, 1);
    renderActiveChips();
    reloadFromFirstPage();
  }

  function clearAllFilterChips() {
    if (!activeChips.length) return;
    activeChips = [];
    renderActiveChips();
    reloadFromFirstPage();
  }

  function updateCategoryHint() {
    kategoriHint.textContent =
      CATEGORY_HINTS[kategoriSelect.value] || CATEGORY_HINTS.Sport;
  }

  function renderTableSkeleton() {
    const row = `
      <tr>
        <td class="py-4 px-4"><div class="h-4 w-16 sp-skeleton"></div></td>
        <td class="py-4 px-4"><div class="h-4 w-40 sp-skeleton"></div></td>
        <td class="py-4 px-4"><div class="h-5 w-16 rounded-full sp-skeleton"></div></td>
        <td class="py-4 px-4"><div class="h-4 w-28 sp-skeleton"></div></td>
        <td class="py-4 px-4"><div class="h-5 w-24 rounded-full sp-skeleton"></div></td>
        <td class="py-4 px-4"><div class="h-7 w-48 ml-auto sp-skeleton"></div></td>
      </tr>
    `;
    tableBody.innerHTML = row + row + row;
  }

  // =========================================================================
  // MUAT & RENDER TABEL INVENTARIS
  // =========================================================================
  function updatePaginationUI(pagination) {
    if (!paginationBar) return;

    if (!pagination || (Number(pagination.totalItem) || 0) < 1) {
      currentPage = 1;
      totalPages = 1;
      paginationBar.classList.add("hidden");
      paginationBar.classList.remove("flex");
      if (inputPageNumber) {
        inputPageNumber.value = "1";
      }
      if (labelTotalPages) {
        labelTotalPages.textContent = "dari 1";
      }
      if (paginationStatus) {
        paginationStatus.textContent = "Halaman 1 dari 1";
      }
      if (btnPagePrev) {
        btnPagePrev.disabled = true;
      }
      if (btnPageNext) {
        btnPageNext.disabled = true;
      }
      return;
    }

    currentPage = Math.max(1, Number(pagination.halaman) || 1);
    totalPages = Math.max(1, Number(pagination.totalHalaman) || 1);

    paginationBar.classList.remove("hidden");
    paginationBar.classList.add("flex");

    if (inputPageNumber) {
      inputPageNumber.value = String(currentPage);
    }
    if (labelTotalPages) {
      labelTotalPages.textContent = `dari ${totalPages}`;
    }
    if (paginationStatus) {
      paginationStatus.textContent = `Halaman ${currentPage} dari ${totalPages}`;
    }
    if (btnPagePrev) {
      btnPagePrev.disabled = currentPage <= 1;
    }
    if (btnPageNext) {
      btnPageNext.disabled = currentPage >= totalPages;
    }
  }

  function reloadFromFirstPage() {
    currentPage = 1;
    return loadInventaris();
  }

  async function loadInventaris() {
    if (hasAnyInvalidDateChip()) {
      renderActiveChips();
      return;
    }

    const requestId = ++loadRequestId;
    renderTableSkeleton();
    const params = new URLSearchParams();

    const searchTerm = searchInput ? searchInput.value.trim() : "";
    if (searchTerm) {
      params.append("search", searchTerm);
    }

    let statusStokValue = "";

    activeChips.forEach((chip) => {
      if (chip.type === "kategori" && chip.value) {
        params.append("kategori", chip.value);
      } else if (chip.type === "kondisi" && chip.values.length > 0) {
        params.append("kondisi", chip.values.join(","));
      } else if (chip.type === "status" && chip.value) {
        statusStokValue = chip.value;
        params.append("statusStok", chip.value);
      } else if (chip.type === "tanggal_ditambahkan") {
        if (chip.from) params.append("tglDitambahDari", chip.from);
        if (chip.to) params.append("tglDitambahSampai", chip.to);
      } else if (chip.type === "tanggal_diubah") {
        if (chip.from) params.append("tglDiubahDari", chip.from);
        if (chip.to) params.append("tglDiubahSampai", chip.to);
      }
    });

    if (!statusStokValue) {
      params.delete("statusStok");
    }

    const activeSortKey = getActiveSortKey();
    params.append("urutKunci", activeSortKey);
    params.append("urutArah", sortDirection);
    params.append("halaman", String(currentPage));

    const queryString = params.toString() ? `?${params.toString()}` : "";

    try {
      const response = await ApiClient.request(`/api/barang${queryString}`);
      if (requestId !== loadRequestId) return;

      cachedItems = response.data || [];
      const meta = response.meta || {
        total_jenis: 0,
        total_unit_aset: 0,
        total_unit_tersedia: 0,
        total_unit_dipinjam: 0,
        total_unit_rusak: 0,
        total_unit_cukup: 0,
      };

      updatePaginationUI(meta.pagination);

      animateCount(
        document.getElementById("stat-total-jenis"),
        meta.total_jenis,
      );
      animateCount(
        document.getElementById("stat-total-aset"),
        meta.total_unit_aset,
      );
      animateCount(
        document.getElementById("stat-total-tersedia"),
        meta.total_unit_tersedia,
      );
      animateCount(
        document.getElementById("stat-total-dipinjam"),
        meta.total_unit_dipinjam,
      );
      animateCount(
        document.getElementById("stat-total-rusak"),
        meta.total_unit_rusak,
      );
      animateCount(
        document.getElementById("stat-total-cukup"),
        meta.total_unit_cukup,
      );

      renderTable(cachedItems);
    } catch (err) {
      if (requestId !== loadRequestId) return;

      if (paginationBar) {
        paginationBar.classList.add("hidden");
        paginationBar.classList.remove("flex");
      }
      tableBody.innerHTML = `
        <tr>
          <td colspan="6" class="py-8 px-4 text-center text-sp-down font-medium">${escapeHtml(err.message)}</td>
        </tr>
      `;
    }
  }

  function renderTable(items) {
    if (!items.length) {
      tableBody.innerHTML = `
        <tr>
          <td colspan="6" class="py-10 px-4 text-center text-sp-muted">
            Belum ada data barang yang sesuai kriteria pencarian atau filter saat ini. Coba hapus filter atau ubah kata pencarian.
          </td>
        </tr>
      `;
      return;
    }

    const kondisiChip = getKondisiChip();
    const activeKondisiFilter = kondisiChip ? kondisiChip.values : [];
    const isKondisiFiltered =
      activeKondisiFilter.length > 0 && activeKondisiFilter.length < 3;

    tableBody.innerHTML = items
      .map((item, rowIndex) => {
        const kategoriBadge =
          item.kategori === "Sport"
            ? "sp-badge-primary"
            : "sp-badge-neutral";

        const tersediaBadgeClass =
          item.stok_tersedia === 0
            ? "text-sp-down"
            : item.stok_tersedia <= 2
              ? "text-sp-warn"
              : "text-sp-text";

        const dipinjamTag =
          item.stok_dipinjam > 0
            ? `<span class="sp-badge sp-badge-warn">${item.stok_dipinjam} Dipinjam</span>`
            : `<span class="text-[11px] text-sp-faint">0 Dipinjam</span>`;

        const kondisiBadges = [];
        if (
          item.stok_baik > 0 &&
          (!isKondisiFiltered || activeKondisiFilter.includes("Baik"))
        ) {
          kondisiBadges.push(
            `<span class="sp-dot sp-dot-neutral">${item.stok_baik} Baik</span>`,
          );
        }
        if (
          item.stok_cukup > 0 &&
          (!isKondisiFiltered || activeKondisiFilter.includes("Cukup"))
        ) {
          kondisiBadges.push(
            `<span class="sp-dot sp-dot-warn">${item.stok_cukup} Cukup</span>`,
          );
        }
        if (
          item.stok_rusak > 0 &&
          (!isKondisiFiltered || activeKondisiFilter.includes("Rusak"))
        ) {
          kondisiBadges.push(
            `<span class="sp-dot sp-dot-down">${item.stok_rusak} Rusak</span>`,
          );
        }
        if (!kondisiBadges.length) {
          kondisiBadges.push(
            `<span class="text-xs text-sp-faint">0 unit</span>`,
          );
        }

        const formattedAddedDate = escapeHtml(
          formatTanggalDitambahkanWIB(item.created_at),
        );

        return `
          <tr class="sp-row-in sp-row" style="animation-delay: ${Math.min(rowIndex, 12) * 25}ms;">
            <td class="font-mono text-xs font-bold text-sp-muted whitespace-nowrap">
              ${escapeHtml(item.kode_barang)}
            </td>
            <td>
              <div class="font-semibold text-sp-text">${escapeHtml(item.nama_barang)}</div>
              ${
                item.deskripsi
                  ? `<div class="text-xs text-sp-muted mt-0.5 line-clamp-1">${escapeHtml(item.deskripsi)}</div>`
                  : ""
              }
              <div class="text-[11px] text-sp-faint mt-0.5">Ditambahkan: ${formattedAddedDate}</div>
            </td>
            <td class="max-lg:hidden whitespace-nowrap">
              <span class="sp-badge ${kategoriBadge}">
                ${escapeHtml(item.kategori)}
              </span>
            </td>
            <td class="whitespace-nowrap kpi-num">
              <div class="font-bold ${tersediaBadgeClass}">
                ${item.stok_tersedia} <span class="text-xs font-medium">${escapeHtml(item.satuan)} Tersedia</span>
              </div>
              <div class="flex items-center gap-1.5 mt-0.5">
                ${dipinjamTag}
                <span class="text-[11px] text-sp-faint">&bull; Total: ${item.stok_sistem}</span>
              </div>
            </td>
            <td class="kpi-num">
              <div class="flex flex-wrap items-center gap-3">
                ${kondisiBadges.join("")}
              </div>
            </td>
            <td class="text-right whitespace-nowrap">
              <div class="inline-flex flex-nowrap justify-end items-center gap-1.5">
                <button
                  type="button"
                  data-action="pinjam"
                  data-id="${item.id}"
                  class="sp-btn sp-btn-cta sp-btn-sm"
                >
                  <span>Pinjam / Kembali</span>
                </button>
                <button
                  type="button"
                  data-action="masuk"
                  data-id="${item.id}"
                  class="sp-btn sp-btn-glass sp-btn-sm"
                >
                  <span>Masuk</span>
                </button>
                <button
                  type="button"
                  aria-label="Aksi lainnya"
                  aria-haspopup="menu"
                  aria-expanded="false"
                  data-row-more="${item.id}"
                  class="btn-row-more sp-btn sp-btn-ghost sp-btn-sm w-9 px-0 shrink-0"
                >
                  <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <circle cx="12" cy="5" r="1.75"></circle>
                    <circle cx="12" cy="12" r="1.75"></circle>
                    <circle cx="12" cy="19" r="1.75"></circle>
                  </svg>
                </button>
              </div>
            </td>
          </tr>
        `;
      })
      .join("");
  }

  // =========================================================================
  // MODAL 1: TAMBAH & EDIT BARANG
  // =========================================================================
  function recalcEditTotal() {
    const b =
      parseInt(document.getElementById("edit_stok_baik").value, 10) || 0;
    const c =
      parseInt(document.getElementById("edit_stok_cukup").value, 10) || 0;
    const r =
      parseInt(document.getElementById("edit_stok_rusak").value, 10) || 0;
    const satuan = document.getElementById("satuan").value.trim() || "unit";
    editTotalBadge.textContent = `Total: ${b + c + r} ${satuan}`;
  }

  document.querySelectorAll(".edit-kondisi-input").forEach((inp) => {
    inp.addEventListener("input", recalcEditTotal);
  });

  function openCreateModal() {
    hideBoxError(modalError);
    formBarang.reset();
    document.getElementById("barang-id").value = "";
    document.getElementById("kategori").value = "Sport";
    document.getElementById("satuan").value = "unit";
    document.getElementById("stok_sistem").value = 0;

    createStokWrapper.classList.remove("hidden");
    editKondisiWrapper.classList.add("hidden");
    editStokNote.classList.add("hidden");

    modalTitle.textContent = "Tambah Barang Inventaris Baru";
    updateCategoryHint();
    openModal(modalBarang);
  }

  function openEditModal(item) {
    hideBoxError(modalError);
    document.getElementById("barang-id").value = item.id;
    document.getElementById("kode_barang").value = item.kode_barang;
    document.getElementById("nama_barang").value = item.nama_barang;
    document.getElementById("kategori").value = item.kategori;
    document.getElementById("satuan").value = item.satuan;
    document.getElementById("deskripsi").value = item.deskripsi || "";

    createStokWrapper.classList.add("hidden");
    editKondisiWrapper.classList.remove("hidden");

    document.getElementById("edit_stok_baik").value = item.stok_baik;
    document.getElementById("edit_stok_cukup").value = item.stok_cukup;
    document.getElementById("edit_stok_rusak").value = item.stok_rusak;
    recalcEditTotal();

    if (item.stok_dipinjam > 0) {
      editStokNote.textContent = `Catatan: Total gabungan (Baik + Cukup + Rusak) minimal ${item.stok_dipinjam} ${item.satuan} karena sedang dipinjam.`;
      editStokNote.classList.remove("hidden");
    } else {
      editStokNote.classList.add("hidden");
    }

    modalTitle.textContent = `Edit Barang: ${item.kode_barang}`;
    updateCategoryHint();
    openModal(modalBarang);
  }

  formBarang.addEventListener("submit", async (e) => {
    e.preventDefault();
    hideBoxError(modalError);

    const id = document.getElementById("barang-id").value;
    const basePayload = {
      kode_barang: document.getElementById("kode_barang").value.trim(),
      nama_barang: document.getElementById("nama_barang").value.trim(),
      kategori: document.getElementById("kategori").value,
      satuan: document.getElementById("satuan").value.trim(),
      deskripsi: document.getElementById("deskripsi").value.trim(),
    };

    const payload = id
      ? {
          ...basePayload,
          stok_baik:
            parseInt(document.getElementById("edit_stok_baik").value, 10) || 0,
          stok_cukup:
            parseInt(document.getElementById("edit_stok_cukup").value, 10) || 0,
          stok_rusak:
            parseInt(document.getElementById("edit_stok_rusak").value, 10) || 0,
        }
      : {
          ...basePayload,
          stok_sistem:
            parseInt(document.getElementById("stok_sistem").value, 10) || 0,
        };

    const btnSave = document.getElementById("btn-save-barang");
    btnSave.disabled = true;
    btnSave.textContent = "Menyimpan...";

    try {
      const url = id ? `/api/barang/${id}` : "/api/barang";
      const method = id ? "PUT" : "POST";
      const res = await ApiClient.request(url, {
        method,
        body: JSON.stringify(payload),
      });

      closeModal(modalBarang);
      showToast(res.message, "success");
      await loadInventaris();
    } catch (err) {
      showBoxError(modalError, err.message);
    } finally {
      btnSave.disabled = false;
      btnSave.textContent = "Simpan";
    }
  });

  // =========================================================================
  // MODAL 2: BARANG MASUK (IN — DEFAULT KONDISI BAIK)
  // =========================================================================
  function openMasukModal(item) {
    hideBoxError(masukError);
    formMasuk.reset();
    document.getElementById("masuk-barang-id").value = item.id;
    document.getElementById("masuk-barang-nama").textContent =
      `[${item.kode_barang}] ${item.nama_barang}`;
    document.getElementById("masuk-barang-info").textContent =
      `Total: ${item.stok_sistem} ${item.satuan} | Tersedia di Rak: ${item.stok_tersedia} ${item.satuan}`;
    openModal(modalMasuk);
  }

  formMasuk.addEventListener("submit", async (e) => {
    e.preventDefault();
    hideBoxError(masukError);

    const barang_id = document.getElementById("masuk-barang-id").value;
    const jumlah = parseInt(document.getElementById("masuk-jumlah").value, 10);
    const keterangan = document.getElementById("masuk-keterangan").value.trim();

    if (!keterangan) {
      showBoxError(
        masukError,
        "Sumber atau keterangan barang masuk wajib diisi.",
      );
      return;
    }

    const btn = document.getElementById("btn-submit-masuk");
    btn.disabled = true;
    btn.textContent = "Menyimpan...";

    try {
      const res = await ApiClient.request("/api/stok/masuk", {
        method: "POST",
        body: JSON.stringify({ barang_id, jumlah, keterangan }),
      });

      closeModal(modalMasuk);
      showToast(res.message, "success");
      await loadInventaris();
    } catch (err) {
      showBoxError(masukError, err.message);
    } finally {
      btn.disabled = false;
      btn.textContent = "Simpan";
    }
  });

  // =========================================================================
  // MODAL 3: BARANG KELUAR (OUT) DENGAN CHECKBOX PER KONDISI
  // =========================================================================
  function recalcKeluarTotal() {
    if (!activeKeluarItem) return;
    const qRusak = document.getElementById("chk-keluar-rusak").checked
      ? parseInt(document.getElementById("qty-keluar-rusak").value, 10) || 0
      : 0;
    const qCukup = document.getElementById("chk-keluar-cukup").checked
      ? parseInt(document.getElementById("qty-keluar-cukup").value, 10) || 0
      : 0;
    const qBaik = document.getElementById("chk-keluar-baik").checked
      ? parseInt(document.getElementById("qty-keluar-baik").value, 10) || 0
      : 0;

    const total = qRusak + qCukup + qBaik;
    keluarTotalPill.textContent = `Total Keluar: ${total} / Maks ${activeKeluarItem.stok_tersedia} ${activeKeluarItem.satuan}`;
    keluarTotalPill.className =
      total > activeKeluarItem.stok_tersedia
        ? "sp-badge sp-badge-down kpi-num"
        : "sp-badge sp-badge-neutral kpi-num";
  }

  document.querySelectorAll(".chk-keluar-kondisi").forEach((chk) => {
    chk.addEventListener("change", (e) => {
      const targetInput = document.getElementById(
        e.target.getAttribute("data-target"),
      );
      if (!targetInput) return;

      if (e.target.checked) {
        targetInput.disabled = false;
        targetInput.value = 1;
        targetInput.focus();
      } else {
        targetInput.disabled = true;
        targetInput.value = 0;
      }
      recalcKeluarTotal();
    });
  });

  document.querySelectorAll(".qty-keluar-input").forEach((inp) => {
    inp.addEventListener("input", recalcKeluarTotal);
  });

  function openKeluarModal(item) {
    activeKeluarItem = item;
    hideBoxError(keluarError);
    formKeluar.reset();
    wrapperAlasanLainnya.classList.add("hidden");
    inputAlasanLainnya.required = false;
    inputAlasanLainnya.value = "";

    document.getElementById("keluar-barang-id").value = item.id;
    document.getElementById("keluar-barang-nama").textContent =
      `[${item.kode_barang}] ${item.nama_barang}`;
    document.getElementById("keluar-barang-info").textContent =
      `Tersedia di Rak: ${item.stok_tersedia} ${item.satuan} (Dipinjam: ${item.stok_dipinjam}, Total: ${item.stok_sistem})`;

    const configs = [
      {
        chkId: "chk-keluar-rusak",
        qtyId: "qty-keluar-rusak",
        availId: "avail-keluar-rusak",
        count: item.stok_rusak,
      },
      {
        chkId: "chk-keluar-cukup",
        qtyId: "qty-keluar-cukup",
        availId: "avail-keluar-cukup",
        count: item.stok_cukup,
      },
      {
        chkId: "chk-keluar-baik",
        qtyId: "qty-keluar-baik",
        availId: "avail-keluar-baik",
        count: item.stok_baik,
      },
    ];

    configs.forEach(({ chkId, qtyId, availId, count }) => {
      const chk = document.getElementById(chkId);
      const qty = document.getElementById(qtyId);
      const avail = document.getElementById(availId);

      avail.textContent = `(${count} ${item.satuan})`;
      chk.checked = false;
      chk.disabled = count <= 0;
      qty.disabled = true;
      qty.value = 0;
      qty.max = count;
    });

    recalcKeluarTotal();
    openModal(modalKeluar);
  }

  document
    .querySelectorAll('input[name="alasan_template"]')
    .forEach((radio) => {
      radio.addEventListener("change", (e) => {
        if (e.target.value === "Lainnya") {
          wrapperAlasanLainnya.classList.remove("hidden");
          inputAlasanLainnya.required = true;
          inputAlasanLainnya.focus();
        } else {
          wrapperAlasanLainnya.classList.add("hidden");
          inputAlasanLainnya.required = false;
          inputAlasanLainnya.value = "";
        }
      });
    });

  formKeluar.addEventListener("submit", async (e) => {
    e.preventDefault();
    hideBoxError(keluarError);

    const barang_id = document.getElementById("keluar-barang-id").value;
    const jumlah_rusak = document.getElementById("chk-keluar-rusak").checked
      ? parseInt(document.getElementById("qty-keluar-rusak").value, 10) || 0
      : 0;
    const jumlah_cukup = document.getElementById("chk-keluar-cukup").checked
      ? parseInt(document.getElementById("qty-keluar-cukup").value, 10) || 0
      : 0;
    const jumlah_baik = document.getElementById("chk-keluar-baik").checked
      ? parseInt(document.getElementById("qty-keluar-baik").value, 10) || 0
      : 0;

    const selectedRadio = document.querySelector(
      'input[name="alasan_template"]:checked',
    );
    const alasan_template = selectedRadio ? selectedRadio.value : "";
    const keterangan_lainnya = inputAlasanLainnya.value.trim();

    const btn = document.getElementById("btn-submit-keluar");
    btn.disabled = true;
    btn.textContent = "Memproses...";

    try {
      const res = await ApiClient.request("/api/stok/keluar", {
        method: "POST",
        body: JSON.stringify({
          barang_id,
          jumlah_baik,
          jumlah_cukup,
          jumlah_rusak,
          alasan_template,
          keterangan_lainnya,
        }),
      });

      closeModal(modalKeluar);
      showToast(res.message, "success");
      await loadInventaris();
    } catch (err) {
      showBoxError(keluarError, err.message);
    } finally {
      btn.disabled = false;
      btn.textContent = "Simpan";
    }
  });

  // =========================================================================
  // MODAL 4: PEMINJAMAN & PENGEMBALIAN INDEPENDEN PER TIKET
  // =========================================================================
  async function loadActiveTicketsForBarang(barangId, satuan) {
    activePinjamList.innerHTML =
      '<p class="text-xs text-sp-muted py-4 text-center">Memuat daftar peminjaman aktif...</p>';

    try {
      const res = await ApiClient.request(
        `/api/peminjaman?barang_id=${encodeURIComponent(barangId)}`,
      );
      const tickets = res.data || [];

      if (!tickets.length) {
        activePinjamList.innerHTML =
          '<p class="text-xs text-sp-muted py-4 text-center">Tidak ada unit yang sedang dipinjam saat ini.</p>';
        return;
      }

      activePinjamList.innerHTML = tickets
        .map(
          (t) => `
            <div class="py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
              <div class="space-y-0.5">
                <div class="flex items-center gap-2">
                  <span class="font-bold text-sp-text text-xs sm:text-sm">${escapeHtml(t.peminjam)}</span>
                  <span class="sp-badge sp-badge-warn kpi-num">
                    ${t.jumlah} ${escapeHtml(satuan)}
                  </span>
                </div>
                <p class="text-[11px] text-sp-faint">
                  Dipinjam: ${formatWaktuWIB(t.borrowed_at)} ${t.keterangan ? `&bull; ${escapeHtml(t.keterangan)}` : ""}
                </p>
              </div>
              <button
                type="button"
                data-return-ticket-id="${t.id}"
                data-barang-id="${barangId}"
                data-satuan="${escapeHtml(satuan)}"
                class="btn-kembalikan-ticket sp-btn sp-btn-glass sp-btn-sm self-start sm:self-center shrink-0"
              >
                Kembalikan
              </button>
            </div>
          `,
        )
        .join("");
    } catch (err) {
      activePinjamList.innerHTML = `<p class="text-xs text-sp-down py-3 text-center">${escapeHtml(err.message)}</p>`;
    }
  }

  function syncPinjamModalHeader(item) {
    document.getElementById("pinjam-barang-id").value = item.id;
    document.getElementById("pinjam-barang-nama").textContent =
      `[${item.kode_barang}] ${item.nama_barang}`;
    document.getElementById("pinjam-barang-info").textContent =
      `Total: ${item.stok_sistem} ${item.satuan} | Sedang Dipinjam: ${item.stok_dipinjam} ${item.satuan}`;

    const badge = document.getElementById("pinjam-stok-badge");
    badge.textContent = `${item.stok_tersedia} ${item.satuan} Tersedia`;
    badge.className =
      item.stok_tersedia > 0
        ? "self-start sm:self-center sp-badge sp-badge-neutral kpi-num"
        : "self-start sm:self-center sp-badge sp-badge-down kpi-num";

    const qtyInput = document.getElementById("pinjam-jumlah");
    qtyInput.max = item.stok_tersedia;
  }

  async function openPinjamModal(item) {
    hideBoxError(pinjamError);
    formPinjam.reset();
    syncPinjamModalHeader(item);
    openModal(modalPinjam);
    await loadActiveTicketsForBarang(item.id, item.satuan);
  }

  formPinjam.addEventListener("submit", async (e) => {
    e.preventDefault();
    hideBoxError(pinjamError);

    const barang_id = document.getElementById("pinjam-barang-id").value;
    const peminjam = document.getElementById("pinjam-peminjam").value.trim();
    const jumlah = parseInt(document.getElementById("pinjam-jumlah").value, 10);
    const keterangan = document
      .getElementById("pinjam-keterangan")
      .value.trim();

    const btn = document.getElementById("btn-submit-pinjam");
    btn.disabled = true;
    btn.textContent = "Memproses...";

    try {
      const res = await ApiClient.request("/api/peminjaman", {
        method: "POST",
        body: JSON.stringify({ barang_id, peminjam, jumlah, keterangan }),
      });

      formPinjam.reset();
      showToast(res.message, "success");
      await loadInventaris();

      const updatedItem = cachedItems.find((b) => b.id === barang_id);
      if (updatedItem) {
        syncPinjamModalHeader(updatedItem);
        await loadActiveTicketsForBarang(updatedItem.id, updatedItem.satuan);
      }
    } catch (err) {
      showBoxError(pinjamError, err.message);
    } finally {
      btn.disabled = false;
      btn.textContent = "Catat";
    }
  });

  activePinjamList.addEventListener("click", async (e) => {
    const returnBtn = e.target.closest(".btn-kembalikan-ticket");
    if (!returnBtn) return;

    const ticketId = returnBtn.getAttribute("data-return-ticket-id");
    const barangId = returnBtn.getAttribute("data-barang-id");
    const satuan = returnBtn.getAttribute("data-satuan");

    returnBtn.disabled = true;
    returnBtn.textContent = "Memproses...";

    try {
      const res = await ApiClient.request(
        `/api/peminjaman/${ticketId}/kembali`,
        {
          method: "PATCH",
          body: JSON.stringify({}),
        },
      );

      showToast(res.message, "success");
      await loadInventaris();

      const updatedItem = cachedItems.find((b) => b.id === barangId);
      if (updatedItem) {
        syncPinjamModalHeader(updatedItem);
      }
      await loadActiveTicketsForBarang(barangId, satuan);
    } catch (err) {
      showBoxError(pinjamError, err.message);
      returnBtn.disabled = false;
      returnBtn.textContent = "Kembalikan";
    }
  });

  // =========================================================================
  // MODAL 5: ATUR KONDISI FISIK PER UNIT (BATCH)
  // =========================================================================
  function syncKondisiModalConstraints() {
    if (!activeKondisiItem) return;

    const dari = selectKondisiDari.value;

    // Nonaktifkan opsi pada Kondisi Baru yang sama dengan Kondisi Awal
    Array.from(selectKondisiKe.options).forEach((opt) => {
      opt.disabled = opt.value === dari;
    });

    // Jika Kondisi Baru sedang bernilai sama dengan Kondisi Awal, pindahkan otomatis
    if (selectKondisiKe.value === dari) {
      const alternatif = ["Baik", "Cukup", "Rusak"].find((k) => k !== dari);
      if (alternatif) selectKondisiKe.value = alternatif;
    }

    const ke = selectKondisiKe.value;
    const stokMap = {
      Baik: activeKondisiItem.stok_baik,
      Cukup: activeKondisiItem.stok_cukup,
      Rusak: activeKondisiItem.stok_rusak,
    };

    const maxAvail = stokMap[dari] || 0;
    inputKondisiJumlah.max = maxAvail;
    kondisiMaxHint.textContent = `Tersedia pada kondisi ${dari}: ${maxAvail} ${activeKondisiItem.satuan}.`;

    // Sembunyikan kolom keterangan jika tujuan = Baik; tampilkan & wajib jika Cukup atau Rusak
    if (ke === "Baik") {
      wrapperKondisiKet.classList.add("hidden");
      inputKondisiKet.required = false;
      inputKondisiKet.value = "";
    } else {
      wrapperKondisiKet.classList.remove("hidden");
      inputKondisiKet.required = true;
    }
  }

  selectKondisiDari.addEventListener("change", syncKondisiModalConstraints);
  selectKondisiKe.addEventListener("change", syncKondisiModalConstraints);

  function openKondisiModal(item) {
    activeKondisiItem = item;
    hideBoxError(kondisiError);
    formKondisi.reset();

    document.getElementById("kondisi-barang-id").value = item.id;
    document.getElementById("kondisi-barang-nama").textContent =
      `[${item.kode_barang}] ${item.nama_barang}`;
    document.getElementById("kondisi-barang-badges").innerHTML = `
      <span class="sp-badge sp-badge-neutral kpi-num">${item.stok_baik} Baik</span>
      <span class="sp-badge sp-badge-warn kpi-num">${item.stok_cukup} Cukup</span>
      <span class="sp-badge sp-badge-down kpi-num">${item.stok_rusak} Rusak</span>
    `;

    // Pilih default kondisi asal yang stoknya > 0
    if (item.stok_baik > 0) {
      selectKondisiDari.value = "Baik";
      selectKondisiKe.value = "Cukup";
    } else if (item.stok_cukup > 0) {
      selectKondisiDari.value = "Cukup";
      selectKondisiKe.value = "Rusak";
    } else {
      selectKondisiDari.value = "Rusak";
      selectKondisiKe.value = "Baik";
    }

    inputKondisiJumlah.value = 1;
    syncKondisiModalConstraints();
    openModal(modalKondisi);
  }

  formKondisi.addEventListener("submit", async (e) => {
    e.preventDefault();
    hideBoxError(kondisiError);

    const id = document.getElementById("kondisi-barang-id").value;
    const dari_kondisi = selectKondisiDari.value;
    const ke_kondisi = selectKondisiKe.value;
    const jumlah = parseInt(inputKondisiJumlah.value, 10);
    const keterangan =
      ke_kondisi === "Baik" ? "" : inputKondisiKet.value.trim();

    if (dari_kondisi === ke_kondisi) {
      showBoxError(
        kondisiError,
        "Kondisi awal tidak boleh sama dengan kondisi baru.",
      );
      return;
    }

    if ((ke_kondisi === "Cukup" || ke_kondisi === "Rusak") && !keterangan) {
      showBoxError(
        kondisiError,
        `Keterangan wajib diisi untuk perubahan ke kondisi ${ke_kondisi}.`,
      );
      return;
    }

    const btn = document.getElementById("btn-submit-kondisi");
    btn.disabled = true;
    btn.textContent = "Menyimpan...";

    try {
      const res = await ApiClient.request(`/api/barang/${id}/kondisi`, {
        method: "PATCH",
        body: JSON.stringify({ dari_kondisi, ke_kondisi, jumlah, keterangan }),
      });

      closeModal(modalKondisi);
      showToast(res.message, "success");
      await loadInventaris();
    } catch (err) {
      showBoxError(kondisiError, err.message);
    } finally {
      btn.disabled = false;
      btn.textContent = "Simpan";
    }
  });

  // =========================================================================
  // EVENT LISTENERS UTAMA
  // =========================================================================
  document
    .getElementById("btn-open-create")
    .addEventListener("click", openCreateModal);
  kategoriSelect.addEventListener("change", updateCategoryHint);

  if (btnFilter) {
    btnFilter.addEventListener("click", (e) => {
      e.stopPropagation();
      if (isFilterPopupOpen()) {
        closeFilterPopup({ restoreFocus: false });
      } else {
        openFilterPopup();
      }
    });
  }

  filterTypeOptions.forEach((opt) => {
    opt.addEventListener("click", () => {
      const type = opt.getAttribute("data-filter-type");
      addOrFocusFilterChip(type);
    });
  });

  if (activeFilterChipsEl) {
    activeFilterChipsEl.addEventListener("change", (e) => {
      const chipEl = e.target.closest("[data-chip-type]");
      if (!chipEl) return;
      const chipType = chipEl.getAttribute("data-chip-type");
      const chip = activeChips.find((c) => c.type === chipType);
      if (!chip) return;

      if (chip.type === "kategori" || chip.type === "status") {
        chip.value = e.target.value;
        reloadFromFirstPage();
        return;
      }

      if (chip.type === "kondisi") {
        const chk = e.target.closest("input[data-chip-kondisi]");
        if (!chk) return;
        const val = chk.getAttribute("data-chip-kondisi");
        if (chk.checked) {
          if (!chip.values.includes(val)) chip.values.push(val);
        } else {
          chip.values = chip.values.filter((v) => v !== val);
        }
        reloadFromFirstPage();
        return;
      }

      if (
        chip.type === "tanggal_ditambahkan" ||
        chip.type === "tanggal_diubah"
      ) {
        const dateBound = e.target.getAttribute("data-chip-date");
        if (dateBound === "from") {
          chip.from = e.target.value;
        } else if (dateBound === "to") {
          chip.to = e.target.value;
        }
        const previousError = chip.dateError;
        const isValid = validateDateChipBounds(chip);
        if (previousError !== chip.dateError) {
          renderActiveChips();
          const restored = activeFilterChipsEl.querySelector(
            `[data-chip-type="${chip.type}"] [data-chip-date="${dateBound}"]`,
          );
          if (restored) restored.focus();
        }
        if (isValid) {
          clearTimeout(debounceTimer);
          debounceTimer = setTimeout(() => {
            reloadFromFirstPage();
          }, 300);
        }
      }
    });

    activeFilterChipsEl.addEventListener("click", (e) => {
      const removeBtn = e.target.closest("button[data-remove-chip]");
      if (!removeBtn) return;
      const type = removeBtn.getAttribute("data-remove-chip");
      removeFilterChip(type);
    });
  }

  if (btnClearAllFilters) {
    btnClearAllFilters.addEventListener("click", clearAllFilterChips);
  }

  if (btnSortDirection) {
    btnSortDirection.addEventListener("click", () => {
      sortDirection = sortDirection === "asc" ? "desc" : "asc";
      updateSortButtonUI();
      reloadFromFirstPage();
    });
  }

  searchInput.addEventListener("input", () => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      reloadFromFirstPage();
    }, 300);
  });

  if (btnPagePrev) {
    btnPagePrev.addEventListener("click", () => {
      if (currentPage <= 1) return;
      currentPage = Math.max(1, currentPage - 1);
      loadInventaris();
    });
  }

  if (btnPageNext) {
    btnPageNext.addEventListener("click", () => {
      if (currentPage >= totalPages) return;
      currentPage = Math.min(totalPages, currentPage + 1);
      loadInventaris();
    });
  }

  if (inputPageNumber) {
    inputPageNumber.addEventListener("input", () => {
      const digitsOnly = inputPageNumber.value.replace(/\D+/g, "");
      if (inputPageNumber.value !== digitsOnly) {
        inputPageNumber.value = digitsOnly;
      }
    });

    inputPageNumber.addEventListener("keydown", (e) => {
      if (e.key !== "Enter") return;
      e.preventDefault();

      const raw = inputPageNumber.value.replace(/\D+/g, "");
      if (!raw) {
        inputPageNumber.value = String(currentPage);
        return;
      }

      const parsed = Number(raw);
      if (!Number.isSafeInteger(parsed)) {
        inputPageNumber.value = String(currentPage);
        return;
      }

      const targetPage = Math.min(Math.max(parsed, 1), totalPages);
      if (targetPage === currentPage) {
        inputPageNumber.value = String(currentPage);
        return;
      }

      currentPage = targetPage;
      loadInventaris();
    });

    inputPageNumber.addEventListener("blur", () => {
      inputPageNumber.value = String(currentPage);
    });
  }

  const rowActionMenu = document.createElement("div");
  rowActionMenu.id = "row-action-menu";
  rowActionMenu.setAttribute("role", "menu");
  rowActionMenu.setAttribute("aria-label", "Aksi lainnya");
  rowActionMenu.className = "hidden fixed z-40 sp-menu w-44 text-sm";
  rowActionMenu.innerHTML = `
    <button type="button" role="menuitem" data-action="keluar" data-id="" class="sp-menu-item">Keluar</button>
    <button type="button" role="menuitem" data-action="kondisi" data-id="" class="sp-menu-item">Ubah Kondisi</button>
    <button type="button" role="menuitem" data-action="edit" data-id="" class="sp-menu-item">Edit Barang</button>
  `;
  document.body.appendChild(rowActionMenu);

  let activeMoreBtn = null;

  function closeRowActionMenu() {
    if (!rowActionMenu.classList.contains("hidden")) {
      rowActionMenu.classList.add("hidden");
    }
    if (activeMoreBtn) {
      activeMoreBtn.setAttribute("aria-expanded", "false");
      activeMoreBtn = null;
    }
  }

  function openRowActionMenu(btn, itemId) {
    const isSameBtn = activeMoreBtn === btn && !rowActionMenu.classList.contains("hidden");
    closeRowActionMenu();
    if (isSameBtn) return;

    rowActionMenu.querySelectorAll("button[data-action]").forEach((menuBtn) => {
      menuBtn.setAttribute("data-id", itemId);
    });

    rowActionMenu.classList.remove("hidden");
    btn.setAttribute("aria-expanded", "true");
    activeMoreBtn = btn;

    const rect = btn.getBoundingClientRect();
    const menuRect = rowActionMenu.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const top =
      spaceBelow >= menuRect.height + 8
        ? rect.bottom + 6
        : Math.max(8, rect.top - menuRect.height - 6);
    const left = Math.max(
      8,
      Math.min(rect.right - menuRect.width, window.innerWidth - menuRect.width - 8),
    );

    rowActionMenu.style.top = `${top}px`;
    rowActionMenu.style.left = `${left}px`;
  }

  function handleRowAction(actionBtn) {
    const action = actionBtn.getAttribute("data-action");
    const id = actionBtn.getAttribute("data-id");
    const item = cachedItems.find((b) => b.id === id);
    if (!item) return;

    if (action === "masuk") openMasukModal(item);
    if (action === "keluar") openKeluarModal(item);
    if (action === "pinjam") openPinjamModal(item);
    if (action === "kondisi") openKondisiModal(item);
    if (action === "edit") openEditModal(item);
  }

  tableBody.addEventListener("click", (e) => {
    const moreBtn = e.target.closest("button[data-row-more]");
    if (moreBtn) {
      e.stopPropagation();
      openRowActionMenu(moreBtn, moreBtn.getAttribute("data-row-more"));
      return;
    }

    const actionBtn = e.target.closest("button[data-action]");
    if (!actionBtn) return;
    closeRowActionMenu();
    handleRowAction(actionBtn);
  });

  rowActionMenu.addEventListener("click", (e) => {
    const actionBtn = e.target.closest("button[data-action]");
    if (!actionBtn) return;
    closeRowActionMenu();
    handleRowAction(actionBtn);
  });

  document.addEventListener("click", (e) => {
    if (
      !rowActionMenu.classList.contains("hidden") &&
      !rowActionMenu.contains(e.target) &&
      (!activeMoreBtn || !activeMoreBtn.contains(e.target))
    ) {
      closeRowActionMenu();
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeRowActionMenu();
    }
  });

  window.addEventListener("scroll", closeRowActionMenu, true);

  updateSortButtonUI();
  renderActiveChips();
  loadInventaris();
});
