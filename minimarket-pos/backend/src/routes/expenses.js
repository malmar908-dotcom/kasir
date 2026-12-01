const express = require("express");
const prisma = require("../db");
const asyncHandler = require("../asyncHandler");
const { parseRange } = require("../range");
const { requireAuth, requireRole } = require("../middleware");

const router = express.Router();
router.use(requireAuth);

// Lihat pengeluaran: admin & owner. Bisa difilter ?from=2026-11-01&to=2026-11-30
router.get(
  "/",
  requireRole("admin", "owner"),
  asyncHandler(async (req, res) => {
    let range;
    try {
      range = parseRange(req.query);
    } catch (e) {
      return res.status(400).json({ error: e.message });
    }
    const data = await prisma.expense.findMany({
      where: { tanggal: range },
      include: { user: { select: { nama: true } } },
      orderBy: { tanggal: "desc" },
      take: 200,
    });
    res.json(data);
  })
);

// Catat pengeluaran: admin saja
router.post(
  "/",
  requireRole("admin"),
  asyncHandler(async (req, res) => {
    const b = req.body || {};
    const kategori = String(b.kategori || "").trim();
    const keterangan = String(b.keterangan || "").trim();
    const jumlah = Number(b.jumlah);

    if (!kategori || !keterangan) {
      return res.status(400).json({ error: "Kategori dan keterangan wajib diisi" });
    }
    if (!Number.isInteger(jumlah) || jumlah <= 0) {
      return res.status(400).json({ error: "Jumlah harus bilangan bulat lebih dari 0" });
    }

    let tanggal = new Date();
    if (b.tanggal) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(b.tanggal)) {
        return res.status(400).json({ error: "Format tanggal harus YYYY-MM-DD" });
      }
      tanggal = new Date(`${b.tanggal}T12:00:00`);
      if (isNaN(tanggal)) return res.status(400).json({ error: "Tanggal tidak valid" });
    }

    const expense = await prisma.expense.create({
      data: { tanggal, kategori, keterangan, jumlah, userId: req.user.id },
    });
    res.status(201).json(expense);
  })
);

router.delete(
  "/:id",
  requireRole("admin"),
  asyncHandler(async (req, res) => {
    try {
      await prisma.expense.delete({ where: { id: Number(req.params.id) } });
      res.json({ ok: true });
    } catch (e) {
      if (e.code === "P2025") return res.status(404).json({ error: "Data tidak ditemukan" });
      throw e;
    }
  })
);

module.exports = router;
