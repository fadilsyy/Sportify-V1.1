const { getDbClient } = require('../config/db');
const { assertAllowedTable, CHATBOT_MAX_QUERY_ROWS } = require('../config/chatbotTables');

const SELECT_COLUMNS =
  'id, kode_barang, nama_barang, kategori, deskripsi, satuan, stok_sistem, stok_dipinjam, stok_baik, stok_cukup, stok_rusak, is_archived, created_at, updated_at';

function enrichBarang(row) {
  if (!row) return null;
  const stokSistem = Number(row.stok_sistem) || 0;
  const stokDipinjam = Number(row.stok_dipinjam) || 0;
  const stokBaik = Number(row.stok_baik) || 0;
  const stokCukup = Number(row.stok_cukup) || 0;
  const stokRusak = Number(row.stok_rusak) || 0;

  return {
    ...row,
    stok_sistem: stokSistem,
    stok_dipinjam: stokDipinjam,
    stok_tersedia: Math.max(0, stokSistem - stokDipinjam),
    stok_baik: stokBaik,
    stok_cukup: stokCukup,
    stok_rusak: stokRusak
  };
}

async function findAll({
  search = '',
  kategori = '',
  kondisi = '',
  statusStok = '',
  tglDitambahDariIso = '',
  tglDitambahSampaiIso = '',
  tglDiubahDariIso = '',
  tglDiubahSampaiIso = ''
} = {}) {
  const supabase = getDbClient();

  let query = supabase
    .from('barang')
    .select(SELECT_COLUMNS)
    .eq('is_archived', false)
    .order('created_at', { ascending: false });

  if (kategori) {
    query = query.eq('kategori', kategori);
  }

  if (tglDitambahDariIso) {
    query = query.gte('created_at', tglDitambahDariIso);
  }
  if (tglDitambahSampaiIso) {
    query = query.lt('created_at', tglDitambahSampaiIso);
  }
  if (tglDiubahDariIso) {
    query = query.gte('updated_at', tglDiubahDariIso);
  }
  if (tglDiubahSampaiIso) {
    query = query.lt('updated_at', tglDiubahSampaiIso);
  }

  const { data, error } = await query;
  if (error) throw error;

  let items = (data || []).map(enrichBarang);

  if (search) {
    const kw = search.toLowerCase();
    items = items.filter(
      (b) =>
        b.nama_barang.toLowerCase().includes(kw) ||
        b.kode_barang.toLowerCase().includes(kw) ||
        (b.deskripsi && b.deskripsi.toLowerCase().includes(kw))
    );
  }

  if (kondisi) {
    const selectedKondisi = Array.isArray(kondisi)
      ? kondisi
      : String(kondisi)
          .split(',')
          .map((k) => k.trim())
          .filter(Boolean);

    if (selectedKondisi.length > 0 && selectedKondisi.length < 3) {
      items = items.filter((b) =>
        selectedKondisi.every((k) => {
          if (k === 'Baik') return b.stok_baik > 0;
          if (k === 'Cukup') return b.stok_cukup > 0;
          if (k === 'Rusak') return b.stok_rusak > 0;
          return false;
        })
      );
    }
  }

  if (statusStok === 'TERSEDIA') {
    items = items.filter((b) => b.stok_tersedia > 0);
  } else if (statusStok === 'DIPINJAM') {
    items = items.filter((b) => b.stok_dipinjam > 0);
  }

  return items;
}

async function findById(id) {
  const supabase = getDbClient();
  const { data, error } = await supabase
    .from('barang')
    .select(SELECT_COLUMNS)
    .eq('id', id)
    .eq('is_archived', false)
    .maybeSingle();

  if (error) throw error;
  return enrichBarang(data);
}

async function findByKode(kodeBarang) {
  const supabase = getDbClient();
  const { data, error } = await supabase
    .from('barang')
    .select(SELECT_COLUMNS)
    .ilike('kode_barang', kodeBarang)
    .eq('is_archived', false)
    .maybeSingle();

  if (error) throw error;
  return enrichBarang(data);
}

async function create({ kode_barang, nama_barang, kategori, deskripsi, satuan, stok_sistem }) {
  const supabase = getDbClient();
  const { data, error } = await supabase
    .from('barang')
    .insert([
      {
        kode_barang,
        nama_barang,
        kategori,
        deskripsi: deskripsi || null,
        satuan,
        stok_sistem,
        stok_dipinjam: 0,
        stok_baik: stok_sistem,
        stok_cukup: 0,
        stok_rusak: 0
      }
    ])
    .select(SELECT_COLUMNS)
    .single();

  if (error) throw error;
  return enrichBarang(data);
}

async function update(id, { kode_barang, nama_barang, kategori, deskripsi, satuan, stok_baik, stok_cukup, stok_rusak }) {
  const supabase = getDbClient();
  const stokSistem = stok_baik + stok_cukup + stok_rusak;

  const { data, error } = await supabase
    .from('barang')
    .update({
      kode_barang,
      nama_barang,
      kategori,
      deskripsi: deskripsi || null,
      satuan,
      stok_sistem: stokSistem,
      stok_baik,
      stok_cukup,
      stok_rusak,
      updated_at: new Date().toISOString()
    })
    .eq('id', id)
    .eq('is_archived', false)
    .select(SELECT_COLUMNS)
    .single();

  if (error) throw error;
  return enrichBarang(data);
}

async function updateKondisiCounts(id, { stok_baik, stok_cukup, stok_rusak }) {
  const supabase = getDbClient();
  const { data, error } = await supabase
    .from('barang')
    .update({
      stok_baik,
      stok_cukup,
      stok_rusak,
      updated_at: new Date().toISOString()
    })
    .eq('id', id)
    .eq('is_archived', false)
    .select(SELECT_COLUMNS)
    .single();

  if (error) throw error;
  return enrichBarang(data);
}

async function findAllForAnalytics({ limit = CHATBOT_MAX_QUERY_ROWS } = {}) {
  const table = assertAllowedTable('barang');
  const safeLimit = Math.max(1, Number(limit) || CHATBOT_MAX_QUERY_ROWS);
  const supabase = getDbClient();

  const { data, error } = await supabase
    .from(table)
    .select(SELECT_COLUMNS)
    .eq('is_archived', false)
    .order('created_at', { ascending: false })
    .limit(safeLimit + 1);

  if (error) throw error;

  const list = (data || []).map(enrichBarang);
  const isTruncated = list.length > safeLimit;

  return {
    rows: isTruncated ? list.slice(0, safeLimit) : list,
    isTruncated,
    limit: safeLimit
  };
}

module.exports = {
  findAll,
  findAllForAnalytics,
  findById,
  findByKode,
  create,
  update,
  updateKondisiCounts
};