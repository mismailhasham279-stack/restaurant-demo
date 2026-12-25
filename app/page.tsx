"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Playfair_Display, Cormorant_Garamond } from "next/font/google";
import {
  QrCode,
  UtensilsCrossed,
  ChefHat,
  Clock,
  Star,
  Phone,
  MapPin,
  ShoppingCart,
  ShoppingBag,
  Plus,
  Check,
  Bike,
  Wallet,
  Flame,
} from "lucide-react";

// ---- Premium serif font — sirf headings ke liye ----
const playfair = Playfair_Display({
  subsets: ["latin"],
  weight: ["700", "800", "900"],
  style: ["normal", "italic"],
});

// ---- Luxury serif — hero headline ke liye ----
const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["600", "700"],
  style: ["normal", "italic"],
});

// ---- Sample menu (baad me asli menu lagayenge) — photos ONLINE hain (temporary) ----
const MENU = [
  { id: 1, name: "Classic Cheeseburger", desc: "Beef patty, cheddar, lettuce, tomato", price: 12.99, category: "Burgers", level: "spice", img: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=800&q=80", tag: "Best Seller" },
  { id: 2, name: "BBQ Bacon Burger", desc: "Smoky BBQ sauce, crispy bacon, cheddar", price: 14.99, category: "Burgers", level: "spice", img: "https://images.unsplash.com/photo-1553979459-d2229ba7433b?auto=format&fit=crop&w=800&q=80", tag: "Popular" },
  { id: 3, name: "Mushroom Swiss Burger", desc: "Sauteed mushrooms, Swiss cheese", price: 13.99, category: "Burgers", level: "spice", img: "https://images.unsplash.com/photo-1551782450-a2132b4ba21d?auto=format&fit=crop&w=800&q=80", tag: "" },
  { id: 4, name: "Veggie Burger", desc: "Grilled veggie patty, avocado, greens", price: 11.99, category: "Burgers", level: "spice", img: "https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=800&q=80", tag: "" },
  { id: 5, name: "Margherita Pizza", desc: "Tomato sauce, mozzarella, fresh basil", price: 13.99, category: "Pizza", level: "spice", img: "https://images.unsplash.com/photo-1604382354936-07c5d9983bd3?auto=format&fit=crop&w=800&q=80", tag: "Popular" },
  { id: 6, name: "Pepperoni Pizza", desc: "Pepperoni, mozzarella, tomato sauce", price: 15.99, category: "Pizza", level: "spice", img: "https://images.unsplash.com/photo-1628840042765-356cda07504e?auto=format&fit=crop&w=800&q=80", tag: "Best Seller" },
  { id: 7, name: "BBQ Chicken Pizza", desc: "Grilled chicken, BBQ sauce, red onion", price: 16.99, category: "Pizza", level: "spice", img: "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=800&q=80", tag: "" },
  { id: 8, name: "Veggie Supreme Pizza", desc: "Peppers, mushrooms, onions, olives", price: 14.99, category: "Pizza", level: "spice", img: "https://images.unsplash.com/photo-1571407970349-bc81e7e96d47?auto=format&fit=crop&w=800&q=80", tag: "" },
  { id: 9, name: "Alfredo Pasta", desc: "Creamy alfredo sauce, parmesan", price: 14.49, category: "Pasta & Mains", level: "spice", img: "https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?auto=format&fit=crop&w=800&q=80", tag: "" },
  { id: 10, name: "Spaghetti Bolognese", desc: "Beef bolognese, parmesan", price: 15.49, category: "Pasta & Mains", level: "spice", img: "https://images.unsplash.com/photo-1551183053-bf91a1d81141?auto=format&fit=crop&w=800&q=80", tag: "" },
  { id: 11, name: "Grilled Chicken Plate", desc: "Grilled chicken, veggies, lemon butter", price: 16.99, category: "Pasta & Mains", level: "spice", img: "https://images.unsplash.com/photo-1532550907401-a500c9a57435?auto=format&fit=crop&w=800&q=80", tag: "Chef's Special" },
  { id: 12, name: "Fish and Chips", desc: "Crispy battered fish, fries, tartar sauce", price: 15.99, category: "Pasta & Mains", level: "spice", img: "https://images.unsplash.com/photo-1467003909585-2f8a72700288?auto=format&fit=crop&w=800&q=80", tag: "" },
  { id: 13, name: "Caesar Salad", desc: "Romaine, parmesan, croutons, caesar dressing", price: 9.99, category: "Salads & Sides", level: null, img: "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80", tag: "" },
  { id: 14, name: "Garden Salad", desc: "Fresh greens, tomato, cucumber, house dressing", price: 8.99, category: "Salads & Sides", level: null, img: "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=800&q=80", tag: "" },
  { id: 15, name: "French Fries", desc: "Golden fries, sea salt", price: 5.99, category: "Salads & Sides", level: "spice", img: "https://images.unsplash.com/photo-1573080496219-bb080dd4f877?auto=format&fit=crop&w=800&q=80", tag: "Popular" },
  { id: 16, name: "Garlic Bread", desc: "Toasted bread, garlic butter, herbs", price: 6.49, category: "Salads & Sides", level: null, img: "https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=800&q=80", tag: "" },
  { id: 17, name: "Fresh Lemonade", desc: "Fresh lemons, mint", price: 4.99, category: "Drinks", level: "sugar", img: "https://images.unsplash.com/photo-1621263764928-df1444c5e859?auto=format&fit=crop&w=800&q=80", tag: "" },
  { id: 18, name: "Iced Tea", desc: "Brewed tea, lemon, ice", price: 3.99, category: "Drinks", level: "sugar", img: "https://images.unsplash.com/photo-1556679343-c7306c1976bc?auto=format&fit=crop&w=800&q=80", tag: "" },
  { id: 19, name: "Cold Coffee", desc: "Chilled coffee, milk, ice", price: 5.49, category: "Drinks", level: "sugar", img: "https://images.unsplash.com/photo-1517701604599-bb29b565090c?auto=format&fit=crop&w=800&q=80", tag: "Popular" },
  { id: 20, name: "Soft Drink", desc: "Chilled soda, your choice", price: 2.99, category: "Drinks", level: null, img: "https://images.unsplash.com/photo-1554866585-cd94860890b7?auto=format&fit=crop&w=800&q=80", tag: "" },
  { id: 21, name: "Chocolate Cake", desc: "Rich chocolate layers, fudge frosting", price: 7.99, category: "Desserts", level: null, img: "https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=800&q=80", tag: "" },
  { id: 22, name: "Cheesecake", desc: "Baked cheesecake, berry topping", price: 8.49, category: "Desserts", level: null, img: "https://images.unsplash.com/photo-1524351199678-941a58a3df50?auto=format&fit=crop&w=800&q=80", tag: "" },
  { id: 23, name: "Ice Cream", desc: "Vanilla scoops, chocolate sauce", price: 6.99, category: "Desserts", level: null, img: "https://images.unsplash.com/photo-1563805042-7684c019e1cb?auto=format&fit=crop&w=800&q=80", tag: "" },
];

const CATEGORIES = ["All", "Burgers", "Pizza", "Pasta & Mains", "Salads & Sides", "Drinks", "Desserts"];

// ---- Spice (khane par) aur Sugar (drinks par) — menu page wale hi levels ----
const SPICE_LEVELS = ["Mild", "Medium", "Hot"];
const SUGAR_LEVELS = ["Less", "Normal", "Extra"];

// ---- Sample reviews — jab koi feedback nahi hai to ye dikhte hain ----
const SAMPLE_REVIEWS = [
  { name: "Sarah", stars: 5, comment: "The cheeseburger was amazing, and the order came fast", date: "Nov 2026" },
  { name: "Mike", stars: 5, comment: "Ordering by QR was so easy, service was fast", date: "Nov 2026" },
  { name: "Emma", stars: 4, comment: "Pizza was fresh, and the price is fair", date: "Nov 2026" },
];

export default function Home() {
  const [category, setCategory] = useState("All");
  const [cart, setCart] = useState<number[]>([]);

  // ---- Spice / Sugar pasand — menu page wali hi, bistro_levels me save ----
  const [levels, setLevels] = useState<Record<number, string>>({});
  const pickLevel = (id: number, level: string) => {
    setLevels((prev) => {
      const next = { ...prev, [id]: level };
      try {
        localStorage.setItem("bistro_levels", JSON.stringify(next));
      } catch {
        // localStorage na chale to bhi pasand screen par dikhegi
      }
      return next;
    });
  };
  useEffect(() => {
    try {
      const raw = localStorage.getItem("bistro_levels");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") setLevels(parsed);
      }
    } catch {
      // purani pasand na mile to default (Medium / Normal) chalega
    }
  }, []);

  // ---- Cart localStorage se parho — khaali ho to cart bhi khaali karo ----
  const restoreCartFromStorage = () => {
    try {
      const raw = localStorage.getItem("bistro_cart");
      if (!raw) {
        setCart([]);
        return;
      }
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed) || parsed.length === 0) {
        setCart([]);
        return;
      }
      const restored: number[] = [];
      parsed.forEach((s: any) => {
        const m = MENU.find((x) => x.name === s.name);
        if (m) {
          for (let i = 0; i < (Number(s.qty) || 1); i++) restored.push(m.id);
        }
      });
      setCart(restored);
    } catch {
      // kuch ghalat ho to cart khaali hi rehne do
      setCart([]);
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
      setCategory("All");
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

  // ---- Cart badle to localStorage "bistro_cart" me save karo — menu, cart aur payment page use karenge ----
  useEffect(() => {
    // Pehli dafa save mat karo — pehle load effect ko purana cart lane do
    if (firstSave.current) {
      firstSave.current = false;
      return;
    }
    try {
      const grouped: Record<number, number> = {};
      cart.forEach((id) => {
        grouped[id] = (grouped[id] || 0) + 1;
      });
      const saved = Object.entries(grouped).map(([id, qty]) => {
        const m = MENU.find((x) => x.id === Number(id))!;
        return { name: m.name, qty, price: m.price, img: m.img };
      });
      localStorage.setItem("bistro_cart", JSON.stringify(saved));
    } catch {
      // localStorage na chale to bhi homepage chalta rahe
    }
  }, [cart]);

  // ---- Customer reviews — payment page se aayi feedback yahan dikhti hai ----
  const [reviews, setReviews] = useState(SAMPLE_REVIEWS);
  useEffect(() => {
    try {
      const stored = localStorage.getItem("bistro_reviews");
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) setReviews(parsed);
      }
    } catch {
      // localStorage na chale to sample reviews hi dikhao
    }
  }, []);

  const filtered = category === "All" ? MENU : MENU.filter((m) => m.category === category);
  const total = cart.reduce((sum, id) => sum + (MENU.find((m) => m.id === id)?.price || 0), 0);

  return (
    <div className="min-h-screen bg-[#faf6ef] text-[#1a3a2a]">
      {/* ============ 1. NAVBAR ============ */}
      <header className="sticky top-0 z-50 border-b border-[#e3ddc8] bg-[#fffdf8]/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <a href="#" className="flex items-center gap-3">
            <img src="/bistro-logo.jpg" alt="Maple Street Bistro" className="h-11 w-11 rounded-full object-cover ring-2 ring-[#c9a227]/50" />
            <span className="leading-none">
              <span className={`${playfair.className} block text-2xl font-extrabold text-[#1a3a2a]`}>Maple Street Bistro</span>
              <span className="mt-1 block text-[10px] font-bold tracking-[0.25em] text-[#b98a2f]">BURGERS · PIZZA · MORE</span>
            </span>
          </a>
          <nav className="hidden gap-7 font-medium text-[#2e5240] md:flex">
            <a href="#" className="hover:text-[#b98a2f]">Home</a>
            <a href="#menu" className="hover:text-[#b98a2f]">Menu</a>
            <a href="#how" className="hover:text-[#b98a2f]">How it works</a>
            <a href="#contact" className="hover:text-[#b98a2f]">Contact</a>
          </nav>
        </div>
      </header>

      {/* ============ 2. HERO SECTION — deep green + gold ============ */}
      <section className="bg-[#12291e] bg-[radial-gradient(ellipse_at_top_right,rgba(201,162,39,0.22),transparent_55%)]">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 md:grid-cols-2">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-[#c9a227]/50 bg-white/5 px-4 py-1 text-sm font-semibold text-[#e3c878]">
              <UtensilsCrossed className="h-4 w-4" /> Freshly Grilled · Served Hot
            </span>
            <h1 className={`${cormorant.className} mt-5 text-5xl font-bold leading-[1.02] text-[#f5efe4] sm:text-6xl md:text-7xl`}>
              Burgers, pizza.<br />
              <span className="bg-gradient-to-r from-[#f0d47c] via-[#d4af37] to-[#b98a2f] bg-clip-text italic text-transparent">Made fresh daily.</span>
            </h1>
            <p className="mt-5 max-w-lg text-lg leading-relaxed text-[#d5d8c2]">
              From juicy burgers to wood-fired pizza — every plate is
              made fresh, full of flavour. Scan the QR on your table, or order
              from home. No app download, no waiting.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <a href="#menu" className="rounded-full bg-[#c9a227] px-7 py-3 font-bold text-[#12291e] hover:bg-[#d4af37]">
                See Menu
              </a>
              <a href="#how" className="rounded-full border-2 border-[#c9a227]/60 px-7 py-3 font-semibold text-[#f5efe4] hover:border-[#c9a227] hover:text-[#d4af37]">
                How to Order?
              </a>
            </div>
            <div className="mt-9 flex flex-wrap gap-x-6 gap-y-2 text-sm font-semibold text-[#d5d8c2]">
              <span className="flex items-center gap-2"><Check className="h-5 w-5 text-[#d4af37]" /> No app download</span>
              <span className="flex items-center gap-2"><Check className="h-5 w-5 text-[#d4af37]" /> Live order tracking</span>
              <span className="flex items-center gap-2"><Check className="h-5 w-5 text-[#d4af37]" /> Pay after enjoying</span>
            </div>
          </div>
          <div className="relative">
            <img
              src="https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=1200&q=80"
              alt="Dinner at Maple Street Bistro"
              className="h-[420px] w-full rounded-[2rem] object-cover object-center shadow-2xl ring-1 ring-[#c9a227]/40"
              onError={(e) => {
                // Photo na khule to dosri restaurant photo dikhao — khaali box kabhi nahi
                const t = e.currentTarget;
                if (!t.src.includes("1517248135467")) {
                  t.src =
                    "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1200&q=80";
                }
              }}
            />
            <div className="absolute -bottom-5 left-4 flex items-center gap-3 rounded-2xl bg-white px-4 py-3 shadow-xl">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#c9a227]/15"><ChefHat className="h-6 w-6 text-[#b98a2f]" /></span>
              <div><p className="text-sm font-bold text-[#1a3a2a]">Order #24 · Table 5</p><p className="text-xs font-semibold text-green-600">Preparing · 10 min left</p></div>
            </div>
          </div>
        </div>
      </section>

      {/* ============ 3. HOW IT WORKS ============ */}
      <section id="how" className="py-16">
        <div className="mx-auto max-w-6xl px-4">
          <h2 className={`${playfair.className} text-center text-4xl font-extrabold text-[#1a3a2a]`}>How it works</h2>
          <div className="mx-auto mt-4 h-1 w-14 rounded-full bg-[#c9a227]" />
          <p className="mt-3 text-center text-[#4a5d50]">Just 3 steps — and your food is at your table.</p>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            <div className="rounded-3xl bg-white p-7 text-center shadow-sm ring-1 ring-[#e3ddc8]">
              <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#c9a227]/15"><QrCode className="h-7 w-7 text-[#b98a2f]" /></span>
              <h3 className={`${playfair.className} mt-5 text-xl font-bold`}>1. Scan the QR</h3>
              <p className="mt-2 text-[#4a5d50]">Scan the QR code on your table with your phone — no app needed.</p>
            </div>
            <div className="rounded-3xl bg-white p-7 text-center shadow-sm ring-1 ring-[#e3ddc8]">
              <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#c9a227]/15"><UtensilsCrossed className="h-7 w-7 text-[#b98a2f]" /></span>
              <h3 className={`${playfair.className} mt-5 text-xl font-bold`}>2. Choose your favourites</h3>
              <p className="mt-2 text-[#4a5d50]">Pick your favourites from the menu — mild or hot, just how you like it.</p>
            </div>
            <div className="rounded-3xl bg-white p-7 text-center shadow-sm ring-1 ring-[#e3ddc8]">
              <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#c9a227]/15"><ChefHat className="h-7 w-7 text-[#b98a2f]" /></span>
              <h3 className={`${playfair.className} mt-5 text-xl font-bold`}>3. Served hot</h3>
              <p className="mt-2 text-[#4a5d50]">Your order goes straight to the kitchen — made fresh, served hot. Track it live too.</p>
            </div>
          </div>
        </div>
      </section>

      {/* ============ TAKEAWAY / DELIVERY — ghar se order karo ============ */}
      {/* Table par baitha customer ye nahi dekhta — ye sirf ghar se aane walon ke liye hai */}
      <section className="mx-auto max-w-6xl px-4 pb-2">
        <div className="rounded-[2rem] bg-[#1a3a2a] px-6 py-12 text-center shadow-xl ring-1 ring-[#c9a227]/30">
          <h2 className={`${playfair.className} text-4xl font-extrabold text-[#f5efe4]`}>Hungry at home?</h2>
          <p className="mx-auto mt-3 max-w-xl text-[#d5d8c2]">
            No need to visit the restaurant — pick up from the counter or order at home.
            Burgers hot, pizza fresh, desserts sweet.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <a
              href="/menu?mode=takeaway"
              className="flex items-center gap-2 rounded-full bg-[#c9a227] px-6 py-3 font-bold text-[#12291e] hover:bg-[#d4af37]"
            >
              <ShoppingBag className="h-5 w-5" /> Order Takeaway
            </a>
            <a
              href="/menu?mode=delivery"
              className="flex items-center gap-2 rounded-full border-2 border-[#c9a227]/60 px-6 py-3 font-bold text-[#f5efe4] hover:border-[#c9a227] hover:text-[#d4af37]"
            >
              <Bike className="h-5 w-5" /> Order Delivery
            </a>
          </div>
          <p className="mt-4 text-sm text-[#a8b8ab]">
            Takeaway: pick up from the counter yourself · Delivery: arrives at your home
          </p>
        </div>
      </section>

      {/* ============ 4. MENU SECTION ============ */}
      <section id="menu" className="mx-auto max-w-6xl px-4 py-16">
        <h2 className={`${playfair.className} text-center text-4xl font-extrabold text-[#1a3a2a]`}>Our Menu</h2>
        <div className="mx-auto mt-4 h-1 w-14 rounded-full bg-[#c9a227]" />
        <p className="mt-3 text-center text-[#4a5d50]">Every plate is made fresh — pick your favourite.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-2">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              onClick={() => setCategory(c)}
              className={`flex min-h-[44px] items-center rounded-full px-5 py-2 font-semibold ${category === c ? "bg-[#1a3a2a] text-white" : "bg-white text-[#2e5240] ring-1 ring-[#e3ddc8] hover:bg-[#c9a227]/10"}`}
            >
              {c}
            </button>
          ))}
        </div>
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {filtered.map((item) => (
            <div key={item.id} className="overflow-hidden rounded-3xl bg-white shadow-md ring-1 ring-[#e3ddc8]">
              <div className="relative">
                <img src={item.img} alt={item.name} className="h-48 w-full object-cover" />
                {item.tag && <span className="absolute left-3 top-3 rounded-full bg-[#c9a227] px-3 py-1 text-xs font-bold text-[#12291e]">{item.tag}</span>}
              </div>
              <div className="p-4">
                <h3 className="text-lg font-bold text-[#1a3a2a]">{item.name}</h3>
                <p className="mt-1 text-sm text-[#4a5d50]">{item.desc}</p>
                {item.level && (
                  <div className="mt-3">
                    <p className="flex items-center gap-1 text-xs font-bold text-[#2e5240]">
                      <Flame className="h-3.5 w-3.5 text-[#b98a2f]" /> {item.level === "spice" ? "Spice:" : "Sugar:"}
                    </p>
                    <div className="mt-1.5 flex gap-1.5">
                      {(item.level === "spice" ? SPICE_LEVELS : SUGAR_LEVELS).map((level) => {
                        const chosen = levels[item.id] || (item.level === "spice" ? "Medium" : "Normal");
                        return (
                          <button
                            key={level}
                            onClick={() => pickLevel(item.id, level)}
                            className={`min-h-[40px] flex-1 rounded-full px-2 py-2 text-xs font-bold ${chosen === level ? "bg-[#1a3a2a] text-white" : "bg-[#faf6ef] text-[#2e5240] ring-1 ring-[#e3ddc8] hover:bg-[#c9a227]/10"}`}
                          >
                            {level}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
                <div className="mt-4 flex items-center justify-between">
                  <span className="text-lg font-extrabold text-[#1a3a2a]">${(item.price).toFixed(2)}</span>
                  <button
                    onClick={() => setCart([...cart, item.id])}
                    className={`flex min-h-[44px] items-center gap-1 rounded-full px-4 py-2 text-sm font-semibold ${cart.includes(item.id) ? "bg-[#c9a227] text-[#12291e]" : "bg-[#1a3a2a] text-white hover:bg-[#24503a]"}`}
                  >
                    {cart.includes(item.id) ? <><Check className="h-4 w-4" /> Added</> : <><Plus className="h-4 w-4" /> Add</>}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ============ 5. FEATURES ============ */}
      <section className="bg-[#12291e] py-16 text-[#f5efe4]">
        <div className="mx-auto max-w-6xl px-4">
          <h2 className={`${playfair.className} text-center text-4xl font-extrabold`}>Why Maple Street Bistro?</h2>
          <div className="mx-auto mt-4 h-1 w-14 rounded-full bg-[#c9a227]" />
          <div className="mt-10 grid gap-6 md:grid-cols-4">
            <div className="text-center"><UtensilsCrossed className="mx-auto h-10 w-10 text-[#d4af37]" /><h3 className="mt-3 font-bold">Fresh, every time</h3><p className="mt-1 text-sm text-[#a8b8ab]">Every plate is made to order — nothing pre-made.</p></div>
            <div className="text-center"><Clock className="mx-auto h-10 w-10 text-[#d4af37]" /><h3 className="mt-3 font-bold">Fast Service</h3><p className="mt-1 text-sm text-[#a8b8ab]">Order goes straight to the kitchen — no long wait.</p></div>
            <div className="text-center"><Bike className="mx-auto h-10 w-10 text-[#d4af37]" /><h3 className="mt-3 font-bold">Takeaway &amp; Delivery</h3><p className="mt-1 text-sm text-[#a8b8ab]">At home or at the office — arrives hot.</p></div>
            <div className="text-center"><Wallet className="mx-auto h-10 w-10 text-[#d4af37]" /><h3 className="mt-3 font-bold">Easy Payment</h3><p className="mt-1 text-sm text-[#a8b8ab]">Cash or Card — whichever is easiest.</p></div>
          </div>
        </div>
      </section>

      {/* ============ 6. CUSTOMER REVIEWS ============ */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <h2 className={`${playfair.className} text-center text-4xl font-extrabold text-[#1a3a2a]`}>What Our Customers Say</h2>
        <div className="mx-auto mt-4 h-1 w-14 rounded-full bg-[#c9a227]" />
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {reviews.map((r, i) => (
            <div key={i} className="rounded-3xl bg-white p-6 shadow-md ring-1 ring-[#e3ddc8]">
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map((n) => (
                  <Star
                    key={n}
                    className={`h-5 w-5 ${n <= r.stars ? "fill-[#d4af37] text-[#d4af37]" : "fill-gray-200 text-gray-300"}`}
                  />
                ))}
              </div>
              <p className="mt-3 text-[#33523f]">&ldquo;{r.comment}&rdquo;</p>
              <p className="mt-4 font-bold text-[#1a3a2a]">{r.name}</p>
              <p className="text-sm text-[#8a9a8d]">{r.date}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ============ 7. FOOTER ============ */}
      <footer id="contact" className="bg-[#0d1f16] py-12 text-[#a8b8ab]">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 md:grid-cols-4">
          <div>
            <p className="flex items-center gap-2 text-2xl font-bold text-white"><UtensilsCrossed className="h-6 w-6 text-[#d4af37]" /> <span className={playfair.className}>Maple Street Bistro</span></p>
            <p className="mt-3 text-sm">Burgers, pizza and more — fresh, hot, fast. Scan, order, enjoy.</p>
          </div>
          <div>
            <h4 className="font-bold text-white">Quick Links</h4>
            <ul className="mt-3 space-y-2 text-sm"><li><a href="#" className="hover:text-[#d4af37]">Home</a></li><li><a href="#menu" className="hover:text-[#d4af37]">Menu</a></li><li><a href="#how" className="hover:text-[#d4af37]">How it works</a></li></ul>
          </div>
          <div>
            <h4 className="font-bold text-white">Contact</h4>
            <ul className="mt-3 space-y-2 text-sm">
              <li className="flex items-center gap-2"><Phone className="h-4 w-4" /> +1 (555) 010-2030</li>
              <li className="flex items-center gap-2"><MapPin className="h-4 w-4" /> 123 Maple Street</li>
              <li className="flex items-center gap-2"><Clock className="h-4 w-4" /> 11 AM – 10 PM, daily</li>
            </ul>
          </div>
          <div>
            <h4 className="font-bold text-white">Opening Hours</h4>
            <p className="mt-3 text-sm">Mon – Sun: 11 AM – 10 PM</p>
          </div>
        </div>
        <p className="mt-10 text-center text-sm text-[#6b7d70]">© 2026 Maple Street Bistro — All rights reserved.</p>
      </footer>

      {/* ============ FLOATING VIEW ORDER BUTTON — neeche right corner ============ */}
      {cart.length > 0 && (
        <Link
          href="/cart"
          className="fixed bottom-5 right-5 z-50 flex flex-col items-center rounded-full bg-emerald-900 px-6 py-3 text-white shadow-xl hover:bg-emerald-950"
        >
          <span className="flex items-center gap-2 font-bold">
            <ShoppingCart className="h-5 w-5" /> View Order
          </span>
          <span className="text-xs text-emerald-200">
            {cart.length} item{cart.length > 1 ? "s" : ""} · ${(total).toFixed(2)}
          </span>
        </Link>
      )}
    </div>
  );
}
