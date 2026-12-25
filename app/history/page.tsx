"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  History,
  Search,
  Receipt,
  TrendingUp,
  ShoppingBag,
  LayoutDashboard,
  ChefHat,
  Banknote,
  CreditCard,
  Clock,
  Users,
} from "lucide-react";

// ---- Order record — kitchen "Serve Karo" par localStorage "bistro_order_history" me save hota hai ----
type HistoryItem = { name: string; qty: number; price: number };
type HistoryEntry = {
  id: number;
  date: string;
  time: string;
  table: number;
  items: HistoryItem[];
  total: number;
  payment: string;
  status: string;
};

const HISTORY_KEY = "bistro_order_history";

// ---- Sample past orders — asli history khaali ho to ye dikhte hain (demo) ----
const SAMPLE_HISTORY: HistoryEntry[] = [
  {
    id: 5,
    date: "27 Nov 2026",
    time: "7:45 PM",
    table: 5,
    items: [
      { name: "Classic Cheeseburger", qty: 2, price: 12.99 },
      { name: "Cold Coffee", qty: 1, price: 5.49 },
    ],
    total: 31.47,
    payment: "Card on Table",
    status: "Paid",
  },
  {
    id: 4,
    date: "27 Nov 2026",
    time: "1:20 PM",
    table: 2,
    items: [
      { name: "French Fries", qty: 2, price: 5.99 },
      { name: "Garlic Bread", qty: 1, price: 6.49 },
    ],
    total: 18.47,
    payment: "Cash on Table",
    status: "Paid",
  },
  {
    id: 3,
    date: "26 Nov 2026",
    time: "8:05 PM",
    table: 7,
    items: [
      { name: "Pepperoni Pizza", qty: 1, price: 15.99 },
      { name: "Chocolate Cake", qty: 2, price: 7.99 },
    ],
    total: 31.97,
    payment: "Card on Table",
    status: "Served",
  },
  {
    id: 2,
    date: "26 Nov 2026",
    time: "12:40 PM",
    table: 3,
    items: [{ name: "Fresh Lemonade", qty: 1, price: 4.99 }],
    total: 4.99,
    payment: "Cash on Table",
    status: "Paid",
  },
];

const STATUS_FILTERS = ["All", "Served", "Paid"] as const;
const PAYMENT_FILTERS = ["All", "Cash", "Card"] as const;

function todayStr(): string {
  return new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

function statusBadge(status: string): string {
  if (status === "Paid") return "bg-blue-100 text-blue-800";
  if (status === "Served") return "bg-green-100 text-green-800";
  return "bg-gray-100 text-gray-700";
}

function paymentBadge(payment: string): string {
  if (payment.includes("Cash")) return "bg-green-100 text-green-800";
  if (payment.includes("Card")) return "bg-purple-100 text-purple-800";
  return "bg-gray-100 text-gray-700";
}

function paymentIcon(payment: string) {
  if (payment.includes("Card")) return <CreditCard className="h-4 w-4" />;
  return <Banknote className="h-4 w-4" />;
}

export default function HistoryPage() {
  const [entries, setEntries] = useState<HistoryEntry[]>([]);
  const [isSample, setIsSample] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<(typeof STATUS_FILTERS)[number]>("All");
  const [paymentFilter, setPaymentFilter] = useState<(typeof PAYMENT_FILTERS)[number]>("All");

  // ---- History load karo — khaali ho to sample dikhao ----
  useEffect(() => {
    try {
      const raw = localStorage.getItem(HISTORY_KEY);
      const parsed = raw ? JSON.parse(raw) : null;
      if (Array.isArray(parsed) && parsed.length > 0) {
        // Naya order pehle — id (time) ke hisab se sort
        const sorted = [...parsed].sort((a, b) => (b.id || 0) - (a.id || 0));
        setEntries(sorted);
        setIsSample(false);
      } else {
        setEntries(SAMPLE_HISTORY);
        setIsSample(true);
      }
    } catch {
      setEntries(SAMPLE_HISTORY);
      setIsSample(true);
    }
  }, []);

  // ---- Summary cards — upar wale 3 hisaab ----
  const totalOrders = entries.length;
  const totalSales = entries.reduce((s, e) => s + (Number(e.total) || 0), 0);
  const todayOrders = entries.filter((e) => e.date === todayStr()).length;

  // ---- Search + filters — table number ya khane ka naam, status, payment ----
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return entries.filter((e) => {
      if (statusFilter !== "All" && e.status !== statusFilter) return false;
      if (paymentFilter !== "All" && !e.payment.includes(paymentFilter)) return false;
      if (!q) return true;
      if (String(e.table).includes(q)) return true;
      return e.items.some((it) => it.name.toLowerCase().includes(q));
    });
  }, [entries, search, statusFilter, paymentFilter]);

  return (
    <div className="min-h-screen bg-gray-100 text-gray-900">
      {/* ============ HEADER ============ */}
      <header className="bg-gray-900 px-4 py-4 text-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
          <div>
            <p className="flex items-center gap-2 text-2xl font-bold">
              <History className="h-7 w-7 text-emerald-700" /> Order History
            </p>
            <p className="mt-1 flex items-center gap-2 text-sm text-gray-400">
              <Clock className="h-4 w-4" /> Poora record — kitne order aaye, konsa item, kitni sales
            </p>
          </div>
          <div className="flex gap-2">
            <Link
              href="/owner"
              className="flex min-h-[44px] items-center gap-2 rounded-full bg-emerald-900 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-950"
            >
              <LayoutDashboard className="h-5 w-5" /> Owner Dashboard
            </Link>
            <Link
              href="/kitchen"
              className="flex min-h-[44px] items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-gray-900 hover:bg-gray-200"
            >
              <ChefHat className="h-5 w-5" /> Kitchen Display
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8">
        {/* ============ SUMMARY CARDS ============ */}
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl bg-emerald-900 p-5 text-white shadow-md">
            <p className="flex items-center gap-2 text-sm font-semibold">
              <ShoppingBag className="h-5 w-5" /> Total Orders
            </p>
            <p className="mt-2 text-3xl font-extrabold">{totalOrders}</p>
            <p className="mt-1 text-sm text-[#f5efe4]">Ab tak ke total orders</p>
          </div>
          <div className="rounded-2xl bg-white p-5 shadow-md">
            <p className="flex items-center gap-2 text-sm font-semibold text-gray-500">
              <TrendingUp className="h-5 w-5 text-green-600" /> Total Sales
            </p>
            <p className="mt-2 text-3xl font-extrabold">${totalSales.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
            <p className="mt-1 text-sm text-gray-500">Sab orders ki total sales</p>
          </div>
          <div className="rounded-2xl bg-white p-5 shadow-md">
            <p className="flex items-center gap-2 text-sm font-semibold text-gray-500">
              <Receipt className="h-5 w-5 text-emerald-900" /> Aaj ke Orders
            </p>
            <p className="mt-2 text-3xl font-extrabold">{todayOrders}</p>
            <p className="mt-1 text-sm text-gray-500">Aaj — {todayStr()}</p>
          </div>
        </div>

        {/* ============ SEARCH + FILTERS ============ */}
        <div className="mt-8 rounded-2xl bg-white p-5 shadow-md">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search — table number or dish name (like 5 or Cheeseburger)"
              className="w-full rounded-full border-2 border-gray-200 py-3 pl-12 pr-4 font-semibold outline-none focus:border-emerald-900"
            />
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="text-sm font-bold text-gray-500">Status:</span>
            {STATUS_FILTERS.map((s) => (
              <button
                key={s}
                onClick={() => setStatusFilter(s)}
                className={`rounded-full px-4 py-2 text-sm font-bold min-h-[44px] flex items-center ${
                  statusFilter === s ? "bg-emerald-900 text-white" : "bg-gray-100 hover:bg-[#f5efe4]"
                }`}
              >
                {s === "All" ? "Sab" : s}
              </button>
            ))}
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="text-sm font-bold text-gray-500">Payment:</span>
            {PAYMENT_FILTERS.map((p) => (
              <button
                key={p}
                onClick={() => setPaymentFilter(p)}
                className={`rounded-full px-4 py-2 text-sm font-bold min-h-[44px] flex items-center ${
                  paymentFilter === p ? "bg-emerald-900 text-white" : "bg-gray-100 hover:bg-[#f5efe4]"
                }`}
              >
                {p === "All" ? "Sab" : p}
              </button>
            ))}
          </div>
        </div>

        {/* ============ ORDER LIST — naya order pehle ============ */}
        <div className="mt-8 space-y-4">
          {filtered.length === 0 && (
            <div className="rounded-2xl bg-white p-8 text-center shadow-md">
              <p className="text-lg font-bold text-gray-600">Koi order nahi mila</p>
              <p className="mt-1 text-sm text-gray-500">
                Try a different search or filter — or no order has been served yet.
              </p>
            </div>
          )}
          {filtered.map((e) => (
            <div key={e.id} className="rounded-2xl bg-white p-6 shadow-md">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="flex items-center gap-2 text-xl font-extrabold">
                    <Users className="h-5 w-5 text-emerald-900" /> Table {e.table}
                    <span className="text-sm font-semibold text-gray-400">· Order #{String(e.id).slice(-4)}</span>
                  </p>
                  <p className="mt-1 flex items-center gap-1.5 text-sm text-gray-500">
                    <Clock className="h-4 w-4" /> {e.date} · {e.time}
                  </p>
                </div>
                <div className="flex gap-2">
                  <span className={`rounded-full px-3 py-1 text-sm font-bold ${statusBadge(e.status)}`}>
                    {e.status}
                  </span>
                  <span
                    className={`flex items-center gap-1 rounded-full px-3 py-1 text-sm font-bold ${paymentBadge(e.payment)}`}
                  >
                    {paymentIcon(e.payment)} {e.payment}
                  </span>
                </div>
              </div>

              <ul className="mt-4 space-y-2">
                {e.items.map((it, i) => (
                  <li key={i} className="flex justify-between border-b border-gray-100 pb-2">
                    <span>
                      {it.name} <span className="font-bold text-gray-600">× {it.qty}</span>
                    </span>
                    <span className="font-bold">${((it.price || 0) * it.qty).toFixed(2)}</span>
                  </li>
                ))}
              </ul>

              <p className="mt-3 flex justify-between text-lg font-extrabold">
                <span>Total</span>
                <span className="text-emerald-900">${Number(e.total || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              </p>
            </div>
          ))}
        </div>

        {/* ============ DEMO NOTE ============ */}
        {isSample && (
          <p className="mt-8 rounded-2xl bg-[#faf6ef] p-4 text-center text-sm text-emerald-950">
            Demo note: these are sample orders — real orders appear here once the
            kitchen serves them.
          </p>
        )}
      </main>
    </div>
  );
}
