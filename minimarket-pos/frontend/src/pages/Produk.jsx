import { useEffect, useState } from "react";
import { api, rupiah } from "../api.js";

const kosong = { barcode: "", nama: "", categoryId: "", hargaBeli: 0, hargaJual: 0, stok: 0 };

export default function Produk() {
  const [list, setList] = useState([]);
  const [kategori, setKategori] = useState([]);
  const [form, setForm] = useState(kosong);
  const [editId, setEditId] = useState(null);
  const [error, setError] = useState("");

  async function muat() {
    setList(await api("/products"));
    setKategori(await api("/products/categories"));
  }

  useEffect(() => {
    muat().catch((e) => setError(e.message));
  }, []);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function simpan(e) {
    e.preventDefault();
    setError("");
    const body = {
      ...form,
      categoryId: form.categoryId ? Number(form.categoryId) : null,
      hargaBeli: Number(form.hargaBeli),
      hargaJual: Number(form.hargaJual),
      stok: Number(form.stok),
    };
    try {
      if (editId) await api(`/products/${editId}`, { method: "PUT", body });
      else await api("/products", { method: "POST", body });
      setForm(kosong);
      setEditId(null);
      await muat();
    } catch (err) {
      setError(err.message);
    }
  }

  function edit(p) {
    setEditId(p.id);
    setForm({
      barcode: p.barcode,
      nama: p.nama,
      categoryId: p.categoryId ?? "",
      hargaBeli: p.hargaBeli,
      hargaJual: p.hargaJual,
      stok: p.stok,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function hapus(p) {
    if (!confirm(`Hapus produk "${p.nama}"?`)) return;
    try {
      await api(`/products/${p.id}`, { method: "DELETE" });
      await muat();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="stack">
      <form className="card form" onSubmit={simpan}>
        <h3>{editId ? "Ubah Produk" : "Tambah Produk"}</h3>
        <div className="form-grid">
          <label>Barcode<input value={form.barcode} onChange={set("barcode")} required /></label>
          <label>Nama<input value={form.nama} onChange={set("nama")} required /></label>
          <label>
            Kategori
            <select value={form.categoryId} onChange={set("categoryId")}>
              <option value="">-</option>
              {kategori.map((k) => (
                <option key={k.id} value={k.id}>{k.nama}</option>
              ))}
            </select>
          </label>
          <label>Harga beli<input type="number" min="0" value={form.hargaBeli} onChange={set("hargaBeli")} /></label>
          <label>Harga jual<input type="number" min="0" value={form.hargaJual} onChange={set("hargaJual")} required /></label>
          <label>Stok<input type="number" min="0" value={form.stok} onChange={set("stok")} /></label>
        </div>
        {error && <p className="error">{error}</p>}
        <div className="actions">
          <button className="primary">{editId ? "Simpan Perubahan" : "Tambah"}</button>
          {editId && (
            <button type="button" onClick={() => { setEditId(null); setForm(kosong); }}>
              Batal
            </button>
          )}
        </div>
      </form>

      <div className="card">
        <table>
          <thead>
            <tr>
              <th>Barcode</th><th>Nama</th><th>Kategori</th>
              <th className="num">Harga Jual</th><th className="num">Stok</th><th></th>
            </tr>
          </thead>
          <tbody>
            {list.map((p) => (
              <tr key={p.id}>
                <td>{p.barcode}</td>
                <td>{p.nama}</td>
                <td>{p.category?.nama || "-"}</td>
                <td className="num">{rupiah(p.hargaJual)}</td>
                <td className="num">{p.stok}</td>
                <td className="num">
                  <button onClick={() => edit(p)}>Ubah</button>{" "}
                  <button onClick={() => hapus(p)}>Hapus</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
