"use client";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  fetchOrderById,
  findCurrentOrderId,
  updateOrderPayment,
  updateOrderStatus,
} from "../../lib/supabase-orders";
import {
  UtensilsCrossed,
  Receipt,
  ArrowLeft,
  Banknote,
  CreditCard,
  Check,
  CheckCircle2,
  Info,
  Star,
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
  const cash =
    mode === "dine-in"
      ? { label: "Cash on Table", desc: "Pay cash at the table" }
      : mode === "takeaway"
        ? { label: "Cash on Pickup", desc: "Pay cash at the counter" }
        : { label: "Cash on Delivery", desc: "Pay cash at home" };
  const card =
    mode === "dine-in"
      ? { label: "Card on Table", desc: "Pay by card at the table" }
      : mode === "takeaway"
        ? { label: "Card on Pickup", desc: "Pay by card at the counter" }
        : { label: "Card on Delivery", desc: "Pay by card at home" };
  return [
    { id: "cash", label: cash.label, desc: cash.desc, icon: Banknote },
    { id: "card", label: card.label, desc: card.desc, icon: CreditCard },
  ];
}

function PaymentContent() {
  // Cart page se aaye table number aur mode — jaise /payment?table=5&mode=dine-in
  // Takeaway / Delivery me table nahi hota — sirf ?mode= aata hai
  const searchParams = useSearchParams();
  const router = useRouter();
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
  const [showCustom, setShowCustom] = useState(false);
  const [customTip, setCustomTip] = useState("");

  // ---- Split bill (default: 1 — akela) — SIRF DINE-IN ----
  const [split, setSplit] = useState(1);

  const [method, setMethod] = useState<MethodId>("cash");
  const [cashDone, setCashDone] = useState(false);

  // ---- Feedback form (Payment Done ke baad) ----
  const [stars, setStars] = useState(0);
  const [fbName, setFbName] = useState("");
  const [fbComment, setFbComment] = useState("");
  const [feedbackSubmitted, setFeedbackSubmitted] = useState(false);

  const subtotal = orderItems.reduce((s, it) => s + it.price * it.qty, 0);
  const service = 0;
  // Game reward subtotal par lagta hai — tip se pehle (10% ya 20%)
  const gameDiscount =
    gameReward === 10 || gameReward === 20 ? Math.round(subtotal * gameReward) / 100 : 0;
  // Delivery fee — SAMPLE: $35+ par FREE, warna $3.99 (sirf delivery mode)
  const deliveryFee = mode === "delivery" ? (subtotal - gameDiscount >= FREE_DELIVERY_ABOVE ? 0 : DELIVERY_FEE) : 0;
  const total = subtotal - gameDiscount + service + tip + deliveryFee;
  // Har aik ka hissa (split bill — dine-in)
  const perPerson = split > 1 ? Math.round((total / split) * 100) / 100 : total;

  const methodLabel = METHODS.find((m) => m.id === method)?.label || "";

  // ---- Tracking ka link — mode hamesha sath (table sirf dine-in me) ----
  const trackHref = isDineIn ? `/track?table=${table}&mode=dine-in` : `/track?mode=${mode}`;
  const cartHref = isDineIn ? `/cart?table=${table}&mode=dine-in` : `/cart?mode=${mode}`;

  const handlePaymentDone = () => {
    // Payment ho gayi — tracking page par Pay Bill chhup jaye, Verification Pending dikhe
    try {
      localStorage.setItem("bistro_paid", "true");
      localStorage.setItem("bistro_order_mode", mode);
    } catch {
      // localStorage na chale to bhi aage badho
    }
    // Payment method save karo — kitchen history me dikhega (Cash / Card)
    try {
      localStorage.setItem("bistro_payment_method", methodLabel);
    } catch {
      // ignore
    }
    // History me isi table ka Served order "Paid" kar do (dine-in: serve ke baad pay)
    try {
      const raw = localStorage.getItem("bistro_order_history");
      const list = raw ? JSON.parse(raw) : null;
      if (Array.isArray(list)) {
        for (let i = 0; i < list.length; i++) {
          if (list[i].table === table && list[i].status === "Served") {
            list[i].status = "Paid";
            list[i].payment = methodLabel;
            break;
          }
        }
        localStorage.setItem("bistro_order_history", JSON.stringify(list));
      }
    } catch {
      // history na ho to kuch nahi
    }
    // Supabase row bhi update karo — kitchen/counter/owner ko payment pata chale
    void (async () => {
      const id = await findCurrentOrderId();
      if (!id) return;
      await updateOrderPayment(id, methodLabel);
      // Dine-in: serve ke baad pay — served order ko paid karo (serve se pehle paid NAHI)
      if (isDineIn) {
        const row = await fetchOrderById(id);
        if (row && row.status === "served") await updateOrderStatus(id, "paid");
      }
    })();
    // Cash / Card — payment counter/table par hoti hai, abhi "Order Confirm!" dikhao.
    setCashDone(true);
  };

  const handleFeedbackSubmit = () => {
    if (stars === 0) return;
    // Review save karo — homepage par "Customer Reviews" me dikhegi
    try {
      const stored = localStorage.getItem("bistro_reviews");
      const existing = stored ? JSON.parse(stored) : null;
      const list = Array.isArray(existing) && existing.length > 0 ? existing : [...SAMPLE_REVIEWS];
      list.push({
        name: fbName.trim() || "Guest",
        stars,
        comment: fbComment.trim(),
        date: new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }),
      });
      localStorage.setItem("bistro_reviews", JSON.stringify(list));
    } catch {
      // localStorage na chale to bhi shukriya dikhao
    }
    setFeedbackSubmitted(true);
  };

  // ============ CASH / CARD SUCCESS STATE — Cash ya Card + Confirm ============
  if (cashDone) {
    return (
      <div className="min-h-screen bg-white text-gray-900">
        <header className="sticky top-0 z-50 bg-white shadow-sm">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
            <Link href="/" className="flex items-center gap-2 text-2xl font-bold text-emerald-900">
              <img src="/bistro-logo.jpg" alt="Maple Street Bistro" className="h-10 w-10 rounded-full object-cover" /> Maple Street Bistro
            </Link>
          </div>
        </header>
        <main className="mx-auto max-w-2xl px-4 py-8 text-center">
          <span className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-green-100">
            <CheckCircle2 className="h-12 w-12 text-green-600" />
          </span>
          <h1 className="mt-6 text-3xl font-extrabold text-green-700">Order Confirm!</h1>
          <p className="mt-3 text-lg text-gray-600">
            Order #25 ·{" "}
            {isDineIn
              ? `Table ${table} · ${methodLabel}`
              : mode === "takeaway"
                ? `Takeaway · ${methodLabel}`
                : `Delivery · ${methodLabel}`}{" "}
            · ${(total).toFixed(2)}
          </p>

          {/* Logo — Thank-you card ke upar */}
          <img
            src="/bistro-logo.jpg"
            alt="Maple Street Bistro"
            className="mx-auto mt-6 h-20 w-20 rounded-full object-cover ring-2 ring-[#c9a227]"
          />
          {/* Shukriya card — payment ke baad */}
          <div className="mt-4 rounded-2xl bg-[#12291e] p-6 text-center text-white shadow-md">
            <UtensilsCrossed className="mx-auto h-10 w-10 text-[#c9a227]" />
            <p className="mt-3 text-2xl font-extrabold">Thank you!</p>
            <p className="mt-2 text-[#f5efe4]">
              Your order is confirmed. We hope you love the food — please come again!
            </p>
          </div>

          {/* Naram thank-you card — mode ke hisab se (Cash ya Card) */}
          <div className="mt-6 rounded-2xl bg-green-50 p-6">
            <p className="text-xl font-extrabold text-green-800">
              {method === "card"
                ? "Pay by card — Thank you!"
                : isDineIn
                  ? "Pay cash at the table — Thank you!"
                  : mode === "takeaway"
                    ? "Pay cash at the counter — Thank you!"
                    : "Pay cash to the rider — Thank you!"}
            </p>
            <p className="mt-2 text-green-800">
              {method === "card"
                ? isDineIn
                  ? `Order is served — staff will bring the card machine to the table. Keep $${total.toFixed(2)} ready.`
                  : mode === "takeaway"
                    ? `Order is confirmed — being made. Once ready, show Order #25 at the counter and pay by card machine — keep $${total.toFixed(2)} ready.`
                    : `Order is confirmed — being made. Pay by card machine when the rider arrives — keep $${total.toFixed(2)} ready.`
                : isDineIn
                  ? `Order is served — staff will collect cash at the table. Keep $${total.toFixed(2)} ready.`
                  : mode === "takeaway"
                    ? `Order is confirmed — being made. Once ready, show Order #25 at the counter and pay cash — keep $${total.toFixed(2)} ready.`
                    : `Order is confirmed — being made. Pay cash when the rider arrives — keep $${total.toFixed(2)} ready.`}
            </p>
          </div>

          {/* ============ FEEDBACK FORM — SIRF DINE-IN (order mil gaya, is liye abhi feedback theek hai) ============ */}
          {/* Takeaway / Delivery me order abhi mila hi nahi — wahan feedback tracking page par order milne ke baad aayegi. */}
          {isDineIn && (
          <div className="mt-6 rounded-2xl bg-white p-6 text-center shadow-md">
            <h2 className="text-xl font-bold">Your feedback — how was your meal?</h2>
            {feedbackSubmitted ? (
              <p className="mt-4 rounded-xl bg-green-100 p-4 font-bold text-green-700">
                Thank you! Your review is now on the website.
              </p>
            ) : (
              <>
                <div className="mt-4 flex justify-center gap-2">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button key={n} onClick={() => setStars(n)} aria-label={`${n} star`} className="p-1">
                      <Star
                        className={`h-10 w-10 ${
                          n <= stars ? "fill-yellow-400 text-yellow-400" : "fill-gray-200 text-gray-300"
                        }`}
                      />
                    </button>
                  ))}
                </div>
                <p className="mt-2 text-sm text-gray-500">
                  {stars === 0
                    ? "Tap a star — 1 to 5"
                    : stars <= 2
                      ? "Sorry! We'll do better next time."
                      : stars === 3
                        ? "It was okay — Thank you!"
                        : stars === 4
                          ? "Very good — Thank you!"
                          : "Amazing! Thank you!"}
                </p>
                <input
                  type="text"
                  value={fbName}
                  onChange={(e) => setFbName(e.target.value)}
                  placeholder="Your name — e.g. Ahmed"
                  className="mt-4 w-full rounded-2xl border-2 border-gray-200 p-3 outline-none focus:border-emerald-900"
                />
                <textarea
                  value={fbComment}
                  onChange={(e) => setFbComment(e.target.value)}
                  placeholder="Want to say something? — e.g. the burger was so tasty..."
                  rows={3}
                  className="mt-3 w-full rounded-2xl border-2 border-gray-200 p-3 text-left outline-none focus:border-emerald-900"
                />
                <button
                  onClick={handleFeedbackSubmit}
                  disabled={stars === 0}
                  className={`mt-4 w-full rounded-full px-6 py-3 font-bold text-white ${
                    stars === 0 ? "cursor-not-allowed bg-gray-300" : "bg-emerald-900 hover:bg-emerald-950"
                  }`}
                >
                  Submit Feedback
                </button>
                {stars === 0 && (
                  <p className="mt-2 text-sm text-gray-500">Choose a star first, then tap Submit.</p>
                )}
              </>
            )}
          </div>
          )}

          {/* Back to Home — payment ke baad */}
          <Link
            href="/"
            className="mx-auto mt-6 flex w-fit items-center justify-center gap-2 rounded-full border-2 border-emerald-900 bg-white px-10 py-3 font-bold text-emerald-900 hover:bg-[#faf6ef]"
          >
            <Home className="h-5 w-5" /> Back to Home
          </Link>

        </main>
      </div>
    );
  }


  return (
    <div className="min-h-screen bg-white text-gray-900">
      {/* ============ NAVBAR ============ */}
      <header className="sticky top-0 z-50 bg-white shadow-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <Link href="/" className="flex items-center gap-2 text-2xl font-bold text-emerald-900">
            <img src="/bistro-logo.jpg" alt="Maple Street Bistro" className="h-10 w-10 rounded-full object-cover" /> Maple Street Bistro
          </Link>
          <Link href={cartHref} className="flex items-center gap-1 font-semibold hover:text-emerald-900">
            <ArrowLeft className="h-5 w-5" /> Back to Order
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-4 py-8">
        <h1 className="flex items-center gap-2 text-3xl font-bold">
          <Receipt className="h-8 w-8 text-emerald-900" /> Payment
        </h1>
        <p className="mt-1 text-gray-600">
          {isDineIn
            ? `Table ${table} · Order #25 — order is served, now pay the bill.`
            : mode === "takeaway"
              ? "Takeaway · Order #25 — pay first, then pick up from the counter."
              : "Delivery · Order #25 — pay first, then the rider brings it home."}
        </p>

        {/* ============ MANUAL PAYMENT NOTE ============ */}
        <div className="mt-6 flex gap-3 rounded-2xl bg-[#faf6ef] p-4 text-sm text-emerald-950">
          <Info className="h-5 w-5 shrink-0 text-emerald-700" />
          <p>
            <span className="font-bold">Payment is simple</span> — pay cash or by card
            at the table, counter, or to the rider. No online payment needed
            on the website.
          </p>
        </div>

        {/* ============ ORDER SUMMARY ============ */}
        <div className="mt-6 rounded-2xl bg-white p-6 shadow-md">
          <h2 className="text-xl font-bold">Order Summary</h2>
          <ul className="mt-4 space-y-4">
            {orderItems.map((it, i) => (
              <li key={i} className="flex items-center gap-4">
                <img src={it.img} alt={it.name} className="h-16 w-16 rounded-xl object-cover" />
                <div className="flex-1">
                  <p className="font-bold">{it.name}</p>
                  <p className="text-sm text-gray-500">${(it.price).toFixed(2)} × {it.qty}</p>
                </div>
                <p className="font-bold">${(it.price * it.qty).toFixed(2)}</p>
              </li>
            ))}
          </ul>
          <div className="mt-4 space-y-2 border-t pt-4">
            <p className="flex justify-between"><span className="text-gray-600">Subtotal</span><span className="font-semibold">${(subtotal).toFixed(2)}</span></p>
            {gameReward > 0 && (
              <p className="flex justify-between font-bold text-green-600"><span>Game reward ({gameReward}%)</span><span>-${(gameDiscount).toFixed(2)}</span></p>
            )}
            {mode === "delivery" && (
              <p className="flex justify-between">
                <span className="text-gray-600">Delivery fee</span>
                <span className="font-semibold text-emerald-900">{deliveryFee === 0 ? "FREE" : `$${deliveryFee.toFixed(2)}`}</span>
              </p>
            )}
            <p className="flex justify-between"><span className="text-gray-600">Service charges</span><span className="font-semibold text-green-600">Free</span></p>
            <p className="flex justify-between"><span className="text-gray-600">Tip</span><span className="font-semibold">{tip > 0 ? `$${tip.toFixed(2)}` : "—"}</span></p>
            <p className="flex justify-between border-t pt-3 text-lg font-bold">
              <span>Total</span>
              <span className="text-emerald-900">${(total).toFixed(2)}</span>
            </p>
          </div>
        </div>

        {/* ============ PAYMENT METHODS ============ */}
        <h2 className="mt-8 text-xl font-bold">Choose Payment Method</h2>
        <div className="mt-4 space-y-2">
          {METHODS.map((m) => {
            const Icon = m.icon;
            const selected = method === m.id;
            return (
              <button
                key={m.id}
                onClick={() => setMethod(m.id)}
                className={`flex w-full items-center gap-3 rounded-2xl border-2 p-4 text-left ${
                  selected ? "border-emerald-900 bg-[#faf6ef]" : "border-gray-200 hover:border-emerald-300"
                }`}
              >
                <span className={`flex h-12 w-12 items-center justify-center rounded-full ${selected ? "bg-emerald-900 text-white" : "bg-gray-100 text-gray-600"}`}>
                  <Icon className="h-6 w-6" />
                </span>
                <span className="flex-1">
                  <span className="block font-bold">{m.label}</span>
                  <span className="block text-sm text-gray-500">{m.desc}</span>
                </span>
                {selected && (
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-900 text-white">
                    <Check className="h-4 w-4" />
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {method === "cash" && (
          <div className="mt-4 flex gap-3 rounded-2xl bg-green-50 p-4 text-sm text-green-900">
            <Check className="h-5 w-5 shrink-0 text-green-600" />
            <p>
              {isDineIn
                ? `Nothing to do — staff will collect cash at the table when your order arrives. Keep $${total.toFixed(2)} ready.`
                : mode === "takeaway"
                  ? `Nothing to do — show Order #25 at the counter and pay cash. Keep $${total.toFixed(2)} ready.`
                  : `Nothing to do — pay cash when the rider arrives. Keep $${total.toFixed(2)} ready.`}
            </p>
          </div>
        )}
        {method === "card" && (
          <div className="mt-4 flex gap-3 rounded-2xl bg-blue-50 p-4 text-sm text-blue-900">
            <Check className="h-5 w-5 shrink-0 text-blue-600" />
            <p>
              {isDineIn
                ? `Staff will bring the card machine when your order arrives — pay $${total.toFixed(2)} by card then.`
                : mode === "takeaway"
                  ? `Pay $${total.toFixed(2)} by card machine at the counter when you pick up.`
                  : `The rider brings the card machine — pay $${total.toFixed(2)} by card at home.`}
            </p>
          </div>
        )}

        {/* ============ TIP (OPTIONAL) — payment ke waqt (sab modes me) ============ */}
        <div className="mt-6 rounded-2xl bg-white p-6 shadow-md">
          <h2 className="flex items-center gap-2 text-xl font-bold">
            <HeartHandshake className="h-6 w-6 text-emerald-900" /> Tip (optional)
          </h2>
          <p className="mt-1 text-sm text-gray-500">A thank-you for the staff — completely optional.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {TIP_OPTIONS.map((t) => (
              <button
                key={t}
                onClick={() => { setTip(t); setShowCustom(false); setCustomTip(""); }}
                className={`rounded-full px-4 py-3 font-bold ${tip === t && !showCustom ? "bg-emerald-900 text-white" : "bg-gray-100 hover:bg-[#f5efe4]"}`}
              >
                ${(t).toFixed(2)}
              </button>
            ))}
            <button
              onClick={() => setShowCustom(true)}
              className={`rounded-full px-4 py-3 font-bold ${showCustom ? "bg-emerald-900 text-white" : "bg-gray-100 hover:bg-[#f5efe4]"}`}
            >
              Custom
            </button>
          </div>
          {showCustom && (
            <input
              type="number"
              min={0}
              value={customTip}
              onChange={(e) => { setCustomTip(e.target.value); setTip(Number(e.target.value) || 0); }}
              placeholder="Enter your own tip — e.g. 3"
              className="mt-3 w-full rounded-2xl border-2 border-gray-200 p-3 outline-none focus:border-emerald-900"
            />
          )}
        </div>

        {/* ============ SPLIT BILL — SIRF DINE-IN ============ */}
        {isDineIn && (
          <div className="mt-6 rounded-2xl bg-white p-6 shadow-md">
            <h2 className="flex items-center gap-2 text-xl font-bold">
              <Users className="h-6 w-6 text-emerald-900" /> Split Bill
            </h2>
            <p className="mt-1 text-sm text-gray-500">How many people are splitting the bill?</p>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {SPLIT_OPTIONS.map((n) => (
                <button
                  key={n}
                  onClick={() => setSplit(n)}
                  className={`rounded-full px-3 py-3 font-bold ${
                    split === n ? "bg-emerald-900 text-white" : "bg-gray-100 hover:bg-[#f5efe4]"
                  }`}
                >
                  {n} {n === 1 ? "person" : "people"}
                </button>
              ))}
            </div>
            {split > 1 && (
              <p className="mt-3 rounded-xl bg-[#faf6ef] p-3 text-center font-bold text-emerald-950">
                Each person's share: ${(perPerson).toFixed(2)} ({split} × ${(perPerson).toFixed(2)} = ${(total).toFixed(2)})
              </p>
            )}
          </div>
        )}

        {/* ============ PAYMENT DONE / CONFIRM ============ */}
        <button
          onClick={handlePaymentDone}
          className="mx-auto mt-8 flex w-fit items-center justify-center gap-2 rounded-full bg-emerald-900 px-10 py-4 text-lg font-bold text-white hover:bg-emerald-950"
        >
          <Check className="h-6 w-6" /> {`Confirm Order · $${total.toFixed(2)}`}
        </button>
        <p className="mt-3 text-center text-sm text-gray-500">
          {isDineIn
            ? "Confirm and payment completes — then live tracking shows."
            : "Confirm and your order goes to the kitchen — then live tracking shows."}
        </p>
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
