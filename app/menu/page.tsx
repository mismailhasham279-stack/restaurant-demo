"use client";
import { Suspense, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  ShoppingCart,
  Plus,
  Minus,
  Clock,
  Search,
  MapPin,
  QrCode,
  ShoppingBag,
  Bike,
  Flame,
} from "lucide-react";

// ---- Wahi 8 sample menu items jo homepage par hain ----
// prepTime = kitne minute me tayyar hoga
// soldOut = aaj khatam ho gaya hai
// level = is item par Spice (Mild/Medium/Hot) ya Sugar (Less/Normal/Extra)
// poochna hai ya nahi — salads, desserts aur soft drink par nahi poochte
// Photos: 23 items ki photos ab ONLINE hain (temporary sample — client ki asli
// photos aane par in URLs ko public/ wali files se badal dena).
const MENU = [
  { id: 1, name: "Classic Cheeseburger", desc: "Beef patty, cheddar, lettuce, tomato", price: 12.99, category: "Burgers", prepTime: 12, soldOut: false, level: "spice", img: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=800&q=80", tag: "Best Seller" },
  { id: 2, name: "BBQ Bacon Burger", desc: "Smoky BBQ sauce, crispy bacon, cheddar", price: 14.99, category: "Burgers", prepTime: 14, soldOut: false, level: "spice", img: "https://images.unsplash.com/photo-1553979459-d2229ba7433b?auto=format&fit=crop&w=800&q=80", tag: "Popular" },
  { id: 3, name: "Mushroom Swiss Burger", desc: "Sauteed mushrooms, Swiss cheese", price: 13.99, category: "Burgers", prepTime: 13, soldOut: false, level: "spice", img: "https://images.unsplash.com/photo-1551782450-a2132b4ba21d?auto=format&fit=crop&w=800&q=80", tag: "" },
  { id: 4, name: "Veggie Burger", desc: "Grilled veggie patty, avocado, greens", price: 11.99, category: "Burgers", prepTime: 10, soldOut: false, level: "spice", img: "https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=800&q=80", tag: "" },
  { id: 5, name: "Margherita Pizza", desc: "Tomato sauce, mozzarella, fresh basil", price: 13.99, category: "Pizza", prepTime: 15, soldOut: false, level: "spice", img: "https://images.unsplash.com/photo-1604382354936-07c5d9983bd3?auto=format&fit=crop&w=800&q=80", tag: "Popular" },
  { id: 6, name: "Pepperoni Pizza", desc: "Pepperoni, mozzarella, tomato sauce", price: 15.99, category: "Pizza", prepTime: 15, soldOut: false, level: "spice", img: "https://images.unsplash.com/photo-1628840042765-356cda07504e?auto=format&fit=crop&w=800&q=80", tag: "Best Seller" },
  { id: 7, name: "BBQ Chicken Pizza", desc: "Grilled chicken, BBQ sauce, red onion", price: 16.99, category: "Pizza", prepTime: 16, soldOut: false, level: "spice", img: "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=800&q=80", tag: "" },
  { id: 8, name: "Veggie Supreme Pizza", desc: "Peppers, mushrooms, onions, olives", price: 14.99, category: "Pizza", prepTime: 15, soldOut: false, level: "spice", img: "https://images.unsplash.com/photo-1571407970349-bc81e7e96d47?auto=format&fit=crop&w=800&q=80", tag: "" },
  { id: 9, name: "Alfredo Pasta", desc: "Creamy alfredo sauce, parmesan", price: 14.49, category: "Pasta & Mains", prepTime: 14, soldOut: false, level: "spice", img: "https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?auto=format&fit=crop&w=800&q=80", tag: "" },
  { id: 10, name: "Spaghetti Bolognese", desc: "Beef bolognese, parmesan", price: 15.49, category: "Pasta & Mains", prepTime: 14, soldOut: false, level: "spice", img: "https://images.unsplash.com/photo-1551183053-bf91a1d81141?auto=format&fit=crop&w=800&q=80", tag: "" },
  { id: 11, name: "Grilled Chicken Plate", desc: "Grilled chicken, veggies, lemon butter", price: 16.99, category: "Pasta & Mains", prepTime: 18, soldOut: false, level: "spice", img: "https://images.unsplash.com/photo-1532550907401-a500c9a57435?auto=format&fit=crop&w=800&q=80", tag: "Chef's Special" },
  { id: 12, name: "Fish and Chips", desc: "Crispy battered fish, fries, tartar sauce", price: 15.99, category: "Pasta & Mains", prepTime: 15, soldOut: false, level: "spice", img: "https://images.unsplash.com/photo-1467003909585-2f8a72700288?auto=format&fit=crop&w=800&q=80", tag: "" },
  { id: 13, name: "Caesar Salad", desc: "Romaine, parmesan, croutons, caesar dressing", price: 9.99, category: "Salads & Sides", prepTime: 8, soldOut: false, level: null, img: "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80", tag: "" },
  { id: 14, name: "Garden Salad", desc: "Fresh greens, tomato, cucumber, house dressing", price: 8.99, category: "Salads & Sides", prepTime: 8, soldOut: false, level: null, img: "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=800&q=80", tag: "" },
  { id: 15, name: "French Fries", desc: "Golden fries, sea salt", price: 5.99, category: "Salads & Sides", prepTime: 8, soldOut: false, level: "spice", img: "https://images.unsplash.com/photo-1573080496219-bb080dd4f877?auto=format&fit=crop&w=800&q=80", tag: "Popular" },
  { id: 16, name: "Garlic Bread", desc: "Toasted bread, garlic butter, herbs", price: 6.49, category: "Salads & Sides", prepTime: 8, soldOut: false, level: null, img: "https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=800&q=80", tag: "" },
  { id: 17, name: "Fresh Lemonade", desc: "Fresh lemons, mint", price: 4.99, category: "Drinks", prepTime: 5, soldOut: false, level: "sugar", img: "https://images.unsplash.com/photo-1621263764928-df1444c5e859?auto=format&fit=crop&w=800&q=80", tag: "" },
  { id: 18, name: "Iced Tea", desc: "Brewed tea, lemon, ice", price: 3.99, category: "Drinks", prepTime: 5, soldOut: false, level: "sugar", img: "https://images.unsplash.com/photo-1556679343-c7306c1976bc?auto=format&fit=crop&w=800&q=80", tag: "" },
  { id: 19, name: "Cold Coffee", desc: "Chilled coffee, milk, ice", price: 5.49, category: "Drinks", prepTime: 5, soldOut: false, level: "sugar", img: "https://images.unsplash.com/photo-1517701604599-bb29b565090c?auto=format&fit=crop&w=800&q=80", tag: "Popular" },
  { id: 20, name: "Soft Drink", desc: "Chilled soda, your choice", price: 2.99, category: "Drinks", prepTime: 2, soldOut: false, level: null, img: "https://images.unsplash.com/photo-1554866585-cd94860890b7?auto=format&fit=crop&w=800&q=80", tag: "" },
  { id: 21, name: "Chocolate Cake", desc: "Rich chocolate layers, fudge frosting", price: 7.99, category: "Desserts", prepTime: 5, soldOut: false, level: null, img: "https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=800&q=80", tag: "" },
  { id: 22, name: "Cheesecake", desc: "Baked cheesecake, berry topping", price: 8.49, category: "Desserts", prepTime: 5, soldOut: false, level: null, img: "https://images.unsplash.com/photo-1524351199678-941a58a3df50?auto=format&fit=crop&w=800&q=80", tag: "" },
  { id: 23, name: "Ice Cream", desc: "Vanilla scoops, chocolate sauce", price: 6.99, category: "Desserts", prepTime: 5, soldOut: false, level: null, img: "https://images.unsplash.com/photo-1563805042-7684c019e1cb?auto=format&fit=crop&w=800&q=80", tag: "" },
];

const CATEGORIES = ["All", "Burgers", "Pizza", "Pasta & Mains", "Salads & Sides", "Drinks", "Desserts"];

// ---- Order mode: Dine-in (table) / Takeaway / Delivery (ghar se) ----
// Table QR se aaya hai to sirf Dine-in — Takeaway/Delivery ka option nahi
// Ghar se khula hai to sirf Takeaway / Delivery — Dine-in nahi (table chahiye)
const MODES = [
  { id: "dine-in", label: "Dine-in", icon: MapPin },
  { id: "takeaway", label: "Takeaway", icon: ShoppingBag },
  { id: "delivery", label: "Delivery", icon: Bike },
];

// ---- Har mode ki apni maloomat (SAMPLE — asli fee/time restaurant se confirm kar ke badal lena) ----
// Dine-in: table par order, khane ke baad Pay Bill
// Takeaway: khud counter se le jao — packing free
// Delivery: ghar par — fee + time neeche
const DELIVERY_FEE = 3.99;
const FREE_DELIVERY_MIN = 35;
const DELIVERY_TIME = "20–30 min";
const TAKEAWAY_TIME = "10–15 min";

// ---- Spice (khane par) aur Sugar (drinks par) — darmiyana default ----
const SPICE_LEVELS = ["Mild", "Medium", "Hot"];
const SUGAR_LEVELS = ["Less", "Normal", "Extra"];

function MenuContent() {
  // QR code se aaya table number — jaise /menu?table=5
  // ?table= hai to customer table par baitha hai → DINE-IN ONLY
  // ?table= nahi hai to ghar se order hai → sirf Takeaway / Delivery
  const searchParams = useSearchParams();
  const tableParam = searchParams.get("table");
  const isTableOrder = tableParam !== null;
  const table = tableParam || "5";

  const [search, setSearch] = useState("");
  const categoryParam = searchParams.get("category");
  const [category, setCategory] = useState(
    categoryParam && CATEGORIES.includes(categoryParam) ? categoryParam : "All"
  );
  const [cart, setCart] = useState<Record<number, number>>({});

  // ---- Order mode ----
  // Table QR se aaya hai to mode hamesha "dine-in" (locked, badal nahi sakta)
  // Ghar se khula hai to default "takeaway" (?mode=delivery se Delivery pehle se chuna ja sakta hai)
  const modeParam = searchParams.get("mode");
  const initialMode = isTableOrder
    ? "dine-in"
    : modeParam === "delivery"
      ? "delivery"
      : "takeaway";
  const [mode, setMode] = useState(initialMode);
  // ---- Spice / Sugar level — har item ki apni pasand, Add karte waqt save hoti hai ----
  const [levels, setLevels] = useState<Record<number, string>>({});

  // Spice/Sugar ki pasand localStorage me bhi save karo — cart page order ke waqt
  // kitchen ko batayega (menu aur cart alag pages hain, is liye yahan se likhna parta hai).
  const pickLevel = (id: number, level: string) => {
    setLevels((prev) => ({ ...prev, [id]: level }));
    try {
      const raw = localStorage.getItem("bistro_levels");
      const map = raw ? JSON.parse(raw) : {};
      const next = { ...(map && typeof map === "object" ? map : {}), [id]: level };
      localStorage.setItem("bistro_levels", JSON.stringify(next));
    } catch {
      // localStorage na chale to bhi menu chalta rahe
    }
  };
  // Wapas aao to pehle chuni hui pasand wapas dikhao
  useEffect(() => {
    try {
      const raw = localStorage.getItem("bistro_levels");
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") setLevels(parsed);
    } catch {
      // ignore
    }
  }, []);

  // ---- Cart localStorage se parho — khaali ho to cart bhi khaali karo ----
  const restoreCartFromStorage = () => {
    try {
      const raw = localStorage.getItem("bistro_cart");
      if (!raw) {
        setCart({});
        return;
      }
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed) || parsed.length === 0) {
        setCart({});
        return;
      }
      const restored: Record<number, number> = {};
      parsed.forEach((s: any) => {
        const m = MENU.find((x) => x.name === s.name);
        if (m) restored[m.id] = Number(s.qty) || 1;
      });
      setCart(restored);
    } catch {
      // kuch ghalat ho to cart khaali hi rehne do
      setCart({});
    }
  };

  // ---- Pehle se save hua cart wapas lao — cart page se wapas aao to items na khoyein ----
  const firstSave = useRef(true);
  useEffect(() => {
    restoreCartFromStorage();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ---- Wapas aao (Back button / tab) to cart phir se parho + category "All" karo ----
  // (Back dabane par Next.js purana page wapas lata hai — cart tab bhi purana dikhta hai)
  useEffect(() => {
    const onPop = () => {
      restoreCartFromStorage();
      setCategory(categoryParam && CATEGORIES.includes(categoryParam) ? categoryParam : "All");
    };
    const onFocus = () => restoreCartFromStorage();
    const onVis = () => {
      if (!document.hidden) restoreCartFromStorage();
    };
    window.addEventListener("popstate", onPop);
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      window.removeEventListener("popstate", onPop);
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVis);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ---- Cart badle to localStorage "bistro_cart" me save karo — cart aur payment page use karenge ----
  useEffect(() => {
    // Pehli dafa save mat karo — pehle load effect ko purana cart lane do
    if (firstSave.current) {
      firstSave.current = false;
      return;
    }
    try {
      const saved = Object.entries(cart).map(([id, qty]) => {
        const m = MENU.find((x) => x.id === Number(id))!;
        return { name: m.name, qty, price: m.price, img: m.img };
      });
      localStorage.setItem("bistro_cart", JSON.stringify(saved));
    } catch {
      // localStorage na chale to bhi menu chalta rahe
    }
  }, [cart]);

  const filtered = MENU.filter(
    (m) =>
      (category === "All" || m.category === category) &&
      m.name.toLowerCase().includes(search.toLowerCase())
  );

  const addToCart = (id: number) =>
    setCart((prev) => ({ ...prev, [id]: (prev[id] || 0) + 1 }));

  const changeQty = (id: number, delta: number) =>
    setCart((prev) => {
      const next = { ...prev, [id]: (prev[id] || 0) + delta };
      if (next[id] <= 0) delete next[id];
      return next;
    });

  const itemCount = Object.values(cart).reduce((s, q) => s + q, 0);
  const total = Object.entries(cart).reduce(
    (sum, [id, qty]) => sum + (MENU.find((m) => m.id === Number(id))?.price || 0) * qty,
    0
  );

  // ---- Har mode ki apni line — menu ka subtitle mode ke hisaab se badalta hai ----
  const modeSubtitle =
    mode === "dine-in"
      ? "Choose your favourites, tap Add — your order goes straight to the kitchen."
      : mode === "takeaway"
        ? "Choose your favourites — pick up from the counter once ready."
        : "Your order arrives at home — add your address in the cart.";

  // ---- Har item ki tayyari ka time — mode ke hisaab se alag likha hota hai ----
  // Dine-in: sirf banne ka time · Takeaway: pickup ke liye tayyar · Delivery: banne ka time + delivery ka time
  const prepLabel = (prepTime: number) =>
    mode === "delivery"
      ? `Ready in ${prepTime} min + 30 min delivery`
      : mode === "takeaway"
        ? `Ready for pickup in ${prepTime} min`
        : `Ready in ${prepTime} min`;

  return (
    <div className="min-h-screen bg-white pb-28 text-gray-900">
      {/* ============ TABLE BANNER — QR se aaya table ============ */}
      <div className="bg-emerald-900 px-4 py-4 text-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white/20">
              {mode === "dine-in" ? (
                <MapPin className="h-6 w-6" />
              ) : mode === "takeaway" ? (
                <ShoppingBag className="h-6 w-6" />
              ) : (
                <Bike className="h-6 w-6" />
              )}
            </span>
            <div>
              {mode === "dine-in" ? (
                <>
                  <p className="text-2xl font-extrabold">Table {table}</p>
                  <p className="text-sm text-[#f5efe4]">Maple Street Bistro · Scan to order</p>
                </>
              ) : mode === "takeaway" ? (
                <>
                  <p className="text-2xl font-extrabold">Takeaway</p>
                  <p className="text-sm text-[#f5efe4]">Pick up from the counter</p>
                </>
              ) : (
                <>
                  <p className="text-2xl font-extrabold">Delivery</p>
                  <p className="text-sm text-[#f5efe4]">Delivered to your door</p>
                </>
              )}
            </div>
          </div>
          {mode === "dine-in" && (
            <span className="hidden items-center gap-2 rounded-full bg-white/20 px-3 py-1 text-sm font-semibold sm:flex">
              <QrCode className="h-4 w-4" /> QR Order
            </span>
          )}
        </div>
      </div>

      {/* ============ HEADER ============ */}
      <header className="sticky top-0 z-50 bg-white shadow-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <Link href="/" className="flex items-center gap-2 text-2xl font-bold text-emerald-900">
            <img src="/bistro-logo.jpg" alt="Maple Street Bistro" className="h-10 w-10 rounded-full object-cover" /> Maple Street Bistro
          </Link>
          <p className="font-semibold text-gray-600">
            {mode === "dine-in" ? `Table ${table}` : mode === "takeaway" ? "Takeaway" : "Delivery"}
          </p>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6">
        {/* ============ ORDER MODE TOGGLE ============ */}
        {/* Table QR se aaya hai to toggle bilkul nahi dikhta — sirf Dine-in */}
        {/* Ghar se khula hai to sirf Takeaway / Delivery — Dine-in ka option nahi */}
        {!isTableOrder && (
          <div className="flex gap-2 rounded-2xl bg-gray-100 p-2">
            {MODES.filter((m) => m.id !== "dine-in").map((m) => {
            const Icon = m.icon;
            return (
              <button
                key={m.id}
                onClick={() => setMode(m.id)}
                className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-3 py-3 font-bold ${
                  mode === m.id ? "bg-emerald-900 text-white shadow" : "text-gray-600 hover:bg-[#f5efe4]"
                }`}
              >
                <Icon className="h-5 w-5" /> {m.label}
              </button>
            );
            })}
          </div>
        )}

        {/* ============ MODE INFO STRIP — har mode ki apni maloomat ============ */}
        {/* Dine-in: order kitchen ko, payment khane ke baad · Takeaway: pickup time + counter · Delivery: time + fee + FREE limit */}
        <div className="mt-4 rounded-2xl bg-[#faf6ef] p-4 text-center text-sm font-semibold text-emerald-950">
          {mode === "dine-in" ? (
            <>Order goes straight to the kitchen · pay from Pay Bill after your meal</>
          ) : mode === "takeaway" ? (
            <>Pickup: ready in {TAKEAWAY_TIME} · Collect from the counter · Packing free</>
          ) : (
            <>Delivery: {DELIVERY_TIME} · Fee ${(DELIVERY_FEE).toFixed(2)} · FREE above ${(FREE_DELIVERY_MIN).toFixed(2)}</>
          )}
        </div>

        <h1 className="mt-6 text-3xl font-bold">Menu</h1>
        <p className="mt-1 text-gray-600">{modeSubtitle}</p>

        {/* ============ SEARCH BOX ============ */}
        <div className="relative mt-6">
          <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search — e.g. Cheeseburger, Pepperoni Pizza..."
            className="w-full rounded-full border-2 border-gray-200 py-3 pl-12 pr-4 font-medium outline-none focus:border-emerald-900"
          />
        </div>

        {/* ============ CATEGORY FILTER ============ */}
        <div className="mt-5 flex flex-wrap gap-2">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              onClick={() => setCategory(c)}
              className={`rounded-full px-5 py-3 font-semibold sm:py-2 ${category === c ? "bg-emerald-900 text-white" : "bg-gray-100 hover:bg-[#f5efe4]"}`}
            >
              {c}
            </button>
          ))}
        </div>

        {/* ============ NO RESULT ============ */}
        {filtered.length === 0 && (
          <div className="mt-10 rounded-3xl bg-[#faf6ef] p-10 text-center">
            <p className="text-xl font-bold">Nothing found</p>
            <p className="mt-2 text-gray-600">Try a different search or category.</p>
          </div>
        )}

        {/* ============ MENU GRID ============ */}
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {filtered.map((item) => {
            const qty = cart[item.id] || 0;
            const chosenLevel = levels[item.id] || (item.level === "spice" ? "Medium" : "Normal");
            return (
              <div
                key={item.id}
                className={`overflow-hidden rounded-2xl bg-white shadow-md ${item.soldOut ? "opacity-70" : ""}`}
              >
                <div className="relative">
                  <img
                    src={item.img}
                    alt={item.name}
                    className={`h-44 w-full object-cover ${item.soldOut ? "grayscale" : ""}`}
                  />
                  {item.soldOut ? (
                    <span className="absolute left-3 top-3 rounded-full bg-gray-800 px-3 py-1 text-xs font-bold text-white">
                      Sold Out
                    </span>
                  ) : (
                    item.tag && (
                      <span className="absolute left-3 top-3 rounded-full bg-emerald-900 px-3 py-1 text-xs font-bold text-white">
                        {item.tag}
                      </span>
                    )
                  )}
                </div>
                <div className="p-4">
                  <h3 className="text-lg font-bold">{item.name}</h3>
                  <p className="mt-1 text-sm text-gray-500">{item.desc}</p>
                  {/* Prep time — har item par, mode ke hisaab se alag likha hota hai */}
                  <p className="mt-2 flex items-center gap-1 text-sm font-semibold text-gray-600">
                    <Clock className="h-4 w-4 text-emerald-900" /> {prepLabel(item.prepTime)}
                  </p>
                  {/* ============ SPICE / SUGAR — Mild/Medium/Hot ya Less/Normal/Extra ============ */}
                  {/* Sirf un items par jin par level poochna hai — salads / desserts par nahi */}
                  {!item.soldOut && item.level && (
                    <div className="mt-3">
                      <p className="flex items-center gap-1 text-sm font-semibold text-gray-600">
                        <Flame className="h-4 w-4 text-emerald-900" /> {item.level === "spice" ? "Spice:" : "Sugar:"}
                      </p>
                      <div className="mt-2 flex gap-2">
                        {(item.level === "spice" ? SPICE_LEVELS : SUGAR_LEVELS).map((level) => (
                          <button
                            key={level}
                            onClick={() => pickLevel(item.id, level)}
                            className={`flex-1 rounded-full px-2 py-3 text-sm font-bold sm:py-1.5 ${
                              chosenLevel === level
                                ? "bg-emerald-900 text-white"
                                : "bg-gray-100 hover:bg-[#f5efe4]"
                            }`}
                          >
                            {level}
                          </button>
                        ))}
                      </div>
                      {qty > 0 && (
                        <p className="mt-2 text-xs font-semibold text-emerald-900">
                          In cart: {item.name} · {item.level === "spice" ? "Spice" : "Sugar"} {chosenLevel}
                        </p>
                      )}
                    </div>
                  )}
                  <div className="mt-4 flex items-center justify-between">
                    <span className="text-lg font-bold text-emerald-900">${(item.price).toFixed(2)}</span>
                    {item.soldOut ? (
                      <button
                        disabled
                        className="cursor-not-allowed rounded-full bg-gray-300 px-4 py-2 text-sm font-semibold text-gray-600"
                      >
                        Sold Out
                      </button>
                    ) : qty === 0 ? (
                      <button
                        onClick={() => addToCart(item.id)}
                        className="flex items-center gap-1 rounded-full bg-emerald-900 px-4 py-3 text-sm font-semibold text-white hover:bg-emerald-950 sm:py-2"
                      >
                        <Plus className="h-4 w-4" /> Add
                      </button>
                    ) : (
                      <div className="flex items-center gap-3 rounded-full bg-[#f5efe4] px-2 py-1">
                        <button
                          onClick={() => changeQty(item.id, -1)}
                          className="flex h-11 w-11 items-center justify-center rounded-full bg-white font-bold shadow-sm hover:bg-emerald-200 sm:h-8 sm:w-8"
                        >
                          <Minus className="h-4 w-4" />
                        </button>
                        <span className="w-6 text-center font-bold">{qty}</span>
                        <button
                          onClick={() => changeQty(item.id, 1)}
                          className="flex h-11 w-11 items-center justify-center rounded-full bg-white font-bold shadow-sm hover:bg-emerald-200 sm:h-8 sm:w-8"
                        >
                          <Plus className="h-4 w-4" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <p className="mt-8 rounded-2xl bg-[#faf6ef] p-4 text-center text-sm text-emerald-950">
          Demo menu — sample dishes and prices. The real menu, photos and prices
          are added for each restaurant.
        </p>
      </main>

      {/* ============ FLOATING VIEW ORDER BUTTON — neeche right corner ============ */}
      {itemCount > 0 && (
        <Link
          href={isTableOrder ? `/cart?table=${table}&mode=${mode}` : `/cart?mode=${mode}`}
          className="fixed bottom-5 right-5 z-50 flex flex-col items-center rounded-full bg-emerald-900 px-6 py-3 text-white shadow-xl hover:bg-emerald-950"
        >
          <span className="flex items-center gap-2 font-bold">
            <ShoppingCart className="h-5 w-5" /> View Order
          </span>
          <span className="text-xs text-emerald-200">
            {itemCount} item{itemCount > 1 ? "s" : ""} · ${(total).toFixed(2)}
          </span>
        </Link>
      )}

    </div>
  );
}

// useSearchParams ke liye Suspense zaroori hai (Next.js ka rule)
export default function MenuPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-white text-lg font-bold text-emerald-900">
          Menu is loading...
        </div>
      }
    >
      <MenuContent />
    </Suspense>
  );
}
