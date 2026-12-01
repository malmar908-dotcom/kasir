import { useEffect, useState } from "react";
import { api, rupiah } from "../api.js";

export default function Laporan() {
  const [data, setData] = useState(null);
  const [riwayat, setRiwayat] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([api("/reports/summary"), api("/transactions")])
      .then(([s, r]) => {
        setData(s);
        setRiwayat(r);
      })
      .catch((e) => setError(e.message));
  }, []);

  if (error) return <p className="error">{error}</p>;
  if (!data) return <p>Memuat...</p>;

  return (
    <div className="stack">
      <div className="stats">
        <div className="card stat">
          <span>Omzet hari ini</span>
          <strong>{rupiah(data.hariIni.omzet)}</strong>
        </div>
        <div className="card stat">
          <span>Transaksi hari ini</span>
          <strong>{data.hariIni.jumlahTransaksi}</strong>
        </div>
      </div>

      <div className="two">
        <div className="card">
          <h3>Produk terlaris</h3>
          {data.terlaris.length === 0 && <p className="hint">Belum ada penjualan.</p>}
          <ol>
            {data.terlaris.map((t) => (
              <li key={t.nama}>{t.nama} — {t.qty} terjual</li>
            ))}
          </ol>
        </div>
        <div className="card">
          <h3>Stok menipis (≤ 10)</h3>
          {data.stokMenipis.length === 0 && <p className="hint">Semua stok aman.</p>}
          <ul>
            {data.stokMenipis.map((p) => (
              <li key={p.id}>{p.nama} — sisa {p.stok}</li>
            ))}
          </ul>
        </div>
      </div>

      <div className="card">
        <h3>Riwayat transaksi terakhir</h3>
        <table>
          <thead>
            <tr><th>Kode</th><th>Waktu</th><th>Kasir</th><th className="num">Total</th></tr>
          </thead>
          <tbody>
            {riwayat.map((t) => (
              <tr key={t.id}>
                <td>{t.kode}</td>
                <td>{new Date(t.createdAt).toLocaleString("id-ID")}</td>
                <td>{t.user.nama}</td>
                <td className="num">{rupiah(t.total)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
