require("dotenv").config();
const express = require("express");
const cors = require("cors");

const app = express();
app.use(cors({ origin: ["http://localhost:5173", "https://kasir-blush-ten.vercel.app"] }));
app.use(express.json());

app.get("/api/health", (_req, res) => res.json({ ok: true }));
app.use("/api/auth", require("./routes/auth"));
app.use("/api/products", require("./routes/products"));
app.use("/api/transactions", require("./routes/transactions"));
app.use("/api/reports", require("./routes/reports"));
app.use("/api/expenses", require("./routes/expenses"));

// Handler error terakhir
app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: "Terjadi kesalahan di server" });
});

// Cegah server mati kalau ada error async yang tidak tertangkap
process.on("unhandledRejection", (err) => console.error("Unhandled rejection:", err));

const port = process.env.PORT || 4000;
app.listen(port, () => console.log(`API jalan di http://localhost:${port}`));
