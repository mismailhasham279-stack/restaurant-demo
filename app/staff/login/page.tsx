"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Lock, User, ShieldCheck, ArrowLeft } from "lucide-react";
import { supabase, isSupabaseConfigured } from "../../../lib/supabase";

// ---- Staff login — naam + 4-digit PIN ----
// PIN staff table se check hota hai (Supabase). Role milte hi
// localStorage me save hota hai: 'bistro_staff_role' + 'bistro_staff_name'.
// Demo staff (SQL se bane): Owner 1111 · Manager 2222 · Waiter 3333
// Kitchen 4444 · Cashier 5555 — naam waisa hi likho jaisa table me hai.
export default function StaffLoginPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const login = async () => {
    if (!name.trim() || pin.length !== 4) {
      setError("Enter your name and 4-digit PIN.");
      return;
    }
    if (!isSupabaseConfigured || !supabase) {
      setError("Supabase is not connected — add the keys in .env.local first.");
      return;
    }
    setLoading(true);
    setError("");
    const { data, error: dbError } = await supabase
      .from("restaurant_staff")
      .select("name, role")
      .eq("name", name.trim())
      .eq("pin", pin)
      .maybeSingle();
    setLoading(false);
    if (dbError || !data) {
      setError("Wrong name or PIN — please try again.");
      return;
    }
    try {
      localStorage.setItem("bistro_staff_role", data.role);
      localStorage.setItem("bistro_staff_name", data.name);
    } catch {
      // localStorage na chale to bhi dashboard kholo
    }
    router.push("/staff");
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-100 px-4 text-gray-900">
      <div className="w-full max-w-md rounded-3xl bg-white p-8 shadow-md">
        <Link
          href="/"
          className="flex items-center gap-1 text-sm font-semibold text-gray-500 hover:text-emerald-900"
        >
          <ArrowLeft className="h-4 w-4" /> Back Home
        </Link>
        <span className="mx-auto mt-6 flex h-16 w-16 items-center justify-center rounded-full bg-[#f5efe4]">
          <ShieldCheck className="h-8 w-8 text-emerald-900" />
        </span>
        <h1 className="mt-4 text-center text-2xl font-extrabold">Staff Login</h1>
        <p className="mt-1 text-center text-sm text-gray-500">
          Enter your name and 4-digit PIN — your dashboard opens by role.
        </p>

        {!isSupabaseConfigured && (
          <p className="mt-4 rounded-2xl bg-[#faf6ef] p-4 text-center text-sm font-bold text-emerald-900">
            Supabase is not connected — run the SQL, add the URL + anon key in
            .env.local, then restart the dev server. Login will work after that.
          </p>
        )}

        <label className="mt-6 block text-sm font-bold">Name</label>
        <div className="mt-1 flex items-center gap-2 rounded-2xl border-2 border-gray-200 px-4 py-3 focus-within:border-emerald-900">
          <User className="h-5 w-5 shrink-0 text-gray-400" />
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Waiter"
            className="w-full outline-none"
          />
        </div>

        <label className="mt-4 block text-sm font-bold">PIN (4-digit)</label>
        <div className="mt-1 flex items-center gap-2 rounded-2xl border-2 border-gray-200 px-4 py-3 focus-within:border-emerald-900">
          <Lock className="h-5 w-5 shrink-0 text-gray-400" />
          <input
            value={pin}
            onChange={(e) => setPin(e.target.value.replace(/[^0-9]/g, "").slice(0, 4))}
            inputMode="numeric"
            type="password"
            placeholder="••••"
            className="w-full tracking-[0.5em] outline-none"
          />
        </div>

        {error && <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm font-bold text-red-700">{error}</p>}

        <button
          onClick={login}
          disabled={loading}
          className="mt-6 w-full rounded-full bg-emerald-900 px-6 py-3 font-bold text-white hover:bg-emerald-950 disabled:opacity-50"
        >
          {loading ? "Checking..." : "Log In"}
        </button>

        <p className="mt-4 text-center text-xs text-gray-500">
          Demo PIN: Owner 1111 · Manager 2222 · Waiter 3333 · Kitchen 4444 · Cashier 5555
        </p>
      </div>
    </div>
  );
}
