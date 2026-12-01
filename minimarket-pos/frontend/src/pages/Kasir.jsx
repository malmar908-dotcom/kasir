import { useEffect, useRef, useState } from "react";
import { api, rupiah } from "../api.js";

export default function Kasir() {
  const [scan, setScan] = useState("");
  const [produk, setProduk] = useState([]);
  const [cart, setCart] = useState([]); // [{ product, qty }]
  const [bayar, setBayar] = useState("");
  const [error, setError] = useState("");
  const [struk, setStruk] = useState(null);
  const scanRef = useRef(null);

  const total = cart.reduce((s, it) => s + it.product.hargaJual * it.qty, 0);
  const bayarNum = Number(bayar) || 0;
  const kembalian = bayarNum - total;

  useEffect(() => {
    scanRef.current?.focus();
  }, [struk]);

  // Cari produk saat mengetik (nama atau barcode)
  useEffect(() => {
    const t = setTimeout(async () => {
      try {
        setProduk(await api(`/products?q=${encodeURIComponent(scan.trim())}`));
      } catch (e) {
        setError(e.message);
      }
    }, 200);
    return () => clearTimeout(t);
  }, [scan]);

  function tambah(product) {
    setError("");
    setCart((c) => {
      const ada = c.find((it) => it.product.id === product.id);
      if (ada) {
        return c.map((it) => (it.product.id === product.id ? { ...it, qty: it.qty + 1 } : it));
      }
      return [...c, { product, qty: 1 }];
    });
  }

  function ubahQty(id, delta) {
    setCart((c) =>
      c
        .map((it) => (it.product.id === id ? { ...it, qty: it.qty + delta } : it))
        .filter((it) => it.qty > 0)
    );
  }

  // Scanner barcode "mengetik" kode lalu menekan Enter
  async function onScanEnter(e) {
    if (e.key !== "Enter" || !scan.trim()) return;
    try {
      const p = await api(`/products/barcode/${encodeURIComponent(scan.trim())}`);
      tambah(p);
      setScan("");
    } catch {
      setError("Barcode tidak ditemukan");
    }
  }

  async function bayarSekarang() {
    setError("");
    try {
      const trx = await api("/transactions", {
        method: "POST",
        body: {
          items: cart.map((it) => ({ productId: it.product.id, qty: it.qty })),
          bayar: bayarNum,
        },
      });
      setStruk(trx);
      setCart([]);
      setBayar("");
      setScan("");
    } catch (e) {
      setError(e.message);
    }
  }

  if (struk) {
    return (
      <div className="struk-wrap">
        <div className="struk" id="struk">
          <h3>MINIMARKET</h3>
          <p className="center">{struk.kode}</p>
          <p className="center">{new Date(struk.createdAt).toLocaleString("id-ID")}</p>
          <p className="center">Kasir: {struk.user.nama}</p>
          <hr />
          {struk.items.map((it) => (
            <div key={it.id} className="row">
              <span>
                {it.namaProduk} <small>{it.qty} x {rupiah(it.hargaSatuan)}</small>
              </span>
              <span>{rupiah(it.subtotal)}</span>
            </div>
          ))}
          <hr />
          <div className="row"><b>Total</b><b>{rupiah(struk.total)}</b></div>
          <div className="row"><span>Bayar</span><span>{rupiah(struk.bayar)}</span></div>
          <div className="row"><span>Kembalian</span><span>{rupiah(struk.kembalian)}</span></div>
          <p className="center">Terima kasih!</p>
        </div>
        <div className="no-print actions">
          <button className="primary" onClick={() => window.print()}>Cetak Struk</button>
          <button onClick={() => setStruk(null)}>Transaksi Baru</button>
        </div>
      </div>
    );
  }

  return (
    <div className="kasir">
      <section className="card">
        <input
          ref={scanRef}
          className="scan"
          placeholder="Scan barcode atau ketik nama produk, lalu Enter"
          value={scan}
          onChange={(e) => setScan(e.target.value)}
          onKeyDown={onScanEnter}
        />
        <div className="grid">
          {produk.map((p) => (
            <button key={p.id} className="produk" onClick={() => tambah(p)} disabled={p.stok <= 0}>
              <b>{p.nama}</b>
              <span>{rupiah(p.hargaJual)}</span>
              <small>stok {p.stok}</small>
            </button>
          ))}
        </div>
      </section>

      <section className="card">
        <h3>Keranjang</h3>
        {cart.length === 0 && <p className="hint">Belum ada barang.</p>}
        {cart.map((it) => (
          <div key={it.product.id} className="cart-row">
            <div>
              <b>{it.product.nama}</b>
              <div className="hint">{rupiah(it.product.hargaJual)}</div>
            </div>
            <div className="qty">
              <button onClick={() => ubahQty(it.product.id, -1)}>−</button>
              <span>{it.qty}</span>
              <button onClick={() => ubahQty(it.product.id, 1)}>+</button>
            </div>
            <div className="sub">{rupiah(it.product.hargaJual * it.qty)}</div>
          </div>
        ))}

        <div className="total">
          <span>Total</span>
          <strong>{rupiah(total)}</strong>
        </div>

        <label>
          Uang bayar
          <input
            type="number"
            min="0"
            value={bayar}
            onChange={(e) => setBayar(e.target.value)}
            placeholder="0"
          />
        </label>
        <div className="quick">
          {[total, 50000, 100000].map((n, i) => (
            <button key={i} onClick={() => setBayar(String(n))} disabled={n <= 0}>
              {i === 0 ? "Uang pas" : rupiah(n)}
            </button>
          ))}
        </div>

        <div className="total">
          <span>Kembalian</span>
          <strong>{bayarNum >= total && total > 0 ? rupiah(kembalian) : "-"}</strong>
        </div>

        {error && <p className="error">{error}</p>}
        <button
          className="primary big"
          disabled={cart.length === 0 || bayarNum < total}
          onClick={bayarSekarang}
        >
          Bayar
        </button>
      </section>
    </div>
  );
}
