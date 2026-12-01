import { useState } from "react";
import { getAuth, setAuth } from "./api.js";
import Login from "./pages/Login.jsx";
import Kasir from "./pages/Kasir.jsx";
import Produk from "./pages/Produk.jsx";
import Pengeluaran from "./pages/Pengeluaran.jsx";
import Laporan from "./pages/Laporan.jsx";
import Owner from "./pages/Owner.jsx";

// Menu yang boleh dibuka tiap role
const MENU = {
  kasir: [{ id: "kasir", label: "Kasir" }],
  admin: [
    { id: "kasir", label: "Kasir" },
    { id: "produk", label: "Produk" },
    { id: "pengeluaran", label: "Pengeluaran" },
    { id: "laporan", label: "Laporan" },
  ],
  owner: [{ id: "owner", label: "Dashboard Owner" }],
};

export default function App() {
  const [auth, setAuthState] = useState(getAuth());
  const [page, setPage] = useState("");

  if (!auth) {
    return (
      <Login
        onLogin={(a) => {
          setAuth(a);
          setAuthState(a);
          setPage("");
        }}
      />
    );
  }

  const menu = MENU[auth.user.role] || MENU.kasir;
  // Kalau halaman yang dipilih tidak boleh untuk role ini, pakai menu pertama
  const current = menu.some((m) => m.id === page) ? page : menu[0].id;

  function logout() {
    setAuth(null);
    setAuthState(null);
    setPage("");
  }

  return (
    <div className="app">
      <header className="topbar no-print">
        <strong>🛒 Kasir Minimarket</strong>
        <nav>
          {menu.map((m) => (
            <button
              key={m.id}
              className={current === m.id ? "active" : ""}
              onClick={() => setPage(m.id)}
            >
              {m.label}
            </button>
          ))}
        </nav>
        <span className="who">
          {auth.user.nama} ({auth.user.role}) <button onClick={logout}>Keluar</button>
        </span>
      </header>

      <main>
        {current === "kasir" && <Kasir />}
        {current === "produk" && <Produk />}
        {current === "pengeluaran" && <Pengeluaran />}
        {current === "laporan" && <Laporan />}
        {current === "owner" && <Owner />}
      </main>
    </div>
  );
}
