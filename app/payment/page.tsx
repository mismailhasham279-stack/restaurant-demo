"use client";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  fetchOrderById,
  findCurrentOrderId,
  getStoredOrderId,
  updateOrderPayment,
  updateOrderStatus,
} from "../../lib/supabase-orders";
import { createServiceRequest } from "../../lib/supabase-requests";
import {
  UtensilsCrossed,
  Receipt,
  Banknote,
  CreditCard,
  CheckCircle2,
  Star,
  Gift,
  HeartHandshake,
  Users,
  Home,
} from "lucide-react";

// ---- Order mode: Dine-in (table) / Takeaway / Delivery ----
type OrderMode = "dine-in" | "takeaway" | "delivery";

// ---- Delivery fee — SAMPLE — asli rate confirm karke badlo ----
// $35 ya zyada ka order ho to delivery FREE, warna $3.99 fee.
const DELIVERY_FEE = 3.99;
const FREE_DELIVERY_ABOVE = 35;

// ---- Har item ki aik hi photo — menu, cart, payment, track, kitchen sab jagah wahi ----
const DISH_IMG: Record<string, string> = {
  "Classic Cheeseburger": "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=800&q=80",
  "BBQ Bacon Burger": "https://images.unsplash.com/photo-1553979459-d2229ba7433b?auto=format&fit=crop&w=800&q=80",
  "Mushroom Swiss Burger": "https://images.unsplash.com/photo-1551782450-a2132b4ba21d?auto=format&fit=crop&w=800&q=80",
  "Veggie Burger": "https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=800&q=80",
  "Margherita Pizza": "https://images.unsplash.com/photo-1604382354936-07c5d9983bd3?auto=format&fit=crop&w=800&q=80",
  "Pepperoni Pizza": "https://images.unsplash.com/photo-1628840042765-356cda07504e?auto=format&fit=crop&w=800&q=80",
  "BBQ Chicken Pizza": "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=800&q=80",
  "Veggie Supreme Pizza": "https://images.unsplash.com/photo-1571407970349-bc81e7e96d47?auto=format&fit=crop&w=800&q=80",
  "Alfredo Pasta": "https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?auto=format&fit=crop&w=800&q=80",
  "Spaghetti Bolognese": "https://images.unsplash.com/photo-1551183053-bf91a1d81141?auto=format&fit=crop&w=800&q=80",
  "Grilled Chicken Plate": "https://images.unsplash.com/photo-1532550907401-a500c9a57435?auto=format&fit=crop&w=800&q=80",
  "Fish and Chips": "https://images.unsplash.com/photo-1467003909585-2f8a72700288?auto=format&fit=crop&w=800&q=80",
  "Caesar Salad": "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80",
  "Garden Salad": "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=800&q=80",
  "French Fries": "https://images.unsplash.com/photo-1573080496219-bb080dd4f877?auto=format&fit=crop&w=800&q=80",
  "Garlic Bread": "https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=800&q=80",
  "Fresh Lemonade": "https://images.unsplash.com/photo-1621263764928-df1444c5e859?auto=format&fit=crop&w=800&q=80",
  "Iced Tea": "https://images.unsplash.com/photo-1556679343-c7306c1976bc?auto=format&fit=crop&w=800&q=80",
  "Cold Coffee": "https://images.unsplash.com/photo-1517701604599-bb29b565090c?auto=format&fit=crop&w=800&q=80",
  "Soft Drink": "https://images.unsplash.com/photo-1554866585-cd94860890b7?auto=format&fit=crop&w=800&q=80",
  "Chocolate Cake": "https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=800&q=80",
  "Cheesecake": "https://images.unsplash.com/photo-1524351199678-941a58a3df50?auto=format&fit=crop&w=800&q=80",
  "Ice Cream": "https://images.unsplash.com/photo-1563805042-7684c019e1cb?auto=format&fit=crop&w=800&q=80",
};

function imgFor(name: string): string {
  return DISH_IMG[name] || "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=800&q=80";
}

// ---- Sample order — agar cart khaali ho to yahi dikhega (Cheeseburger x2 + Cold Coffee x1) ----
const SAMPLE_ORDER = [
  { name: "Classic Cheeseburger", qty: 2, price: 12.99, img: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=800&q=80" },
  { name: "Cold Coffee", qty: 1, price: 5.49, img: "https://images.unsplash.com/photo-1517701604599-bb29b565090c?auto=format&fit=crop&w=800&q=80" },
];


// ---- Tip (optional) — payment ke waqt dena ya na dena, aap ki marzi ----
const TIP_OPTIONS = [0, 2, 5, 10];

// ---- Split bill: kitne log bill baant rahe hain — SIRF DINE-IN ----
const SPLIT_OPTIONS = [1, 2, 3, 4];

// ---- Game reward: localStorage "bistro_game_reward" (10 ya 20) — subtotal par off ----

// ---- Sample reviews — pehli feedback par ye bhi localStorage me save hote hain ----
const SAMPLE_REVIEWS = [
  { name: "Sarah", stars: 5, comment: "The cheeseburger was amazing, and the order came fast", date: "Nov 2026" },
  { name: "Mike", stars: 5, comment: "Ordering by QR was so easy, service was fast", date: "Nov 2026" },
  { name: "Emma", stars: 4, comment: "Pizza was fresh, and the price is fair", date: "Nov 2026" },
];

// ---- Payment methods — Cash / Card ka naam mode ke hisab se badalta hai ----
type MethodId = "cash" | "card";

function methodsFor(mode: OrderMode): { id: MethodId; label: string; desc: string; icon: typeof Banknote }[] {
  const where =
    mode === "dine-in" ? "At your table" : mode === "takeaway" ? "At the counter" : "To the rider";
  return [
    { id: "card", label: "Pay by Card", desc: where, icon: CreditCard },
    { id: "cash", label: "Pay Cash", desc: where, icon: Banknote },
  ];
}

function PaymentContent() {
  // Cart page se aaye table number aur mode — jaise /payment?table=5&mode=dine-in
  // Takeaway / Delivery me table nahi hota — sirf ?mode= aata hai
  const searchParams = useSearchParams();
  const table = Number(searchParams.get("table")) || 5;
  const urlMode = searchParams.get("mode");
  const [mode, setMode] = useState<OrderMode>(
    urlMode === "takeaway" || urlMode === "delivery" ? urlMode : "dine-in"
  );
  const isDineIn = mode === "dine-in";

  // URL me mode na ho to localStorage se lo (cart wahan likhta hai)
  useEffect(() => {
    if (urlMode === "takeaway" || urlMode === "delivery" || urlMode === "dine-in") return;
    try {
      const saved = localStorage.getItem("bistro_order_mode");
      if (saved === "takeaway" || saved === "delivery" || saved === "dine-in") setMode(saved);
    } catch {
      // ignore
    }
  }, [urlMode]);

  const METHODS = methodsFor(mode);

  // ---- Asli order load karo — placed order se (Place Order ke baad ka asli order) ----
  // Na mile ya khaali ho to sample order dikhega
  const [orderItems, setOrderItems] = useState(SAMPLE_ORDER);
  useEffect(() => {
    try {
      const raw = localStorage.getItem("bistro_placed_order");
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed) || parsed.length === 0) return;
      const cleaned = parsed
        .map((s: any) => ({
          name: String(s.name || ""),
          qty: Number(s.qty) || 1,
          price: Number(s.price) || 0,
          img: typeof s.img === "string" && s.img ? s.img : imgFor(String(s.name || "")),
        }))
        .filter((it: { name: string }) => it.name);
      if (cleaned.length > 0) setOrderItems(cleaned);
    } catch {
      // kuch ghalat ho to sample order hi rehne do
    }
  }, []);

  // ---- Game reward load karo — localStorage se ----
  const [gameReward, setGameReward] = useState(0);
  useEffect(() => {
    try {
      const gr = Number(localStorage.getItem("bistro_game_reward")) || 0;
      if (gr === 10 || gr === 20) setGameReward(gr);
    } catch {
      // localStorage na chale to game reward 0 hi rehne do
    }
  }, []);

  // ---- Tip (optional) — ab payment page par chuna jata hai (default 0) — sab modes me ----
  const [tip, setTip] = useState(0);

  // ---- Split bill (default: 1 — akela) — SIRF DINE-IN ----
  const [split, setSplit] = useState(1);

  const [method, setMethod] = useState<MethodId>("cash");
  const [cashDone, setCashDone] = useState(false);
  const [orderStatus, setOrderStatus] = useState<string | null>(null);

  // Order served ho chuka hai ya nahi — served dine-in order payment ke baad
  // poori tarah band karna hai, taake purana cart/order dobara na aaye.
  useEffect(() => {
    let alive = true;
    try {
      setOrderStatus(localStorage.getItem("bistro_order_status"));
    } catch {
      // ignore
    }
    void (async () => {
      const id = getStoredOrderId();
      if (!id) return;
      const row = await fetchOrderById(id);
      if (alive && row) setOrderStatus(row.status);
    })();
    return () => {
      alive = false;
    };
  }, []);

  // ---- Feedback form (Payment Done ke baad) ----
  const [stars, setStars] = useState(0);
  const [feedbackSubmitted, setFeedbackSubmitted] = useState(false);

  const subtotal = orderItems.reduce((s, it) => s + it.price * it.qty, 0);
  // Game reward subtotal par lagta hai — tip se pehle (10% ya 20%)
  const gameDiscount =
    gameReward === 10 || gameReward === 20 ? Math.round(subtotal * gameReward) / 100 : 0;
  // Delivery fee — SAMPLE: $35+ par FREE, warna $3.99 (sirf delivery mode)
  const deliveryFee = mode === "delivery" ? (subtotal - gameDiscount >= FREE_DELIVERY_ABOVE ? 0 : DELIVERY_FEE) : 0;
  const total = subtotal - gameDiscount + tip + deliveryFee;
  // Har aik ka hissa (split bill — dine-in)
  const perPerson = split > 1 ? Math.round((total / split) * 100) / 100 : total;

  const methodLabel = METHODS.find((m) => m.id === method)?.label || "";

  const mealComplete = isDineIn && (orderStatus === "served" || orderStatus === "paid");
  const orderMoreHref = isDineIn ? `/menu?table=${table}` : `/menu?mode=${mode}`;

  const handlePaymentDone = (selectedMethod: MethodId) => {
    const selectedLabel = METHODS.find((m) => m.id === selectedMethod)?.label || "";
    const storedOrderId = getStoredOrderId();
    setMethod(selectedMethod);

    try {
      localStorage.setItem("bistro_paid", "true");
      localStorage.setItem("bistro_order_mode", mode);
      localStorage.setItem("bistro_payment_method", selectedLabel);
    } catch {
      // localStorage na chale to bhi payment flow aage badhe
    }

    // History me isi table ka Served order "Paid" kar do (dine-in)
    try {
      const raw = localStorage.getItem("bistro_order_history");
      const list = raw ? JSON.parse(raw) : null;
      if (Array.isArray(list)) {
        for (let i = 0; i < list.length; i++) {
          if (list[i].table === table && list[i].status === "Served") {
            list[i].status = "Paid";
            list[i].payment = selectedLabel;
            break;
          }
        }
        localStorage.setItem("bistro_order_history", JSON.stringify(list));
      }
    } catch {
      // history na ho to kuch nahi
    }

    // Cart hamesha saaf karo — payment ke baad purana cart kabhi wapas nahi aana chahiye.
    // Served dine-in meal mukammal ho to purane order ke keys bhi saaf karo.
    // Takeaway/delivery ya abhi na serve hue dine-in order ka tracking data rehne do.
    try {
      ["bistro_cart", "bistro_levels", "bistro_instructions", "bistro_game_reward"].forEach((key) =>
        localStorage.removeItem(key)
      );
      if (mealComplete) {
        [
          "bistro_placed_order",
          "bistro_order_status",
          "bistro_order_times",
          "bistro_order_placed_at",
          "bistro_order_instructions",
          "bistro_order_cancelled",
          "bistro_supabase_order_id",
          "bistro_supabase_dismissed_id",
        ].forEach((key) => localStorage.removeItem(key));
      }
    } catch {
      // ignore
    }

    // Supabase row update karo — kitchen/counter/owner ko payment pata chale
    void (async () => {
      const id = storedOrderId || (await findCurrentOrderId());
      if (!id) return;
      await updateOrderPayment(id, selectedLabel);
      if (isDineIn) {
        const row = await fetchOrderById(id);
        if (row && row.status === "served") await updateOrderStatus(id, "paid");
      }
    })();

    setCashDone(true);
  };

  const handleFeedbackSubmit = () => {
    if (stars === 0 || feedbackSubmitted) return;

    // Review save karo — homepage par "Customer Reviews" me dikhegi
    try {
      const stored = localStorage.getItem("bistro_reviews");
      const existing = stored ? JSON.parse(stored) : null;
      const list = Array.isArray(existing) && existing.length > 0 ? existing : [...SAMPLE_REVIEWS];
      list.push({
        name: "Guest",
        stars,
        comment: "",
        date: new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }),
      });
      localStorage.setItem("bistro_reviews", JSON.stringify(list));
    } catch {
      // localStorage na chale to bhi shukriya dikhao
    }

    // 1-2 stars: staff ko foran alert bhejo, taake table par masla hal ho sake.
    // Type column free text hai, is liye "low-rating" seedha save hota hai.
    if (isDineIn && stars <= 2) {
      void createServiceRequest(table, "low-rating", true);
      try {
        const raw = localStorage.getItem("bistro_service_requests");
        const parsed = raw ? JSON.parse(raw) : null;
        const list = Array.isArray(parsed) ? parsed : [];
        const next = list.filter(
          (r: any) => !(r && Number(r.table) === table && r.type === "low-rating")
        );
        next.push({
          id: Date.now(),
          table,
          type: "low-rating",
          time: new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }),
        });
        localStorage.setItem("bistro_service_requests", JSON.stringify(next));
      } catch {
        // Supabase request phir bhi bheji ja chuki hai
      }
    }

    setFeedbackSubmitted(true);
  };

  // ============ THANK-YOU PAGE — payment ke baad ============
  if (cashDone) {
    return (
      <div className="min-h-screen bg-white text-gray-900">
        <header className="sticky top-0 z-50 bg-white shadow-sm">
          <div className="mx-auto flex max-w-6xl items-center px-4 py-3">
            <div className="flex items-center gap-2 text-2xl font-bold text-emerald-900">
              <img src="/bistro-logo.jpg" alt="Maple Street Bistro" className="h-10 w-10 rounded-full object-cover" />
              Maple Street Bistro
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-2xl px-4 py-8">
          <div className="text-center">
            <span className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-green-100">
              <CheckCircle2 className="h-12 w-12 text-green-600" />
            </span>
            <h1 className="mt-5 text-4xl font-extrabold text-emerald-950">Thank you!</h1>
            <p className="mt-2 text-lg text-gray-600">Payment done. We hope to see you again soon.</p>
          </div>

          {/* Receipt */}
          <section className="mt-8 rounded-3xl bg-white p-6 shadow-md">
            <h2 className="flex items-center gap-2 text-xl font-extrabold">
              <Receipt className="h-6 w-6 text-emerald-900" /> Receipt
            </h2>
            <p className="mt-1 text-sm font-semibold text-gray-500">
              {isDineIn ? `Table ${table}` : mode === "takeaway" ? "Takeaway" : "Delivery"} · {methodLabel}
            </p>
            <ul className="mt-5 space-y-3">
              {orderItems.map((it, i) => (
                <li key={i} className="flex items-baseline justify-between gap-4">
                  <span>
                    <span className="font-bold">{it.qty} × {it.name}</span>
                    <span className="block text-sm text-gray-500">${it.price.toFixed(2)} each</span>
                  </span>
                  <span className="font-bold">${(it.price * it.qty).toFixed(2)}</span>
                </li>
              ))}
            </ul>
            <div className="mt-5 space-y-2 border-t pt-4">
              <p className="flex justify-between"><span className="text-gray-600">Subtotal</span><span className="font-semibold">${subtotal.toFixed(2)}</span></p>
              {gameDiscount > 0 && (
                <p className="flex justify-between font-bold text-green-600">
                  <span>Game reward ({gameReward}%)</span><span>-${gameDiscount.toFixed(2)}</span>
                </p>
              )}
              {mode === "delivery" && (
                <p className="flex justify-between">
                  <span className="text-gray-600">Delivery fee</span>
                  <span className="font-semibold">{deliveryFee === 0 ? "FREE" : `$${deliveryFee.toFixed(2)}`}</span>
                </p>
              )}
              <p className="flex justify-between"><span className="text-gray-600">Tip</span><span className="font-semibold">${tip.toFixed(2)}</span></p>
              <p className="flex justify-between border-t pt-3 text-xl font-extrabold">
                <span>Total paid</span><span className="text-emerald-900">${total.toFixed(2)}</span>
              </p>
              {isDineIn && split > 1 && (
                <p className="text-right text-sm font-semibold text-gray-500">
                  Split {split} ways · ${perPerson.toFixed(2)} each
                </p>
              )}
            </div>
          </section>

          {/* Star rating */}
          <section className="mt-6 rounded-3xl bg-white p-6 text-center shadow-md">
            <h2 className="text-xl font-extrabold">How was your meal?</h2>
            {feedbackSubmitted ? (
              <p className="mt-4 rounded-2xl bg-green-100 p-4 font-bold text-green-800">
                {isDineIn && stars <= 2
                  ? "Sorry about that — we've let our staff know."
                  : "Thank you for your rating!"}
              </p>
            ) : (
              <>
                <div className="mt-4 flex justify-center gap-1">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      onClick={() => setStars(n)}
                      aria-label={`${n} star${n === 1 ? "" : "s"}`}
                      className="rounded-full p-1"
                    >
                      <Star className={`h-11 w-11 ${n <= stars ? "fill-yellow-400 text-yellow-400" : "fill-gray-200 text-gray-300"}`} />
                    </button>
                  ))}
                </div>
                <p className="mt-2 min-h-6 text-sm font-semibold text-gray-500">
                  {stars === 0 ? "Tap a star to rate us" : stars <= 2 ? "Sorry — tell us with your rating" : stars === 3 ? "It was okay" : stars === 4 ? "Very good" : "Amazing!"}
                </p>
                <button
                  onClick={handleFeedbackSubmit}
                  disabled={stars === 0}
                  className={`mt-4 w-full rounded-full px-6 py-3.5 font-extrabold text-white ${
                    stars === 0 ? "cursor-not-allowed bg-gray-300" : "bg-emerald-900 hover:bg-emerald-950"
                  }`}
                >
                  Submit Rating
                </button>
              </>
            )}
          </section>

          {/* Next-visit offer */}
          <section className="mt-6 rounded-3xl bg-[#12291e] p-6 text-center text-white shadow-md">
            <Gift className="mx-auto h-10 w-10 text-[#c9a227]" />
            <h2 className="mt-3 text-2xl font-extrabold">Come back soon — 10% off your next visit</h2>
            <p className="mx-auto mt-4 w-fit rounded-2xl border-2 border-dashed border-[#c9a227] px-6 py-3 text-2xl font-extrabold tracking-widest text-[#f5efe4]">
              MAPLE10
            </p>
            <p className="mt-3 text-sm text-[#f5efe4]/80">Sample offer — show this code on your next visit.</p>
          </section>

          <div className="mt-8 grid gap-3 sm:grid-cols-2">
            <Link
              href={orderMoreHref}
              className="flex items-center justify-center gap-2 rounded-full bg-emerald-900 px-6 py-4 text-lg font-extrabold text-white hover:bg-emerald-950"
            >
              <UtensilsCrossed className="h-5 w-5" /> Order More
            </Link>
            <Link
              href="/"
              className="flex items-center justify-center gap-2 rounded-full border-2 border-emerald-900 bg-white px-6 py-4 text-lg font-extrabold text-emerald-900 hover:bg-[#faf6ef]"
            >
              <Home className="h-5 w-5" /> Done
            </Link>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white text-gray-900">
      <header className="sticky top-0 z-50 bg-white shadow-sm">
        <div className="mx-auto flex max-w-6xl items-center px-4 py-3">
          <div className="flex items-center gap-2 text-2xl font-bold text-emerald-900">
            <img src="/bistro-logo.jpg" alt="Maple Street Bistro" className="h-10 w-10 rounded-full object-cover" />
            Maple Street Bistro
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-4 py-8">
        <h1 className="flex items-center gap-2 text-3xl font-extrabold">
          <Receipt className="h-8 w-8 text-emerald-900" /> Your Bill
        </h1>
        <p className="mt-1 font-semibold text-gray-600">
          {isDineIn ? `Table ${table}` : mode === "takeaway" ? "Takeaway" : "Delivery"}
        </p>

        {/* Bill */}
        <section className="mt-6 rounded-3xl bg-white p-6 shadow-md">
          <ul className="space-y-3">
            {orderItems.map((it, i) => (
              <li key={i} className="flex items-baseline justify-between gap-4">
                <span>
                  <span className="font-bold">{it.qty} × {it.name}</span>
                  <span className="block text-sm text-gray-500">${it.price.toFixed(2)} each</span>
                </span>
                <span className="font-bold">${(it.price * it.qty).toFixed(2)}</span>
              </li>
            ))}
          </ul>
          <div className="mt-5 space-y-2 border-t pt-4">
            <p className="flex justify-between"><span className="text-gray-600">Subtotal</span><span className="font-semibold">${subtotal.toFixed(2)}</span></p>
            {gameDiscount > 0 && (
              <p className="flex justify-between font-bold text-green-600">
                <span>Game reward ({gameReward}%)</span><span>-${gameDiscount.toFixed(2)}</span>
              </p>
            )}
            {mode === "delivery" && (
              <p className="flex justify-between">
                <span className="text-gray-600">Delivery fee</span>
                <span className="font-semibold">{deliveryFee === 0 ? "FREE" : `$${deliveryFee.toFixed(2)}`}</span>
              </p>
            )}
            <p className="flex justify-between"><span className="text-gray-600">Tip</span><span className="font-semibold">${tip.toFixed(2)}</span></p>
            <p className="flex justify-between border-t pt-3 text-xl font-extrabold">
              <span>Total</span><span className="text-emerald-900">${total.toFixed(2)}</span>
            </p>
          </div>
        </section>

        {/* Tip */}
        <section className="mt-6 rounded-3xl bg-white p-6 shadow-md">
          <h2 className="flex items-center gap-2 text-xl font-extrabold">
            <HeartHandshake className="h-6 w-6 text-emerald-900" /> Add a tip?
          </h2>
          <div className="mt-4 grid grid-cols-4 gap-2">
            {TIP_OPTIONS.map((t) => (
              <button
                key={t}
                onClick={() => setTip(t)}
                className={`rounded-full px-3 py-3.5 font-extrabold ${
                  tip === t ? "bg-emerald-900 text-white" : "bg-gray-100 hover:bg-[#f5efe4]"
                }`}
              >
                ${t}
              </button>
            ))}
          </div>
        </section>

        {/* Split bill — dine-in only */}
        {isDineIn && (
          <section className="mt-6 rounded-3xl bg-white p-6 shadow-md">
            <h2 className="flex items-center gap-2 text-xl font-extrabold">
              <Users className="h-6 w-6 text-emerald-900" /> Split the bill?
            </h2>
            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {SPLIT_OPTIONS.map((n) => (
                <button
                  key={n}
                  onClick={() => setSplit(n)}
                  className={`rounded-full px-3 py-3.5 font-extrabold ${
                    split === n ? "bg-emerald-900 text-white" : "bg-gray-100 hover:bg-[#f5efe4]"
                  }`}
                >
                  {n} {n === 1 ? "person" : "people"}
                </button>
              ))}
            </div>
            {split > 1 && (
              <p className="mt-4 rounded-2xl bg-[#faf6ef] p-3 text-center font-extrabold text-emerald-950">
                ${perPerson.toFixed(2)} each
              </p>
            )}
          </section>
        )}

        {/* Pay */}
        <div className="mt-8 grid gap-3 sm:grid-cols-2">
          {METHODS.map((m) => {
            const Icon = m.icon;
            return (
              <button
                key={m.id}
                onClick={() => handlePaymentDone(m.id)}
                className={`flex min-h-24 flex-col items-center justify-center gap-1 rounded-3xl px-6 py-5 text-white shadow-md ${
                  m.id === "card" ? "bg-emerald-900 hover:bg-emerald-950" : "bg-[#8a6d1d] hover:bg-[#755c18]"
                }`}
              >
                <span className="flex items-center gap-2 text-xl font-extrabold">
                  <Icon className="h-7 w-7" /> {m.label}
                </span>
                <span className="text-sm font-semibold text-white/85">
                  {m.desc} · ${total.toFixed(2)}
                </span>
              </button>
            );
          })}
        </div>
      </main>
    </div>
  );
}

// useSearchParams ke liye Suspense zaroori hai (Next.js ka rule)
export default function PaymentPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-white text-lg font-bold text-emerald-900">
          Loading payment...
        </div>
      }
    >
      <PaymentContent />
    </Suspense>
  );
}
