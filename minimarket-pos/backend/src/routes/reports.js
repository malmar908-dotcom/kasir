const express = require("express");
const prisma = require("../db");
const asyncHandler = require("../asyncHandler");
const { tglLokal, parseRange } = require("../range");
const { requireAuth, requireRole } = require("../middleware");

const router = express.Router();
router.use(requireAuth);

// Ringkasan hari ini + produk terlaris + stok menipis (admin & owner)
router.get(
  "/summary",
  requireRole("admin", "owner"),
  asyncHandler(async (_req, res) => {
    const awalHari = new Date();
    awalHari.setHours(0, 0, 0, 0);

    const [agg, terlaris, stokMenipis] = await Promise.all([
      prisma.transaction.aggregate({
        where: { createdAt: { gte: awalHari } },
        _sum: { total: true },
        _count: true,
      }),
      prisma.transactionItem.groupBy({
        by: ["namaProduk"],
        _sum: { qty: true },
        orderBy: { _sum: { qty: "desc" } },
        take: 5,
      }),
      prisma.product.findMany({
        where: { aktif: true, stok: { lte: 10 } },
        orderBy: { stok: "asc" },
        take: 10,
      }),
    ]);

    res.json({
      hariIni: { omzet: agg._sum.total || 0, jumlahTransaksi: agg._count },
      terlaris: terlaris.map((t) => ({ nama: t.namaProduk, qty: t._sum.qty })),
      stokMenipis,
    });
  })
);

// Dashboard keuangan: HANYA owner (ada data modal & laba).
// Query: ?from=YYYY-MM-DD&to=YYYY-MM-DD (default: awal bulan sampai hari ini)
router.get(
  "/owner",
  requireRole("owner"),
  asyncHandler(async (req, res) => {
    const sekarang = new Date();
    const from =
      req.query.from || tglLokal(new Date(sekarang.getFullYear(), sekarang.getMonth(), 1));
    const to = req.query.to || tglLokal(sekarang);

    let range;
    try {
      range = parseRange({ from, to });
    } catch (e) {
      return res.status(400).json({ error: e.message });
    }

    const [transaksi, pengeluaran, produk] = await Promise.all([
      prisma.transaction.findMany({
        where: { createdAt: range },
        select: {
          total: true,
          createdAt: true,
          items: {
            select: {
              namaProduk: true,
              qty: true,
              subtotal: true,
              hargaBeli: true,
              product: { select: { hargaBeli: true } },
            },
          },
        },
      }),
      prisma.expense.findMany({
        where: { tanggal: range },
        select: { kategori: true, jumlah: true, tanggal: true },
      }),
      prisma.product.findMany({ where: { aktif: true }, orderBy: { stok: "asc" } }),
    ]);

    // Penjualan: omset, modal barang terjual (HPP), rekap harian, produk terlaris
    let omset = 0;
    let hpp = 0;
    const harian = new Map();
    const laris = new Map();
    const ambilHari = (tgl) => {
      const k = tglLokal(tgl);
      if (!harian.has(k)) harian.set(k, { tanggal: k, omset: 0, transaksi: 0, pengeluaran: 0 });
      return harian.get(k);
    };

    for (const t of transaksi) {
      omset += t.total;
      const h = ambilHari(t.createdAt);
      h.omset += t.total;
      h.transaksi += 1;

      for (const it of t.items) {
        // Transaksi lama (sebelum ada snapshot) memakai harga beli produk saat ini
        hpp += it.qty * (it.hargaBeli || it.product.hargaBeli);
        const l = laris.get(it.namaProduk) || { nama: it.namaProduk, qty: 0, omset: 0 };
        l.qty += it.qty;
        l.omset += it.subtotal;
        laris.set(it.namaProduk, l);
      }
    }

    // Pengeluaran operasional
    let totalPengeluaran = 0;
    const perKategori = new Map();
    for (const e of pengeluaran) {
      totalPengeluaran += e.jumlah;
      ambilHari(e.tanggal).pengeluaran += e.jumlah;
      perKategori.set(e.kategori, (perKategori.get(e.kategori) || 0) + e.jumlah);
    }

    // Stok
    const nilaiModal = produk.reduce((s, p) => s + p.stok * p.hargaBeli, 0);
    const nilaiJual = produk.reduce((s, p) => s + p.stok * p.hargaJual, 0);

    const labaKotor = omset - hpp;

    res.json({
      periode: { from, to },
      ringkasan: {
        omset,
        jumlahTransaksi: transaksi.length,
        hpp,
        labaKotor,
        pengeluaran: totalPengeluaran,
        labaBersih: labaKotor - totalPengeluaran,
      },
      harian: [...harian.values()].sort((a, b) => (a.tanggal < b.tanggal ? 1 : -1)),
      terlaris: [...laris.values()].sort((a, b) => b.qty - a.qty).slice(0, 5),
      pengeluaranPerKategori: [...perKategori.entries()]
        .map(([kategori, jumlah]) => ({ kategori, jumlah }))
        .sort((a, b) => b.jumlah - a.jumlah),
      stok: {
        jumlahProduk: produk.length,
        nilaiModal,
        nilaiJual,
        menipis: produk.filter((p) => p.stok > 0 && p.stok <= 10).length,
        habis: produk.filter((p) => p.stok === 0).length,
        daftar: produk.map((p) => ({
          id: p.id,
          barcode: p.barcode,
          nama: p.nama,
          stok: p.stok,
          hargaBeli: p.hargaBeli,
          hargaJual: p.hargaJual,
        })),
      },
    });
  })
);

module.exports = router;
