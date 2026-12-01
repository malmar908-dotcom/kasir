const express = require("express");
const prisma = require("../db");
const { requireAuth } = require("../middleware");

const router = express.Router();
router.use(requireAuth);

function buatKode() {
  const d = new Date();
  const p = (n, l = 2) => String(n).padStart(l, "0");
  const tgl = `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}`;
  const jam = `${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
  const rand = Math.floor(Math.random() * 1000);
  return `TRX-${tgl}-${jam}-${p(rand, 3)}`;
}

// Body: { items: [{ productId, qty }], bayar }
// Total dihitung di server (harga diambil dari database, bukan dari frontend).
router.post("/", async (req, res) => {
  const { items, bayar } = req.body || {};

  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: "Keranjang kosong" });
  }
  for (const it of items) {
    if (!Number.isInteger(it.productId) || !Number.isInteger(it.qty) || it.qty <= 0) {
      return res.status(400).json({ error: "Data item tidak valid" });
    }
  }
  if (!Number.isInteger(bayar) || bayar < 0) {
    return res.status(400).json({ error: "Jumlah bayar tidak valid" });
  }

  // Gabungkan item dengan produk yang sama
  const qtyPerProduk = new Map();
  for (const it of items) {
    qtyPerProduk.set(it.productId, (qtyPerProduk.get(it.productId) || 0) + it.qty);
  }

  try {
    const trx = await prisma.$transaction(async (tx) => {
      const rows = [];
      let total = 0;

      for (const [productId, qty] of qtyPerProduk) {
        const produk = await tx.product.findFirst({ where: { id: productId, aktif: true } });
        if (!produk) throw new Error(`Produk #${productId} tidak ditemukan`);

        // Kurangi stok hanya jika masih cukup (aman dari transaksi bersamaan)
        const hasil = await tx.product.updateMany({
          where: { id: productId, stok: { gte: qty } },
          data: { stok: { decrement: qty } },
        });
        if (hasil.count === 0) {
          throw new Error(`Stok "${produk.nama}" tidak cukup (sisa ${produk.stok})`);
        }

        const subtotal = produk.hargaJual * qty;
        total += subtotal;
        rows.push({
          productId,
          namaProduk: produk.nama,
          qty,
          hargaSatuan: produk.hargaJual,
          hargaBeli: produk.hargaBeli,
          subtotal,
        });
      }

      if (bayar < total) throw new Error("Uang bayar kurang dari total");

      return tx.transaction.create({
        data: {
          kode: buatKode(),
          userId: req.user.id,
          total,
          bayar,
          kembalian: bayar - total,
          items: { create: rows },
        },
        include: { items: true, user: { select: { nama: true } } },
      });
    });

    res.status(201).json(trx);
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

// Riwayat transaksi. Admin lihat semua, kasir hanya miliknya.
router.get("/", async (req, res) => {
  const lihatSemua = req.user.role === "admin" || req.user.role === "owner";
  const where = lihatSemua ? {} : { userId: req.user.id };
  const data = await prisma.transaction.findMany({
    where,
    include: { user: { select: { nama: true } }, items: true },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  res.json(data);
});

module.exports = router;
