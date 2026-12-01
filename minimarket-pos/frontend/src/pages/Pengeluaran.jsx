import { useEffect, useState } from "react";
import { api, rupiah } from "../api.js";

const KATEGORI = ["Gaji", "Listrik & Air", "Sewa", "Transport", "Perawatan", "Lain-lain"];
const hariIni = () => new Date().toLocaleDateString("sv-SE");
const kosong = () => ({ tanggal: hariIni(), kategori: KATEGORI[0], keterangan: "", jumlah: "" });

export default function Pengeluaran() {
  const [list, setList] = useState([]);
  const [form, setForm] = useState(kosong());
  const [error, setError] = useState("");

  async function muat() {
    setList(await api("/expenses"));
  }

  useEffect(() => {
    muat().catch((e) => setError(e.message));
  }, []);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function simpan(e) {
    e.preventDefault();
    setError("");
    try {
      await api("/expenses", {
        method: "POST",
        body: { ...form, jumlah: Number(form.jumlah) },
      });
      setForm(kosong());
      await muat();
    } catch (err) {
      setError(err.message);
    }
  }

  async function hapus(x) {
    if (!confirm(`Hapus pengeluaran "${x.keterangan}"?`)) return;
    try {
      await api(`/expenses/${x.id}`, { method: "DELETE" });
      await muat();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="stack">
      <form className="card form" onSubmit={simpan}>
        <h3>Catat Pengeluaran</h3>
        <p className="hint">
          Untuk biaya operasional (gaji, listrik, sewa, dll). Modal belanja barang tidak perlu dicatat
          di sini, karena sudah dihitung otomatis dari harga beli produk.
        </p>
        <div className="form-grid">
          <label>
            Tanggal
            <input type="date" value={form.tanggal} onChange={set("tanggal")} required />
          </label>
          <label>
            Kategori
            <select value={form.kategori} onChange={set("kategori")}>
              {KATEGORI.map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          </label>
          <label>
            Jumlah (Rp)
            <input type="number" min="1" value={form.jumlah} onChange={set("jumlah")} required />
          </label>
        </div>
        <label>
          Keterangan
          <input value={form.keterangan} onChange={set("keterangan")} placeholder="mis. Listrik bulan November" required />
        </label>
        {error && <p className="error">{error}</p>}
        <div className="actions">
          <button className="primary">Simpan</button>
        </div>
      </form>

      <div className="card">
        <h3>Riwayat Pengeluaran</h3>
        {list.length === 0 ? (
          <p className="hint">Belum ada pengeluaran.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Tanggal</th>
                <th>Kategori</th>
                <th>Keterangan</th>
                <th className="num">Jumlah</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {list.map((x) => (
                <tr key={x.id}>
                  <td>{new Date(x.tanggal).toLocaleDateString("sv-SE")}</td>
                  <td>{x.kategori}</td>
                  <td>{x.keterangan}</td>
                  <td className="num">{rupiah(x.jumlah)}</td>
                  <td className="num">
                    <button onClick={() => hapus(x)}>Hapus</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
