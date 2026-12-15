const { getDbClient } = require('../config/db');
const { assertAllowedTable, CHATBOT_MAX_QUERY_ROWS } = require('../config/chatbotTables');

const SELECT_PEMINJAMAN = `
  id,
  barang_id,
  peminjam,
  jumlah,
  keterangan,
  status,
  borrowed_at,
  returned_at,
  barang:barang_id (id, kode_barang, nama_barang, kategori, satuan, stok_sistem, stok_dipinjam),
  petugas:user_id (id, nama_pengguna)
`;

async function findActive({ barang_id = '' } = {}) {
  const supabase = getDbClient();
  let query = supabase
    .from('peminjaman')
    .select(SELECT_PEMINJAMAN)
    .eq('status', 'DIPINJAM')
    .order('borrowed_at', { ascending: true });

  if (barang_id) {
    query = query.eq('barang_id', barang_id);
  }

  const { data, error } = await query;
  if (error) throw error;
  return data || [];
}

async function findById(id) {
  const supabase = getDbClient();
  const { data, error } = await supabase
    .from('peminjaman')
    .select(SELECT_PEMINJAMAN)
    .eq('id', id)
    .maybeSingle();

  if (error) throw error;
  return data;
}

async function create({ barang_id, user_id, peminjam, jumlah, keterangan }) {
  const supabase = getDbClient();
  const { data, error } = await supabase
    .from('peminjaman')
    .insert([
      {
        barang_id,
        user_id,
        peminjam,
        jumlah,
        keterangan: keterangan || null,
        status: 'DIPINJAM'
      }
    ])
    .select(SELECT_PEMINJAMAN)
    .single();

  if (error) throw error;
  return data;
}

async function markReturnedOptimistic(id) {
  const supabase = getDbClient();
  const { data, error } = await supabase
    .from('peminjaman')
    .update({
      status: 'DIKEMBALIKAN',
      returned_at: new Date().toISOString()
    })
    .eq('id', id)
    .eq('status', 'DIPINJAM')
    .select(SELECT_PEMINJAMAN)
    .maybeSingle();

  if (error) throw error;
  return data;
}

async function findHistoryForAnalytics({
  startDateIso = '',
  endDateIso = '',
  status = '',
  limit = CHATBOT_MAX_QUERY_ROWS
} = {}) {
  const table = assertAllowedTable('peminjaman');
  const safeLimit = Math.max(1, Number(limit) || CHATBOT_MAX_QUERY_ROWS);
  const supabase = getDbClient();

  // Hanya baca kolom yang diperlukan untuk analitik; tanpa keterangan dan tanpa relasi tabel users
  let query = supabase
    .from(table)
    .select(`
      id,
      barang_id,
      peminjam,
      jumlah,
      status,
      borrowed_at,
      returned_at,
      barang:barang_id (id, kode_barang, nama_barang, kategori, satuan)
    `)
    .order('borrowed_at', { ascending: false })
    .limit(safeLimit + 1);

  if (status) {
    query = query.eq('status', status);
  }
  if (startDateIso) {
    query = query.gte('borrowed_at', startDateIso);
  }
  if (endDateIso) {
    query = query.lte('borrowed_at', endDateIso);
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
  findActive,
  findHistoryForAnalytics,
  findById,
  create,
  markReturnedOptimistic
};