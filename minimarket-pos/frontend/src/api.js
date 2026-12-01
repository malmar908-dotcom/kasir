// Helper kecil untuk panggil API backend + otomatis sertakan token login.

export function getAuth() {
  try {
    return JSON.parse(localStorage.getItem("auth")) || null;
  } catch {
    return null;
  }
}

export function setAuth(auth) {
  if (auth) localStorage.setItem("auth", JSON.stringify(auth));
  else localStorage.removeItem("auth");
}

export async function api(path, { method = "GET", body } = {}) {
  const auth = getAuth();
const BASE_URL = "https://kasir-production-bedc6222.up.railway.app";
const res = await fetch(`${BASE_URL}/api${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(auth && { Authorization: `Bearer ${auth.token}` }),
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && auth) {
    setAuth(null);
    window.location.reload();
  }
  if (!res.ok) throw new Error(data.error || "Terjadi kesalahan");
  return data;
}

export const rupiah = (n) => "Rp " + Number(n || 0).toLocaleString("id-ID");
