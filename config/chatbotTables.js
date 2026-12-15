const AppError = require('../utils/AppError');

// ASUMSI PRD 9: Daftar putih tabel yang boleh diakses chatbot (hanya baca)
const ALLOWED_CHATBOT_TABLES = Object.freeze(['barang', 'peminjaman', 'stock_movements']);

// Daftar tabel sensitif yang dilarang keras diakses oleh chatbot dalam kondisi apa pun
const FORBIDDEN_CHATBOT_TABLES = Object.freeze(['users', 'chatbot_custom_key']);

// Batas maksimum baris per kueri analitik chatbot (mengambil limit + 1 untuk deteksi pemotongan)
const CHATBOT_MAX_QUERY_ROWS = 500;

const ALLOWED_TABLE_SET = new Set(ALLOWED_CHATBOT_TABLES);
const FORBIDDEN_TABLE_SET = new Set(FORBIDDEN_CHATBOT_TABLES);

function assertAllowedTable(tableName) {
  const normalized = typeof tableName === 'string' ? tableName.trim().toLowerCase() : '';

  if (!normalized || FORBIDDEN_TABLE_SET.has(normalized) || !ALLOWED_TABLE_SET.has(normalized)) {
    throw new AppError('Akses tabel tidak diizinkan untuk asisten.', 403);
  }

  return normalized;
}

module.exports = {
  ALLOWED_CHATBOT_TABLES,
  FORBIDDEN_CHATBOT_TABLES,
  CHATBOT_MAX_QUERY_ROWS,
  assertAllowedTable
};
