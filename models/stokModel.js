const { getDbClient } = require('../config/db');
const { assertAllowedTable, CHATBOT_MAX_QUERY_ROWS } = require('../config/chatbotTables');

const BARANG_SELECT_FIELDS =
  'id, kode_barang, nama_barang, kategori, satuan, stok_sistem, stok_dipinjam, stok_baik, stok_cukup, stok_rusak';

async function updateBarangStockOptimistic(
  barangId,
  expectedOldStock,
  newStock,
  { stok_baik, stok_cukup, stok_rusak }
) {
  const supabase = getDbClient();
  const { data, error } = await supabase
    .from('barang')
    .update({
      stok_sistem: newStock,
      stok_baik,
      stok_cukup,
      stok_rusak,
      updated_at: new Date().toISOString()
    })
    .eq('id', barangId)
    .eq('stok_sistem', expectedOldStock)
    .eq('is_archived', false)
    .select(BARANG_SELECT_FIELDS)
    .maybeSingle();

  if (error) throw error;
  return data;
}

async function updateBarangDipinjamOptimistic(barangId, expectedOldDipinjam, newDipinjam) {
  const supabase = getDbClient();
  const { data, error } = await supabase
    .from('barang')
    .update({
      stok_dipinjam: newDipinjam,
      updated_at: new Date().toISOString()
    })
    .eq('id', barangId)
    .eq('stok_dipinjam', expectedOldDipinjam)
    .eq('is_archived', false)
    .select(BARANG_SELECT_FIELDS)
    .maybeSingle();

  if (error) throw error;
  return data;
}

async function createMovement({
  barang_id,
  user_id,
  tipe,
  jumlah,
  stok_sebelum,
  stok_sesudah,
  keterangan
}) {
  const supabase = getDbClient();
  const { data, error } = await supabase
    .from('stock_movements')
    .insert([
      {
        barang_id,
        user_id,
        tipe,
        jumlah,
        stok_sebelum,
        stok_sesudah,
        keterangan: keterangan || null
      }
    ])
    .select(`
      id,
      tipe,
      jumlah,
      stok_sebelum,
      stok_sesudah,
      keterangan,
      created_at,
      barang:barang_id (id, kode_barang, nama_barang, kategori, satuan),
      petugas:user_id (id, nama_pengguna, email)
    `)
    .single();

  if (error) throw error;
  return data;
}

async function findAllMovements({ tipe = '', barang_id = '', startDate = '', endDate = '', limit = 250 } = {}) {
  const supabase = getDbClient();

  let query = supabase
    .from('stock_movements')
    .select(`
      id,
      tipe,
      jumlah,
      stok_sebelum,
      stok_sesudah,
      keterangan,
      created_at,
      barang:barang_id (id, kode_barang, nama_barang, kategori, satuan),
      petugas:user_id (id, nama_pengguna, email)
    `)
    .order('created_at', { ascending: false })
    .limit(limit);

  if (tipe) {
    query = query.eq('tipe', tipe);
  }

  if (barang_id) {
    query = query.eq('barang_id', barang_id);
  }

  if (startDate) {
    query = query.gte('created_at', `${startDate}T00:00:00+07:00`);
  }

  if (endDate) {
    query = query.lte('created_at', `${endDate}T23:59:59.999+07:00`);
  }

  const { data, error } = await query;
  if (error) throw error;
  return data || [];
}

async function findMovementsForAnalytics({
  tipe = '',
  startDateIso = '',
  endDateIso = '',
  limit = CHATBOT_MAX_QUERY_ROWS
} = {}) {
  const table = assertAllowedTable('stock_movements');
  const safeLimit = Math.max(1, Number(limit) || CHATBOT_MAX_QUERY_ROWS);
  const supabase = getDbClient();

  // Hanya baca kolom analitik; tanpa keterangan dan tanpa relasi petugas/users/email
  let query = supabase
    .from(table)
    .select(`
      id,
      barang_id,
      tipe,
      jumlah,
      stok_sebelum,
      stok_sesudah,
      created_at,
      barang:barang_id (id, kode_barang, nama_barang, kategori, satuan)
    `)
    .order('created_at', { ascending: false })
    .limit(safeLimit + 1);

  if (tipe) {
    query = query.eq('tipe', tipe);
  }
  if (startDateIso) {
    query = query.gte('created_at', startDateIso);
  }
  if (endDateIso) {
    query = query.lte('created_at', endDateIso);
  }

  const { data, error } = await query;
  if (error) throw error;

  const list = data || [];
  const isTruncated = list.length > safeLimit;

  return {
    rows: isTruncated ? list.slice(0, safeLimit) : list,
    isTruncated,
    limit: safeLimit
  };
}

module.exports = {
  updateBarangStockOptimistic,
  updateBarangDipinjamOptimistic,
  createMovement,
  findAllMovements,
  findMovementsForAnalytics
};