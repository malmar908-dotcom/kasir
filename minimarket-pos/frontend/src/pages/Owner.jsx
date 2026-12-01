import { useEffect, useState } from "react";
import { api, rupiah } from "../api.js";
import "../owner.css";

// Date -> "YYYY-MM-DD" (zona waktu lokal)
const fmt = (d) => d.toLocaleDateString("sv-SE");

function hariLalu(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return fmt(d);
}

function awalBulan() {
  const d = new Date();
  return fmt(new Date(d.getFullYear(), d.getMonth(), 1));
}

export default function Owner() {
  const [from, setFrom] = useState(awalBulan());
  const [to, setTo] = useState(fmt(new Date()));
  const [data, setData] = useState(null);
  const [pengeluaran, setPengeluaran] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let batal = false;
    setLoading(true);
    setError("");
    const q = `from=${from}&to=${to}`;
    Promise.all([api(`/reports/owner?${q}`), api(`/expenses?${q}`)])
      .then(([d, e]) => {
        if (batal) return;
        setData(d);
        setPengeluaran(e);
      })
      .catch((e) => !batal && setError(e.message))
      .finally(() => !batal && setLoading(false));
    return () => {
      batal = true;
    };
  }, [from, to]);

  function preset(dari) {
    setFrom(dari);
    setTo(fmt(new Date()));
  }

  const r = data?.ringkasan;
  const kelasLaba = (n) => (n >= 0 ? "pos" : "neg");

  return (
    <div className="stack">
      <div className="card filters">
        <label>
          Dari
          <input type="date" value={from} max={to} onChange={(e) => e.target.value && setFrom(e.target.value)} />
        </label>
        <label>
          Sampai
          <input type="date" value={to} min={from} onChange={(e) => e.target.value && setTo(e.target.value)} />
        </label>
        <div className="presets">
          <button onClick={() => preset(fmt(new Date()))}>Hari ini</button>
          <button onClick={() => preset(hariLalu(6))}>7 hari</button>
          <button onClick={() => preset(awalBulan())}>Bulan ini</button>
        </div>
        {loading && <span className="hint">Memuat...</span>}
      </div>

      {error && <p className="error">{error}</p>}

      {data && (
        <>
          <div className="stats3">
            <div className="card stat">
              <span>Omset (pemasukan)</span>
              <strong>{rupiah(r.omset)}</strong>
              <small>{r.jumlahTransaksi} transaksi</small>
            </div>
            <div className="card stat">
              <span>Modal barang terjual</span>
              <strong>{rupiah(r.hpp)}</strong>
              <small>dari harga beli produk</small>
            </div>
            <div className="card stat">
              <span>Laba kotor</span>
              <strong className={kelasLaba(r.labaKotor)}>{rupiah(r.labaKotor)}</strong>
              <small>omset − modal barang</small>
            </div>
            <div className="card stat">
              <span>Pengeluaran operasional</span>
              <strong>{rupiah(r.pengeluaran)}</strong>
              <small>gaji, listrik, sewa, dll</small>
            </div>
            <div className="card stat">
              <span>Laba bersih</span>
              <strong className={kelasLaba(r.labaBersih)}>{rupiah(r.labaBersih)}</strong>
              <small>laba kotor − pengeluaran</small>
            </div>
            <div className="card stat">
              <span>Nilai stok (modal)</span>
              <strong>{rupiah(data.stok.nilaiModal)}</strong>
              <small>jika dijual: {rupiah(data.stok.nilaiJual)}</small>
            </div>
          </div>

          <div className="two">
            <div className="card">
              <h3>Produk terlaris</h3>
              {data.terlaris.length === 0 && <p className="hint">Belum ada penjualan di periode ini.</p>}
              <ol>
                {data.terlaris.map((t) => (
                  <li key={t.nama}>
                    {t.nama} — {t.qty} terjual ({rupiah(t.omset)})
                  </li>
                ))}
              </ol>
            </div>
            <div className="card">
              <h3>Pengeluaran per kategori</h3>
              {data.pengeluaranPerKategori.length === 0 && (
                <p className="hint">Belum ada pengeluaran di periode ini.</p>
              )}
              <ul>
                {data.pengeluaranPerKategori.map((k) => (
                  <li key={k.kategori}>
                    {k.kategori} — {rupiah(k.jumlah)}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="card">
            <h3>Rekap harian</h3>
            {data.harian.length === 0 ? (
              <p className="hint">Tidak ada data di periode ini.</p>
            ) : (
              <div className="scroll">
                <table>
                  <thead>
                    <tr>
                      <th>Tanggal</th>
                      <th className="num">Transaksi</th>
                      <th className="num">Omset</th>
                      <th className="num">Pengeluaran</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.harian.map((h) => (
                      <tr key={h.tanggal}>
                        <td>{h.tanggal}</td>
                        <td className="num">{h.transaksi}</td>
                        <td className="num">{rupiah(h.omset)}</td>
                        <td className="num">{rupiah(h.pengeluaran)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="card">
            <h3>Daftar pengeluaran</h3>
            {pengeluaran.length === 0 ? (
              <p className="hint">Belum ada pengeluaran di periode ini.</p>
            ) : (
              <div className="scroll">
                <table>
                  <thead>
                    <tr>
                      <th>Tanggal</th>
                      <th>Kategori</th>
                      <th>Keterangan</th>
                      <th className="num">Jumlah</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pengeluaran.map((e) => (
                      <tr key={e.id}>
                        <td>{fmt(new Date(e.tanggal))}</td>
                        <td>{e.kategori}</td>
                        <td>{e.keterangan}</td>
                        <td className="num">{rupiah(e.jumlah)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="stats4">
            <div className="card stat">
              <span>Jumlah produk</span>
              <strong>{data.stok.jumlahProduk}</strong>
            </div>
            <div className="card stat">
              <span>Stok menipis (≤ 10)</span>
              <strong>{data.stok.menipis}</strong>
            </div>
            <div className="card stat">
              <span>Stok habis</span>
              <strong className={data.stok.habis > 0 ? "neg" : ""}>{data.stok.habis}</strong>
            </div>
            <div className="card stat">
              <span>Potensi laba stok</span>
              <strong className="pos">{rupiah(data.stok.nilaiJual - data.stok.nilaiModal)}</strong>
            </div>
          </div>

          <div className="card">
            <h3>Stok barang</h3>
            <div className="scroll">
              <table>
                <thead>
                  <tr>
                    <th>Barcode</th>
                    <th>Nama</th>
                    <th className="num">Stok</th>
                    <th className="num">Harga beli</th>
                    <th className="num">Harga jual</th>
                    <th className="num">Nilai modal</th>
                  </tr>
                </thead>
                <tbody>
                  {data.stok.daftar.map((p) => (
                    <tr key={p.id} className={p.stok === 0 ? "habis" : p.stok <= 10 ? "low" : ""}>
                      <td>{p.barcode}</td>
                      <td>{p.nama}</td>
                      <td className="num">{p.stok}</td>
                      <td className="num">{rupiah(p.hargaBeli)}</td>
                      <td className="num">{rupiah(p.hargaJual)}</td>
                      <td className="num">{rupiah(p.stok * p.hargaBeli)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
