import React, { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Plus, Download, Search, Pencil, Trash2, LogOut, LayoutList, BarChart3, X, Wallet, TrendingUp, TrendingDown } from "lucide-react";
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid, PieChart, Pie, Cell, Legend } from "recharts";
import { auth, db } from "./firebase";
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, signInWithPopup, GoogleAuthProvider, signOut } from "firebase/auth";
import { getFirestore, collection, onSnapshot, setDoc, deleteDoc, doc } from "firebase/firestore";

/* ====== TEMPEL firebaseConfig ANDA DI SINI (Firebase Console > Project settings > Your apps > Web) ====== */
const CLOUD = true;
const fb = { auth, db };

const C = { lilac: "#F6F3FF", cream: "#FFFDF9", orange: "#FFB067", ink: "#2D2A32" };
const BULAN = ["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"];
const KATEGORI = ["Makanan","Transportasi","Belanja","Tagihan","Kesehatan","Hiburan","Pendidikan","Lainnya"];
const PIE = ["#FFB067","#B9A4F2","#8FD3C0","#F59DB4","#9CC3F5","#F2D27A","#C9B8A6","#A5A1B0"];
const METODE = {
  "Bank Indonesia": ["BCA","BNI","Mandiri","BRI","BSI","BTN","CIMB Niaga","Danamon","Permata","OCBC","Panin","Maybank","Mega","Sinarmas","SeaBank","Bank Jago","Blu by BCA Digital","Jenius (BTPN)","Line Bank","Allo Bank","Bank Neo Commerce (BNC)","Krom Bank","BJB","Bank DKI","Bank Jatim","Bank Jateng","Bank Daerah Lainnya","Bank Lainnya"],
  "E-Wallet": ["GoPay","ShopeePay","DANA","OVO","LinkAja","i.saku","AstraPay","Sakuku","DOKU","PayPal","E-Wallet Lainnya"],
  "Lainnya": ["Tunai / Cash"],
};

const rp = (n) => "Rp " + Number(n || 0).toLocaleString("id-ID");
const pad = (n) => String(n).padStart(2, "0");
const nowLocal = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const tgl = (at) => { const [d, t] = at.split("T"); const [y, m, dd] = d.split("-"); return `${dd}/${m}/${y} ${t}`; };

/* ---------- Logo kucing ---------- */
const CatLogo = ({ size = 40 }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
    <path d="M10 30 L14 8 L28 18 Z M54 30 L50 8 L36 18 Z" fill={C.orange} />
    <ellipse cx="32" cy="36" rx="22" ry="19" fill={C.orange} />
    <circle cx="24" cy="34" r="2.6" fill={C.ink} /><circle cx="40" cy="34" r="2.6" fill={C.ink} />
    <path d="M29 41 Q32 44 35 41" stroke={C.ink} strokeWidth="2" fill="none" strokeLinecap="round" />
    <path d="M12 38 H4 M12 42 L5 45 M52 38 H60 M52 42 L59 45" stroke={C.ink} strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

/* Maskot kecil untuk dekorasi dashboard */
const CatMascot = ({ size = 76 }) => (
  <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
    <ellipse cx="50" cy="84" rx="31" ry="7" fill="#D9CFF0" opacity=".55" />
    <path d="M20 45 L25 13 L45 31 Q50 29 55 31 L75 13 L80 47 Q86 57 82 70 Q76 88 50 88 Q24 88 18 70 Q14 57 20 45Z" fill="#E9A46E" />
    <path d="M25 23 L29 42 L42 33Z M75 23 L71 42 L58 33Z" fill="#F6C6C0" />
    <ellipse cx="38" cy="56" rx="3" ry="4" fill="#342D35"/><ellipse cx="62" cy="56" rx="3" ry="4" fill="#342D35"/>
    <path d="M46 65 Q50 69 54 65 Q50 73 46 65Z" fill="#A85E62"/>
    <path d="M23 63 L10 60 M23 69 L11 72 M77 63 L90 60 M77 69 L89 72" stroke="#76594D" strokeWidth="2" strokeLinecap="round"/>
    <path d="M34 79 Q50 73 66 79" stroke="#FFF4E8" strokeWidth="5" fill="none" strokeLinecap="round"/>
  </svg>
);

/* ---------- Auth ---------- */
function useAuth() {
  const [user, setUser] = useState(undefined);
  useEffect(() => {
    if (fb) return onAuthStateChanged(fb.auth, (u) => setUser(u ? { uid: u.uid, email: u.email } : null));
    const raw = localStorage.getItem("ml_user");
    setUser(raw ? JSON.parse(raw) : null);
  }, []);
  const login = async (mode, email, pw) => {
    if (fb) return mode === "daftar" ? createUserWithEmailAndPassword(fb.auth, email, pw) : signInWithEmailAndPassword(fb.auth, email, pw);
    const u = { uid: "demo-" + email.toLowerCase(), email }; localStorage.setItem("ml_user", JSON.stringify(u)); setUser(u);
  };
  const google = async () => {
    if (fb) return signInWithPopup(fb.auth, new GoogleAuthProvider());
    const u = { uid: "demo-google", email: "demo@meowledger.local" }; localStorage.setItem("ml_user", JSON.stringify(u)); setUser(u);
  };
  const logout = async () => { if (fb) await signOut(fb.auth); else { localStorage.removeItem("ml_user"); setUser(null); } };
  return { user, login, google, logout };
}

/* ---------- Transaksi (Firestore realtime / localStorage) ---------- */
function useTx(user) {
  const [tx, setTx] = useState([]);
  const key = "ml_tx_" + user.uid;
  useEffect(() => {
    if (fb) return onSnapshot(collection(fb.db, "users", user.uid, "transactions"), (s) => setTx(s.docs.map((d) => ({ ...d.data(), id: d.id }))));
    setTx(JSON.parse(localStorage.getItem(key) || "[]"));
  }, [user.uid]);
  const persist = (list) => { setTx(list); if (!fb) localStorage.setItem(key, JSON.stringify(list)); };
 const save = async (t) => {
  const id = t.id || (
    globalThis.crypto?.randomUUID?.() ||
    `${Date.now()}-${Math.random().toString(36).slice(2)}`
  );

  if (fb) {
    await setDoc(
      doc(fb.db, "users", user.uid, "transactions", id),
      { ...t, id }
    );
  } else {
    persist(
      tx.some((x) => x.id === id)
        ? tx.map((x) => (x.id === id ? { ...t, id } : x))
        : [...tx, { ...t, id }]
    );
  }
};
  const remove = async (id) => { if (fb) await deleteDoc(doc(fb.db, "users", user.uid, "transactions", id)); else persist(tx.filter((x) => x.id !== id)); };
  return { tx, save, remove };
}

const sum = (l, type) => l.filter((t) => t.type === type).reduce((a, t) => a + t.amount, 0);

function exportCSV(list, label) {
  const esc = (v) => `"${String(v).replace(/"/g, '""')}"`;
  const rows = [["Tanggal","Jam","Jenis","Kategori","Deskripsi","Metode/Akun","Nominal"], ...list.map((t) => [t.at.slice(0, 10), t.at.slice(11), t.type, t.category, t.desc, t.method, t.amount])];
  rows.push([], ["", "", "", "", "Total Pemasukan", "", sum(list, "Pemasukan")], ["", "", "", "", "Total Pengeluaran", "", sum(list, "Pengeluaran")], ["", "", "", "", "Sisa Saldo", "", sum(list, "Pemasukan") - sum(list, "Pengeluaran")]);
  const blob = new Blob(["\uFEFF" + rows.map((r) => r.map(esc).join(";")).join("\r\n")], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `MeowLedger-${label}.csv`; a.click();
}

const inp = "w-full rounded-xl border border-[#E4DDF7] bg-white px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#FFB067]";
const btn = "inline-flex items-center justify-center gap-1.5 rounded-xl px-3.5 py-2.5 text-sm font-medium transition active:scale-95";

/* ---------- Halaman 1: Login ---------- */
function Login({ auth }) {
  const [mode, setMode] = useState("masuk"); const [email, setEmail] = useState(""); const [pw, setPw] = useState(""); const [err, setErr] = useState("");
  const go = async (e) => { e.preventDefault(); setErr(""); try { await auth.login(mode, email, pw); } catch (x) { setErr(x.message.replace("Firebase: ", "")); } };
  return (
    <div className="min-h-screen grid place-items-center p-4" style={{ background: C.lilac, color: C.ink }}>
      <div className="w-full max-w-sm rounded-3xl p-7 shadow-sm" style={{ background: C.cream }}>
        <div className="flex flex-col items-center gap-2 text-center">
          <CatLogo size={64} /><h1 className="text-2xl font-bold">MeowLedger</h1>
          <span className="rounded-full bg-[#F6F3FF] px-3 py-1 text-xs">Sinkronisasi Cloud Otomatis • Aman &amp; Terenkripsi</span>
        </div>
        <div className="mt-6 grid grid-cols-2 rounded-xl bg-[#F6F3FF] p-1 text-sm">
          {["masuk", "daftar"].map((m) => (<button key={m} onClick={() => setMode(m)} className={`rounded-lg py-2 ${mode === m ? "bg-white font-semibold shadow-sm" : ""}`}>{m === "masuk" ? "Masuk" : "Daftar Akun Baru"}</button>))}
        </div>
        <form onSubmit={go} className="mt-4 space-y-3">
          <input className={inp} type="email" required placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <input className={inp} type="password" required minLength={6} placeholder="Kata sandi (min. 6 karakter)" value={pw} onChange={(e) => setPw(e.target.value)} />
          {err && <p className="text-sm text-red-600">{err}</p>}
          <button className={`${btn} w-full`} style={{ background: C.orange }}>{mode === "masuk" ? "Masuk" : "Buat Akun"}</button>
        </form>
        <button onClick={() => auth.google().catch((x) => setErr(x.message))} className={`${btn} mt-3 w-full border border-[#E4DDF7] bg-white`}>Masuk dengan Google</button>
        {!CLOUD && <p className="mt-4 rounded-xl bg-[#FFF1E0] p-3 text-xs">Mode demo lokal: data hanya tersimpan di browser ini. Tempel <code>firebaseConfig</code> di bagian atas <code>App.jsx</code> untuk mengaktifkan cloud.</p>}
      </div>
    </div>
  );
}

/* ---------- Halaman 3: Form tambah/edit ---------- */
function TxForm({ initial, onClose, onSave }) {
  const [f, setF] = useState(initial || { type: "Pengeluaran", category: "Makanan", desc: "", method: "BCA", amount: 0, at: nowLocal() });
  const set = (k, v) => setF((p) => ({ ...p, [k]: v }));
  const submit = (e) => { e.preventDefault(); if (!f.amount) return; onSave({ ...f, category: f.type === "Pemasukan" ? "-" : f.category === "-" ? "Lainnya" : f.category }); onClose(); };
  return (
    <div className="fixed inset-0 z-50 grid place-items-end bg-black/30 p-0 sm:place-items-center sm:p-4" onClick={onClose}>
      <form onSubmit={submit} onClick={(e) => e.stopPropagation()} className="max-h-[92vh] w-full max-w-md space-y-3 overflow-y-auto rounded-t-3xl p-5 sm:rounded-3xl" style={{ background: C.cream, color: C.ink }}>
        <div className="flex items-center justify-between"><h2 className="text-lg font-bold">{initial ? "Edit Transaksi" : "Tambah Transaksi"}</h2><button type="button" onClick={onClose} aria-label="Tutup"><X size={20} /></button></div>
        <div className="grid grid-cols-2 gap-2">
          {["Pengeluaran", "Pemasukan"].map((t) => (<button type="button" key={t} onClick={() => set("type", t)} className={`${btn} border ${f.type === t ? "border-transparent" : "border-[#E4DDF7] bg-white"}`} style={f.type === t ? { background: C.orange } : {}}>{t}</button>))}
        </div>
        <label className="block text-sm">Tanggal &amp; jam
          <input type="datetime-local" required className={inp} value={f.at} onChange={(e) => set("at", e.target.value)} />
          <button type="button" className="mt-1 text-xs underline" onClick={() => set("at", nowLocal())}>Pakai waktu sekarang</button>
        </label>
        {f.type === "Pengeluaran" && (
          <label className="block text-sm">Kategori
            <select className={inp} value={f.category === "-" ? "Makanan" : f.category} onChange={(e) => set("category", e.target.value)}>{KATEGORI.map((k) => <option key={k}>{k}</option>)}</select>
          </label>
        )}
        <label className="block text-sm">Deskripsi
          <input className={inp} placeholder="Contoh: Makan siang di kantin" value={f.desc} onChange={(e) => set("desc", e.target.value)} />
        </label>
        <label className="block text-sm">Nominal
          <input className={inp} inputMode="numeric" required placeholder="Rp 25.000" value={f.amount ? rp(f.amount) : ""} onChange={(e) => set("amount", Number(e.target.value.replace(/\D/g, "")))} />
        </label>
        <label className="block text-sm">Metode / Akun
          <select className={inp} value={f.method} onChange={(e) => set("method", e.target.value)}>
            {Object.entries(METODE).map(([g, l]) => (<optgroup key={g} label={g}>{l.map((m) => <option key={m}>{m}</option>)}</optgroup>))}
          </select>
        </label>
        <button className={`${btn} w-full`} style={{ background: C.orange }}>Simpan</button>
      </form>
    </div>
  );
}

/* ---------- Halaman 2: Dashboard ---------- */
function Dashboard({ list, all, ym, actions }) {
  const [q, setQ] = useState(""); const [kat, setKat] = useState(""); const [met, setMet] = useState("");
  const shown = useMemo(() => list.filter((t) => (!q || t.desc.toLowerCase().includes(q.toLowerCase())) && (!kat || t.category === kat) && (!met || t.method === met)).sort((a, b) => b.at.localeCompare(a.at)), [list, q, kat, met]);
  const inc = sum(shown, "Pemasukan"), out = sum(shown, "Pengeluaran");
  const filtering = q || kat || met;
  const cards = [["Sisa Saldo", sum(list, "Pemasukan") - sum(list, "Pengeluaran"), Wallet], ["Total Pemasukan", sum(list, "Pemasukan"), TrendingUp], ["Total Pengeluaran", sum(list, "Pengeluaran"), TrendingDown]];
  const Act = ({ t }) => (<div className="flex gap-1"><button aria-label="Edit" onClick={() => actions.edit(t)} className="rounded-lg p-2 hover:bg-[#F6F3FF]"><Pencil size={16} /></button><button aria-label="Hapus" onClick={() => confirm("Hapus transaksi ini?") && actions.remove(t.id)} className="rounded-lg p-2 hover:bg-[#FFE9E9]"><Trash2 size={16} /></button></div>);
  return (
    <div className="space-y-4">
      <section className="relative flex items-center justify-between overflow-hidden rounded-3xl border border-[#E9E2FA] px-5 py-4 shadow-sm sm:px-7" style={{ background: "linear-gradient(110deg, #FFFDF9 0%, #F7F2FF 72%, #FFF1E5 100%)" }}>
        <div className="relative z-[1] max-w-xl">
          <p className="mb-1 text-xs font-semibold uppercase tracking-[.16em] text-[#9879C8]">Your cozy finance companion</p>
          <h2 className="text-lg font-bold sm:text-xl">Meow! Yuk, cek keuanganmu 🐾</h2>
          <p className="mt-1 text-sm text-[#716A78]">Catat dengan santai, atur uang dengan lebih rapi.</p>
        </div>
        <div className="relative mr-1 shrink-0"><span className="absolute -right-2 -top-1 text-xl text-[#D8C9EF]">✦</span><CatMascot size={78} /></div>
        <span className="pointer-events-none absolute -bottom-5 right-20 text-5xl text-[#E9E0F5] opacity-60">🐾</span>
      </section>
      <div className="grid gap-3 sm:grid-cols-3">
        {cards.map(([l, v, I], index) => (<div key={l} className="group flex items-center gap-3 rounded-2xl border border-[#E9E2FA] p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md" style={{ background: C.cream }}><span className="grid h-11 w-11 place-items-center rounded-2xl" style={{ background: index === 0 ? "#FFF1E5" : C.lilac }}><I size={20} color={index === 0 ? "#C47B42" : "#8B73E0"} /></span><div><p className="text-xs text-[#81798A]">{l}</p><p className="text-lg font-bold">{rp(v)}</p></div>{index === 0 && <span className="ml-auto text-xl opacity-70">🐱</span>}</div>))}
      </div>
      <div className="flex flex-wrap gap-2">
        <div className="relative min-w-[180px] flex-1"><Search size={16} className="absolute left-3 top-3.5 opacity-50" /><input className={inp + " pl-9"} placeholder="Cari transaksi..." value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <select className={inp + " !w-auto"} value={kat} onChange={(e) => setKat(e.target.value)}><option value="">Semua Kategori</option>{KATEGORI.map((k) => <option key={k}>{k}</option>)}</select>
        <select className={inp + " !w-auto"} value={met} onChange={(e) => setMet(e.target.value)}><option value="">Semua Metode</option>{Object.entries(METODE).map(([g, l]) => <optgroup key={g} label={g}>{l.map((m) => <option key={m}>{m}</option>)}</optgroup>)}</select>
        <button onClick={actions.add} className={btn} style={{ background: C.orange }}><Plus size={16} /> Tambah Transaksi</button>
        <button onClick={() => exportCSV(list, ym)} className={btn + " border border-[#E4DDF7] bg-white"}><Download size={16} /> Ekspor CSV</button>
      </div>
      {shown.length === 0 && <div className="flex flex-col items-center rounded-3xl border border-dashed border-[#DCCFF0] px-5 py-9 text-center shadow-sm" style={{ background: C.cream }}><CatMascot size={86} /><p className="mt-2 font-semibold">Meow... belum ada transaksi!</p><p className="mt-1 max-w-sm text-sm text-[#81798A]">Dompetmu masih menunggu cerita. Klik “Tambah Transaksi” untuk mulai mencatat.</p><span className="mt-3 text-sm text-[#B49BD9]">ฅ^•ﻌ•^ฅ</span></div>}
      {shown.length > 0 && (<>
        <div className="hidden overflow-x-auto rounded-2xl md:block" style={{ background: C.cream }}>
          <table className="w-full text-left text-sm">
            <thead className="bg-[#EFE9FF]"><tr>{["Tanggal","Jenis","Kategori","Deskripsi","Metode/Akun","Nominal","Aksi"].map((h) => <th key={h} className="px-3 py-3 font-semibold">{h}</th>)}</tr></thead>
            <tbody>{shown.map((t) => (<tr key={t.id} className="border-t border-[#F0EAFB]"><td className="px-3 py-2.5 whitespace-nowrap">{tgl(t.at)}</td><td className="px-3">{t.type}</td><td className="px-3">{t.category}</td><td className="px-3">{t.desc || "-"}</td><td className="px-3">{t.method}</td><td className={`px-3 font-semibold whitespace-nowrap ${t.type === "Pemasukan" ? "text-emerald-600" : "text-rose-500"}`}>{t.type === "Pemasukan" ? "+" : "-"}{rp(t.amount)}</td><td className="px-3"><Act t={t} /></td></tr>))}</tbody>
            <tfoot className="bg-[#FFF1E0] font-semibold"><tr><td className="px-3 py-3" colSpan={4}>Rekap {filtering ? "hasil filter" : "bulan ini"}</td><td colSpan={3} className="px-3">Pemasukan {rp(inc)} • Pengeluaran {rp(out)}</td></tr></tfoot>
          </table>
        </div>
        <div className="space-y-2 md:hidden">
          {shown.map((t) => (<div key={t.id} className="rounded-2xl p-3.5" style={{ background: C.cream }}>
            <div className="flex items-start justify-between"><div><p className="font-semibold">{t.desc || t.type}</p><p className="text-xs opacity-70">{tgl(t.at)} • {t.category === "-" ? t.type : t.category} • {t.method}</p></div><p className={`font-bold ${t.type === "Pemasukan" ? "text-emerald-600" : "text-rose-500"}`}>{t.type === "Pemasukan" ? "+" : "-"}{rp(t.amount)}</p></div>
            <div className="mt-1 flex justify-end"><Act t={t} /></div></div>))}
          <div className="rounded-2xl bg-[#FFF1E0] p-3.5 text-sm font-semibold">Pemasukan {rp(inc)}<br />Pengeluaran {rp(out)}</div>
        </div>
      </>)}
    </div>
  );
}

/* ---------- Halaman 4: Laporan ---------- */
function Report({ list, year, month, ym }) {
  const days = new Date(year, month + 1, 0).getDate();
  const daily = Array.from({ length: days }, (_, i) => { const d = list.filter((t) => +t.at.slice(8, 10) === i + 1); return { hari: i + 1, Pemasukan: sum(d, "Pemasukan"), Pengeluaran: sum(d, "Pengeluaran") }; });
  const cat = KATEGORI.map((k) => ({ name: k, value: list.filter((t) => t.type === "Pengeluaran" && t.category === k).reduce((a, t) => a + t.amount, 0) })).filter((c) => c.value > 0);
  const inc = sum(list, "Pemasukan"), out = sum(list, "Pengeluaran"), tot = out || 1;
  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-[#E9E2FA] p-4 shadow-sm" style={{ background: C.cream }}>
        <h3 className="mb-2 flex items-center gap-2 font-semibold">Pemasukan vs Pengeluaran harian <span className="text-sm text-[#B49BD9]">🐾</span></h3>
        <div className="h-64"><ResponsiveContainer><AreaChart data={daily}><CartesianGrid strokeDasharray="3 3" stroke="#E9E2FA" /><XAxis dataKey="hari" fontSize={12} /><YAxis fontSize={12} width={48} tickFormatter={(v) => (v >= 1e6 ? v / 1e6 + "jt" : v >= 1e3 ? v / 1e3 + "rb" : v)} /><Tooltip formatter={(v) => rp(v)} labelFormatter={(l) => "Tanggal " + l} />
          <Area type="monotone" dataKey="Pemasukan" stroke="#8B73E0" fill="#B9A4F2" fillOpacity={0.35} /><Area type="monotone" dataKey="Pengeluaran" stroke={C.orange} fill={C.orange} fillOpacity={0.3} /><Legend /></AreaChart></ResponsiveContainer></div>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-[#E9E2FA] p-4 shadow-sm" style={{ background: C.cream }}>
          <h3 className="mb-2 flex items-center gap-2 font-semibold">Pengeluaran per kategori <span className="text-sm text-[#B49BD9]">🐾</span></h3>
          {cat.length === 0 ? <p className="py-16 text-center text-sm opacity-70">Belum ada pengeluaran bulan ini.</p> : (<>
            <div className="h-52"><ResponsiveContainer><PieChart><Pie data={cat} dataKey="value" innerRadius={50} outerRadius={80} paddingAngle={2}>{cat.map((_, i) => <Cell key={i} fill={PIE[i % PIE.length]} />)}</Pie><Tooltip formatter={(v) => rp(v)} /></PieChart></ResponsiveContainer></div>
            <ul className="mt-2 space-y-1 text-sm">{cat.map((c, i) => <li key={c.name} className="flex justify-between"><span><i className="mr-2 inline-block h-2.5 w-2.5 rounded-full" style={{ background: PIE[i % PIE.length] }} />{c.name}</span><span>{Math.round((c.value / tot) * 100)}% • {rp(c.value)}</span></li>)}</ul></>)}
        </div>
        <div className="rounded-2xl border border-[#F2DEC9] p-4 shadow-sm" style={{ background: "linear-gradient(145deg, #FFF5E9, #FFFDF9)" }}>
          <div className="flex items-center gap-3"><svg width="44" height="44" viewBox="0 0 64 64"><use /><path d="M10 30 L14 8 L28 18 Z M54 30 L50 8 L36 18 Z" fill={C.orange} /><ellipse cx="32" cy="36" rx="22" ry="19" fill={C.orange} /><path d="M24 34 q2-3 4 0 M36 34 q2-3 4 0 M29 41 Q32 44 35 41" stroke={C.ink} strokeWidth="2" fill="none" strokeLinecap="round" /></svg><h3 className="font-semibold">Rekap akhir {BULAN[month]} {year}</h3></div>
          <dl className="mt-4 space-y-2 text-sm"><div className="flex justify-between"><dt>Total Pemasukan</dt><dd className="font-semibold">{rp(inc)}</dd></div><div className="flex justify-between"><dt>Total Pengeluaran</dt><dd className="font-semibold">{rp(out)}</dd></div><div className="flex justify-between border-t border-[#F1D9BC] pt-2 text-base"><dt>Sisa Saldo Akhir</dt><dd className="font-bold">{rp(inc - out)}</dd></div></dl>
          <button onClick={() => exportCSV(list, ym)} className={`${btn} mt-4 w-full bg-white`}><Download size={16} /> Ekspor Laporan CSV</button>
        </div>
      </div>
    </div>
  );
}

/* ---------- Shell ---------- */
function Main({ auth }) {
  const { tx, save, remove } = useTx(auth.user);
  const [page, setPage] = useState("dashboard"); const [form, setForm] = useState(null);
  const n = new Date(); const [cur, setCur] = useState({ y: n.getFullYear(), m: n.getMonth() });
  const ym = `${cur.y}-${pad(cur.m + 1)}`;
  const list = useMemo(() => tx.filter((t) => t.at.startsWith(ym)), [tx, ym]);
  const shift = (d) => setCur(({ y, m }) => { const x = new Date(y, m + d, 1); return { y: x.getFullYear(), m: x.getMonth() }; });
  const tab = (id, I, l) => (<button onClick={() => setPage(id)} className={`${btn} ${page === id ? "bg-white shadow-sm font-semibold" : ""}`}><I size={16} /> {l}</button>);
  return (
    <div className="min-h-screen" style={{ background: C.lilac, color: C.ink }}>
      <header className="sticky top-0 z-10 border-b border-[#E9E2FA] backdrop-blur" style={{ background: "rgba(255,253,249,.9)" }}>
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-3">
          <div className="flex items-center gap-2"><span className="grid h-10 w-10 place-items-center rounded-2xl bg-[#FFF1E5]"><CatLogo size={30} /></span><div><b className="text-lg tracking-tight">MeowLedger</b><p className="hidden text-[10px] tracking-[.12em] text-[#9A8BA8] sm:block">MANAGE MONEY, THE MEOW WAY</p></div></div>
          <nav className="flex rounded-xl bg-[#F6F3FF] p-1">{tab("dashboard", LayoutList, "Transaksi")}{tab("laporan", BarChart3, "Laporan")}</nav>
          <button onClick={auth.logout} aria-label="Keluar" title={auth.user.email} className="rounded-lg p-2 hover:bg-[#F6F3FF]"><LogOut size={18} /></button>
        </div>
      </header>
      <main className="mx-auto max-w-6xl space-y-5 p-4 sm:p-5">
        <div className="mx-auto flex w-fit items-center gap-3 rounded-2xl border border-[#E9E2FA] bg-white/80 px-3 py-2 shadow-sm">
          <button onClick={() => shift(-1)} aria-label="Bulan sebelumnya" className="rounded-xl p-1.5 transition hover:bg-[#F6F3FF]"><ChevronLeft size={18} /></button>
          <h2 className="min-w-[10rem] text-center text-base font-bold sm:text-lg">{BULAN[cur.m]} {cur.y}</h2>
          <button onClick={() => shift(1)} aria-label="Bulan berikutnya" className="rounded-xl p-1.5 transition hover:bg-[#F6F3FF]"><ChevronRight size={18} /></button>
        </div>
        {page === "dashboard" ? <Dashboard list={list} all={tx} ym={ym} actions={{ add: () => setForm({}), edit: (t) => setForm(t), remove }} /> : <Report list={list} year={cur.y} month={cur.m} ym={ym} />}
      </main>
      {form && <TxForm initial={form.id ? form : null} onClose={() => setForm(null)} onSave={save} />}
    </div>
  );
}

export default function App() {
  const auth = useAuth();
  if (auth.user === undefined) return <div className="grid min-h-screen place-items-center" style={{ background: C.lilac }}><CatLogo size={56} /></div>;
  return auth.user ? <Main auth={auth} /> : <Login auth={auth} />;
}