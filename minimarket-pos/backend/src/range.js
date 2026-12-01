const FORMAT = /^\d{4}-\d{2}-\d{2}$/;
const pad = (n) => String(n).padStart(2, "0");

// Date -> "YYYY-MM-DD" (zona waktu lokal server)
function tglLokal(d = new Date()) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

// { from: "2026-11-01", to: "2026-11-23" } -> filter Prisma { gte, lte }
function parseRange({ from, to }) {
  const range = {};
  if (from) {
    if (!FORMAT.test(from)) throw new Error("Format tanggal awal harus YYYY-MM-DD");
    range.gte = new Date(`${from}T00:00:00`);
    if (isNaN(range.gte)) throw new Error("Tanggal awal tidak valid");
  }
  if (to) {
    if (!FORMAT.test(to)) throw new Error("Format tanggal akhir harus YYYY-MM-DD");
    range.lte = new Date(`${to}T23:59:59.999`);
    if (isNaN(range.lte)) throw new Error("Tanggal akhir tidak valid");
  }
  return range;
}

module.exports = { tglLokal, parseRange };
