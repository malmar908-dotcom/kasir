const express = require("express");
const prisma = require("../db");
const { requireAuth, requireRole } = require("../middleware");

const router = express.Router();
router.use(requireAuth);

// Daftar produk (kasir & admin). Bisa cari: ?q=indomie
router.get("/", async (req, res) => {
  const q = (req.query.q || "").trim();
  const products = await prisma.product.findMany({
    where: {
      aktif: true,
      ...(q && { OR: [{ nama: { contains: q } }, { barcode: { contains: q } }] }),
    },
    include: { category: true },
    orderBy: { nama: "asc" },
  });
  res.json(products);
});

// Cari berdasarkan barcode persis (dipakai scanner)
router.get("/barcode/:barcode", async (req, res) => {
  const product = await prisma.product.findFirst({
    where: { barcode: req.params.barcode, aktif: true },
  });
  if (!product) return res.status(404).json({ error: "Produk tidak ditemukan" });
  res.json(product);
});

router.get("/categories", async (_req, res) => {
  res.json(await prisma.category.findMany({ orderBy: { nama: "asc" } }));
});

function parseBody(b) {
  return {
    barcode: String(b.barcode || "").trim(),
    nama: String(b.nama || "").trim(),
    categoryId: b.categoryId ? Number(b.categoryId) : null,
    hargaBeli: Number(b.hargaBeli) || 0,
    hargaJual: Number(b.hargaJual),
    stok: Number(b.stok) || 0,
  };
}

function validate(d) {
  if (!d.barcode || !d.nama) return "Barcode dan nama wajib diisi";
  if (!Number.isInteger(d.hargaJual) || d.hargaJual < 0) return "Harga jual tidak valid";
  return null;
}

// Tambah / ubah / hapus produk: admin saja
router.post("/", requireRole("admin"), async (req, res) => {
  const data = parseBody(req.body);
  const err = validate(data);
  if (err) return res.status(400).json({ error: err });

  try {
    res.status(201).json(await prisma.product.create({ data }));
  } catch (e) {
    if (e.code === "P2002") return res.status(409).json({ error: "Barcode sudah dipakai" });
    throw e;
  }
});

router.put("/:id", requireRole("admin"), async (req, res) => {
  const data = parseBody(req.body);
  const err = validate(data);
  if (err) return res.status(400).json({ error: err });

  try {
    res.json(await prisma.product.update({ where: { id: Number(req.params.id) }, data }));
  } catch (e) {
    if (e.code === "P2002") return res.status(409).json({ error: "Barcode sudah dipakai" });
    if (e.code === "P2025") return res.status(404).json({ error: "Produk tidak ditemukan" });
    throw e;
  }
});

// Soft delete: produk disembunyikan, riwayat transaksi tetap aman
router.delete("/:id", requireRole("admin"), async (req, res) => {
  try {
    await prisma.product.update({
      where: { id: Number(req.params.id) },
      data: { aktif: false },
    });
    res.json({ ok: true });
  } catch (e) {
    if (e.code === "P2025") return res.status(404).json({ error: "Produk tidak ditemukan" });
    throw e;
  }
});

module.exports = router;
