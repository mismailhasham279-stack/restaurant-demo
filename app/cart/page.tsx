"use client";
import { Suspense, useEffect, useRef, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { clearStoredOrderId, createOrder, storeOrderId } from "../../lib/supabase-orders";
import {
  ShoppingCart,
  Plus,
  Minus,
  Trash2,
  Check,
  MapPin,
  ArrowLeft,
  MessageSquareText,
  Navigation,
  X,
  Clock,
  Bike,
  ShoppingBag,
  Phone,
  User,
  Home,
} from "lucide-react";

// ---- Location check ON/OFF — testing ke liye OFF hai ----
// Testing ke liye location check OFF hai — testing ke baad true kar dena, location wapas lag jayegi.
const LOCATION_CHECK_ENABLED = false;

// ---- Restaurant ki location — REAL restaurant ke coordinates yahan daalo ----
// Google Maps par restaurant kholo → right-click karo → coordinates copy karo
// (jaise 40.7128, -74.0060 — New York SAMPLE) → neeche daal do.
// SAMPLE hai (New York) — asli restaurant ke coordinates se badlo!
const RESTAURANT_LAT = 40.7128;
const RESTAURANT_LNG = -74.006;
// Dine-in order sirf itne meter ke andar se hoga (restaurant + paas ka area)
// GPS ki accuracy ~10-50 meter hoti hai, is liye 200 meter safe hai.
const ALLOWED_RADIUS_METERS = 200;

// ---- Delivery fee — SAMPLE — asli rate confirm karke badlo ----
// $35 ya zyada ka order ho to delivery FREE, warna $3.99 fee.
const DELIVERY_FEE = 3.99;
const FREE_DELIVERY_ABOVE = 35;

// ---- Order mode: Dine-in (table) / Takeaway / Delivery (ghar se) ----
type OrderMode = "dine-in" | "takeaway" | "delivery";

// ---- Customer details — Takeaway / Delivery ke liye (localStorage "bistro_customer") ----
type Customer = {
  name: string;
  phone: string;
  address: string;
  area: string;
  pickupTime: string; // Takeaway: "15" | "20" | "30" (minute)
};

const EMPTY_CUSTOMER: Customer = { name: "", phone: "", address: "", area: "", pickupTime: "20" };
const PICKUP_TIMES = ["15", "20", "30"];

// ---- Do locations ke beech ki doori (meter me) — Haversine formula ----
function distanceInMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371000; // Earth ka radius (meter me)
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  return 2 * R * Math.asin(Math.sqrt(a));
}

// ---- Wahi 8 menu items jo menu page par hain — WAHI local photos ----
// Har item ki aik hi photo har page par — menu, cart, payment, track, kitchen.
const MENU = [
  { id: 1, name: "Classic Cheeseburger", desc: "Beef patty, cheddar, lettuce, tomato", price: 12.99, img: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=800&q=80" },
  { id: 2, name: "BBQ Bacon Burger", desc: "Smoky BBQ sauce, crispy bacon, cheddar", price: 14.99, img: "https://images.unsplash.com/photo-1553979459-d2229ba7433b?auto=format&fit=crop&w=800&q=80" },
  { id: 3, name: "Mushroom Swiss Burger", desc: "Sauteed mushrooms, Swiss cheese", price: 13.99, img: "https://images.unsplash.com/photo-1551782450-a2132b4ba21d?auto=format&fit=crop&w=800&q=80" },
  { id: 4, name: "Veggie Burger", desc: "Grilled veggie patty, avocado, greens", price: 11.99, img: "https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=800&q=80" },
  { id: 5, name: "Margherita Pizza", desc: "Tomato sauce, mozzarella, fresh basil", price: 13.99, img: "https://images.unsplash.com/photo-1604382354936-07c5d9983bd3?auto=format&fit=crop&w=800&q=80" },
  { id: 6, name: "Pepperoni Pizza", desc: "Pepperoni, mozzarella, tomato sauce", price: 15.99, img: "https://images.unsplash.com/photo-1628840042765-356cda07504e?auto=format&fit=crop&w=800&q=80" },
  { id: 7, name: "BBQ Chicken Pizza", desc: "Grilled chicken, BBQ sauce, red onion", price: 16.99, img: "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=800&q=80" },
  { id: 8, name: "Veggie Supreme Pizza", desc: "Peppers, mushrooms, onions, olives", price: 14.99, img: "https://images.unsplash.com/photo-1571407970349-bc81e7e96d47?auto=format&fit=crop&w=800&q=80" },
  { id: 9, name: "Alfredo Pasta", desc: "Creamy alfredo sauce, parmesan", price: 14.49, img: "https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?auto=format&fit=crop&w=800&q=80" },
  { id: 10, name: "Spaghetti Bolognese", desc: "Beef bolognese, parmesan", price: 15.49, img: "https://images.unsplash.com/photo-1551183053-bf91a1d81141?auto=format&fit=crop&w=800&q=80" },
  { id: 11, name: "Grilled Chicken Plate", desc: "Grilled chicken, veggies, lemon butter", price: 16.99, img: "https://images.unsplash.com/photo-1532550907401-a500c9a57435?auto=format&fit=crop&w=800&q=80" },
  { id: 12, name: "Fish and Chips", desc: "Crispy battered fish, fries, tartar sauce", price: 15.99, img: "https://images.unsplash.com/photo-1467003909585-2f8a72700288?auto=format&fit=crop&w=800&q=80" },
  { id: 13, name: "Caesar Salad", desc: "Romaine, parmesan, croutons, caesar dressing", price: 9.99, img: "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80" },
  { id: 14, name: "Garden Salad", desc: "Fresh greens, tomato, cucumber, house dressing", price: 8.99, img: "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=800&q=80" },
  { id: 15, name: "French Fries", desc: "Golden fries, sea salt", price: 5.99, img: "https://images.unsplash.com/photo-1573080496219-bb080dd4f877?auto=format&fit=crop&w=800&q=80" },
  { id: 16, name: "Garlic Bread", desc: "Toasted bread, garlic butter, herbs", price: 6.49, img: "https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=800&q=80" },
  { id: 17, name: "Fresh Lemonade", desc: "Fresh lemons, mint", price: 4.99, img: "https://images.unsplash.com/photo-1621263764928-df1444c5e859?auto=format&fit=crop&w=800&q=80" },
  { id: 18, name: "Iced Tea", desc: "Brewed tea, lemon, ice", price: 3.99, img: "https://images.unsplash.com/photo-1556679343-c7306c1976bc?auto=format&fit=crop&w=800&q=80" },
  { id: 19, name: "Cold Coffee", desc: "Chilled coffee, milk, ice", price: 5.49, img: "https://images.unsplash.com/photo-1517701604599-bb29b565090c?auto=format&fit=crop&w=800&q=80" },
  { id: 20, name: "Soft Drink", desc: "Chilled soda, your choice", price: 2.99, img: "https://images.unsplash.com/photo-1554866585-cd94860890b7?auto=format&fit=crop&w=800&q=80" },
  { id: 21, name: "Chocolate Cake", desc: "Rich chocolate layers, fudge frosting", price: 7.99, img: "https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=800&q=80" },
  { id: 22, name: "Cheesecake", desc: "Baked cheesecake, berry topping", price: 8.49, img: "https://images.unsplash.com/photo-1524351199678-941a58a3df50?auto=format&fit=crop&w=800&q=80" },
  { id: 23, name: "Ice Cream", desc: "Vanilla scoops, chocolate sauce", price: 6.99, img: "https://images.unsplash.com/photo-1563805042-7684c019e1cb?auto=format&fit=crop&w=800&q=80" },
];

const TABLES = [1, 2, 3, 4, 5, 6, 7, 8];

// Sample cart — homepage se Add karne par yahi items aayenge
const INITIAL_CART: { id: number; qty: number; img?: string }[] = [
  { id: 1, qty: 2 },
  { id: 19, qty: 1 },
];

// ---- Naya order shuru — purana status, times aur payment reset karo ----
// Taake tracking page hamesha Step 1 se shuru ho — purana "served" ya
// purani payment kabhi naye order par nahi dikhegi.
function orderNowTime(): string {
  return new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
}

// Menu se chuni hui pasand — { menuId: level } (Spice Mild/Hot, Sugar Less/Extra kitchen ko dikhegi)
function readLevelMap(): Record<string, string> {
  try {
    const raw = localStorage.getItem("bistro_levels");
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return {};
    const out: Record<string, string> = {};
    for (const [key, val] of Object.entries(parsed)) {
      const m = MENU.find((x) => x.id === Number(key));
      if (m && (val === "Less" || val === "Extra" || val === "Mild" || val === "Hot")) out[m.name] = val as string;
    }
    return out;
  } catch {
    return {};
  }
}

function resetOrderState() {
  try {
    // Order place ho gaya — cart ka snapshot "placed order" me save karo, phir cart khaali karo
    // (Kitchen / Track / Payment / Counter ab placed order parhte hain — menu/cart phir se khaali dikhenge)
    clearStoredOrderId(); // Naya order — purani Supabase order id hatao
    const rawCart = localStorage.getItem("bistro_cart");
    if (rawCart) {
      // Pasand bhi snapshot me daalo — kitchen ko pata chale kis item me Spice/Sugar kaisa hai
      try {
        const arr = JSON.parse(rawCart);
        if (Array.isArray(arr)) {
          const levelMap = readLevelMap();
          const enriched = arr.map((s: any) => {
            const level = typeof s?.name === "string" ? levelMap[s.name] : undefined;
            return level ? { ...s, level } : s;
          });
          localStorage.setItem("bistro_placed_order", JSON.stringify(enriched));
        } else {
          localStorage.setItem("bistro_placed_order", rawCart);
        }
      } catch {
        localStorage.setItem("bistro_placed_order", rawCart);
      }
    }
    // Special instructions — placed order ke liye save karo, draft saaf karo
    try {
      const note = localStorage.getItem("bistro_instructions") || "";
      if (note.trim()) localStorage.setItem("bistro_order_instructions", note);
      else localStorage.removeItem("bistro_order_instructions");
      localStorage.removeItem("bistro_instructions");
    } catch {
      // ignore
    }
    // Cheeni ki pasand agle order ke liye saaf karo (placed order me ja chuki hai)
    try {
      localStorage.removeItem("bistro_levels");
    } catch {
      // ignore
    }
    localStorage.removeItem("bistro_cart");
    // Place Order ki nayi nishani — kitchen isi se pehchanta hai ke naya order aaya (har dafa naya waqt)
    localStorage.setItem("bistro_order_placed_at", String(Date.now()));
    localStorage.setItem("bistro_order_status", "received");
    localStorage.removeItem("bistro_paid");
    localStorage.removeItem("bistro_order_cancelled");
    localStorage.setItem("bistro_order_times", JSON.stringify({ received: orderNowTime() }));
  } catch {
    // localStorage na chale to bhi order chalta rahe
  }
}

// ---- Mode + customer details save karo — track, payment, kitchen, counter parhenge ----
function saveOrderMeta(mode: OrderMode, customer: Customer) {
  try {
    localStorage.setItem("bistro_order_mode", mode);
    localStorage.setItem("bistro_customer", JSON.stringify(customer));
  } catch {
    // localStorage na chale to bhi order chalta rahe
  }
}

// ---- Order Supabase me bhi bhejo — doosre device ki kitchen me bhi aaye ----
// localStorage likhne ke BAAD call karo (resetOrderState ke baad) — placed order
// wahan se parha jata hai. Fire-and-forget: Supabase na ho ya fail ho to
// localStorage order hi kaafi hai, customer ko kuch nahi rukta.
async function pushOrderToSupabase(mode: OrderMode, customer: Customer, table: number): Promise<void> {
  try {
    const raw = localStorage.getItem("bistro_placed_order");
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return;
    const items = parsed
      .map((s: any) => ({
        name: String(s.name || ""),
        qty: Number(s.qty) || 1,
        price: Number(s.price) || 0,
        img: typeof s.img === "string" ? s.img : undefined,
        level: typeof s.level === "string" ? s.level : undefined,
      }))
      .filter((it: { name: string }) => it.name);
    if (items.length === 0) return;
    const total = items.reduce((sum, it) => sum + it.price * it.qty, 0);
    let instructions: string | null = null;
    try {
      instructions = localStorage.getItem("bistro_order_instructions") || null;
    } catch {
      // ignore
    }
    const row = await createOrder({
      tableNumber: mode === "dine-in" ? table : null,
      mode,
      customerName: customer.name || null,
      customerPhone: customer.phone || null,
      deliveryAddress:
        mode === "delivery"
          ? [customer.address, customer.area].filter(Boolean).join(", ") || null
          : null,
      items,
      total,
      instructions,
      pickupTime: mode === "takeaway" ? customer.pickupTime || null : null,
      orderCode: "M" + String(Date.now()).slice(-4),
    });
    if (row) storeOrderId(row.id);
  } catch {
    // Supabase na chale to localStorage order hi kaafi hai
  }
}

function readCustomer(): Customer {
  try {
    const raw = localStorage.getItem("bistro_customer");
    if (!raw) return EMPTY_CUSTOMER;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return EMPTY_CUSTOMER;
    return {
      name: typeof parsed.name === "string" ? parsed.name : "",
      phone: typeof parsed.phone === "string" ? parsed.phone : "",
      address: typeof parsed.address === "string" ? parsed.address : "",
      area: typeof parsed.area === "string" ? parsed.area : "",
      pickupTime: typeof parsed.pickupTime === "string" ? parsed.pickupTime : "20",
    };
  } catch {
    return EMPTY_CUSTOMER;
  }
}

// Dine-in confirm modal ke steps — confirm, phir location, phir denied / far
// denied = location nahi di · far = location di lekin restaurant se bahir hai
type ModalStep = "confirm" | "location" | "denied" | "far";

function CartContent() {
  // Menu page se aaya table number — jaise /cart?table=5 (default 5)
  const searchParams = useSearchParams();
  const router = useRouter();
  const tableFromUrl = Number(searchParams.get("table")) || 5;
  // Menu page se aaya mode — dine-in / takeaway / delivery (default dine-in)
  const modeParam = searchParams.get("mode");
  const mode: OrderMode =
    modeParam === "takeaway" || modeParam === "delivery" ? modeParam : "dine-in";
  const isDineIn = mode === "dine-in";

  const [cart, setCart] = useState(INITIAL_CART);
  const [table, setTable] = useState(tableFromUrl);
  const [instructions, setInstructions] = useState("");
  // Note wapas aao to pehle likhi hui note wapas dikhao (menu par ja kar wapas aane par bhi)
  useEffect(() => {
    try {
      const saved = localStorage.getItem("bistro_instructions");
      if (saved) setInstructions(saved);
    } catch {
      // ignore
    }
  }, []);

  // ---- Customer details — Takeaway / Delivery ke liye ----
  const [customer, setCustomer] = useState<Customer>(EMPTY_CUSTOMER);
  const [formError, setFormError] = useState("");

  // ---- Dine-in confirm + location modal ----
  const [showModal, setShowModal] = useState(false);
  const [modalStep, setModalStep] = useState<ModalStep>("confirm");
  const [locLoading, setLocLoading] = useState(false);

  // ---- Pehle se save hua customer wapas lao (naam/phone dobara na likhna pare) ----
  useEffect(() => {
    setCustomer(readCustomer());
  }, []);

  // ---- Table number save karo — SIRF dine-in ke liye ----
  // Takeaway / Delivery me table hota hi nahi — wahan fake table save nahi karna.
  useEffect(() => {
    if (!isDineIn) return;
    try {
      localStorage.setItem("bistro_table", String(table));
    } catch {}
  }, [table, isDineIn]);

  // ---- Menu se aaya asli cart load karo — na mile to sample items rehne do ----
  // Photo hamesha menu wali local png (m.img) — purani Unsplash photo nahi.
  const firstSave = useRef(true);
  useEffect(() => {
    try {
      const raw = localStorage.getItem("bistro_cart");
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed) || parsed.length === 0) return;
      const mapped = parsed
        .map((s: any) => {
          const m = MENU.find((x) => x.name === s.name);
          return m ? { id: m.id, qty: Number(s.qty) || 1, img: m.img } : null;
        })
        .filter(Boolean) as { id: number; qty: number; img?: string }[];
      if (mapped.length > 0) setCart(mapped);
    } catch {
      // kuch ghalat ho to sample items hi rehne do
    }
  }, []);

  // ---- Cart badle (qty +/-, remove) to localStorage bhi update karo — payment page sahi order dikhaye ----
  useEffect(() => {
    // Pehli dafa save mat karo — pehle load effect ko menu wala cart lane do
    if (firstSave.current) {
      firstSave.current = false;
      return;
    }
    try {
      const saved = cart.map((c) => {
        const m = MENU.find((x) => x.id === c.id)!;
        return { name: m.name, qty: c.qty, price: m.price, img: m.img };
      });
      localStorage.setItem("bistro_cart", JSON.stringify(saved));
    } catch {
      // localStorage na chale to bhi cart chalta rahe
    }
  }, [cart]);

  const changeQty = (id: number, delta: number) =>
    setCart((prev) =>
      prev
        .map((c) => (c.id === id ? { ...c, qty: c.qty + delta } : c))
        .filter((c) => c.qty > 0)
    );

  const removeItem = (id: number) => setCart((prev) => prev.filter((c) => c.id !== id));

  // Menu wali photo — har page par wahi aik photo
  const items = cart.map((c) => {
    const m = MENU.find((x) => x.id === c.id)!;
    return { ...m, qty: c.qty, img: m.img };
  });

  const total = items.reduce((sum, it) => sum + it.price * it.qty, 0);
  // Delivery fee — SAMPLE: $35+ par FREE, warna $3.99
  const deliveryFee = mode === "delivery" ? (total >= FREE_DELIVERY_ABOVE ? 0 : DELIVERY_FEE) : 0;

  // ---- Dine-in order confirm hone ke baad — naya order reset karo, phir tracking par jao ----
  const proceedToTrack = () => {
    saveOrderMeta("dine-in", EMPTY_CUSTOMER);
    resetOrderState();
    void pushOrderToSupabase("dine-in", EMPTY_CUSTOMER, table);
    router.push(`/track?table=${table}&mode=dine-in`);
  };

  // ---- Location check — doori naapi jayegi, sirf permission nahi ----
  // Testing me flag OFF hai to location mange baghair seedha tracking par jao
  const requestLocation = () => {
    if (!LOCATION_CHECK_ENABLED) {
      proceedToTrack();
      return;
    }
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setModalStep("denied");
      return;
    }
    setLocLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocLoading(false);
        // Customer restaurant se kitni door hai? (meter me)
        const d = distanceInMeters(
          pos.coords.latitude,
          pos.coords.longitude,
          RESTAURANT_LAT,
          RESTAURANT_LNG
        );
        if (d <= ALLOWED_RADIUS_METERS) {
          // Restaurant ke andar hai — order jayega
          proceedToTrack();
        } else {
          // Bahir se order — dine-in nahi hoga
          setModalStep("far");
        }
      },
      () => {
        setLocLoading(false);
        setModalStep("denied");
      },
      { timeout: 10000 }
    );
  };

  const closeModal = () => {
    setShowModal(false);
    setModalStep("confirm");
    setLocLoading(false);
  };

  // ---- Takeaway / Delivery — mode + customer save karo, phir payment par jao ----
  const goToPayment = () => {
    saveOrderMeta(mode, customer);
    resetOrderState();
    void pushOrderToSupabase(mode, customer, table);
    router.push(`/payment?mode=${mode}`);
  };

  const handleOrder = () => {
    if (isDineIn) {
      // Dine-in: pehle confirm modal — phir location check, phir tracking
      setModalStep("confirm");
      setShowModal(true);
      return;
    }
    // Takeaway: naam + phone lazmi (pickup par pehchan ke liye)
    if (mode === "takeaway") {
      if (!customer.name.trim() || !customer.phone.trim()) {
        setFormError("Enter your name and phone number — needed to identify you at pickup.");
        return;
      }
    }
    // Delivery: naam + phone + address lazmi (rider ko pata chahiye)
    if (mode === "delivery") {
      if (!customer.name.trim() || !customer.phone.trim() || !customer.address.trim()) {
        setFormError("Enter your name, phone and home address — the rider needs it.");
        return;
      }
    }
    setFormError("");
    goToPayment();
  };

  return (
    <div className="min-h-screen bg-white text-gray-900">
      {/* ============ NAVBAR ============ */}
      <header className="sticky top-0 z-50 bg-white shadow-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <Link href="/" className="flex items-center gap-2 text-2xl font-bold text-emerald-900">
            <img src="/bistro-logo.jpg" alt="Maple Street Bistro" className="h-10 w-10 rounded-full object-cover" /> Maple Street Bistro
          </Link>
          <Link href="/" className="flex items-center gap-1 font-semibold hover:text-emerald-900">
            <ArrowLeft className="h-5 w-5" /> Back to Menu
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-4 py-8">
        <h1 className="flex items-center gap-2 text-3xl font-bold">
          <ShoppingCart className="h-8 w-8 text-emerald-900" /> Your Order
        </h1>
        {/* Mode line — customer ko pata chale kis tareeqe se order ho raha hai */}
        <p className="mt-1 text-gray-600">
          {isDineIn
            ? `Dine-in · Table ${table} — enjoy first, pay after`
            : mode === "takeaway"
              ? "Takeaway — pay first, then pick up from the counter"
              : "Delivery — pay first, your order comes home"}
        </p>

        {cart.length === 0 ? (
          <div className="mt-10 rounded-3xl bg-[#faf6ef] p-10 text-center">
            <p className="text-xl font-bold">No items in your order yet</p>
            <p className="mt-2 text-gray-600">Choose something from the menu, then come back here.</p>
            <Link href="/" className="mt-6 inline-block rounded-full bg-emerald-900 px-6 py-3 font-semibold text-white hover:bg-emerald-950">
              Go to Menu
            </Link>
          </div>
        ) : (
          <>
            {/* ============ CART ITEMS ============ */}
            <div className="mt-8 space-y-4">
              {items.map((it) => (
                <div key={it.id} className="flex gap-4 rounded-2xl bg-white p-4 shadow-md">
                  <img src={it.img} alt={it.name} className="h-20 w-20 shrink-0 rounded-xl object-cover sm:h-24 sm:w-24" />
                  <div className="flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-lg font-bold">{it.name}</h3>
                        <p className="text-sm text-gray-500">{it.desc}</p>
                        <p className="mt-1 text-sm font-semibold text-gray-600">${(it.price).toFixed(2)}</p>
                      </div>
                      <button onClick={() => removeItem(it.id)} aria-label="Remove item" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-50 text-red-600 hover:bg-red-100">
                        <Trash2 className="h-5 w-5" />
                      </button>
                    </div>
                    <div className="mt-3 flex items-center justify-between">
                      <div className="flex items-center gap-3 rounded-full bg-gray-100 px-2 py-1">
                        <button onClick={() => changeQty(it.id, -1)} aria-label="Decrease quantity" className="flex h-10 w-10 items-center justify-center rounded-full bg-white font-bold shadow-sm hover:bg-[#f5efe4]">
                          <Minus className="h-4 w-4" />
                        </button>
                        <span className="w-6 text-center font-bold">{it.qty}</span>
                        <button onClick={() => changeQty(it.id, 1)} aria-label="Increase quantity" className="flex h-10 w-10 items-center justify-center rounded-full bg-white font-bold shadow-sm hover:bg-[#f5efe4]">
                          <Plus className="h-4 w-4" />
                        </button>
                      </div>
                      <p className="font-bold">${(it.price * it.qty).toFixed(2)}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* ============ SPECIAL INSTRUCTIONS ============ */}
            <div className="mt-6 rounded-2xl bg-white p-6 shadow-md">
              <h2 className="flex items-center gap-2 text-xl font-bold">
                <MessageSquareText className="h-6 w-6 text-emerald-900" /> Special Instructions
              </h2>
              <textarea
                value={instructions}
                onChange={(e) => {
                  setInstructions(e.target.value);
                  try {
                    localStorage.setItem("bistro_instructions", e.target.value);
                  } catch {
                    // ignore
                  }
                }}
                placeholder="e.g. no onions, extra cheese, sauce on the side..."
                rows={3}
                className="mt-4 w-full rounded-2xl border-2 border-gray-200 p-3 outline-none focus:border-emerald-900"
              />
              <p className="mt-2 text-sm text-gray-500">This note goes to the kitchen.</p>
            </div>

            {/* ============ TABLE SELECTOR — SIRF DINE-IN ============ */}
            {isDineIn && (
              <div className="mt-6 rounded-2xl bg-white p-6 shadow-md">
                <p className="flex items-center gap-2 text-xl font-bold">
                  <MapPin className="h-6 w-6 text-emerald-900" /> Your Table
                </p>
                <div className="mt-3 grid grid-cols-4 gap-2">
                  {TABLES.map((n) => (
                    <button
                      key={n}
                      onClick={() => setTable(n)}
                      className={`rounded-xl py-3 font-bold ${table === n ? "bg-emerald-900 text-white" : "bg-gray-100 hover:bg-[#f5efe4]"}`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* ============ TAKEAWAY DETAILS — pickup time + naam + phone ============ */}
            {mode === "takeaway" && (
              <div className="mt-6 rounded-2xl bg-white p-6 shadow-md">
                <h2 className="flex items-center gap-2 text-xl font-bold">
                  <ShoppingBag className="h-6 w-6 text-emerald-900" /> Pickup Details
                </h2>
                <p className="mt-1 text-sm text-gray-500">When will you pick up? Show Order # at the counter and take your order.</p>
                <p className="mt-4 flex items-center gap-2 font-bold">
                  <Clock className="h-5 w-5 text-emerald-900" /> Kab lene aoge?
                </p>
                <div className="mt-2 flex gap-2">
                  {PICKUP_TIMES.map((t) => (
                    <button
                      key={t}
                      onClick={() => setCustomer((prev) => ({ ...prev, pickupTime: t }))}
                      className={`flex-1 rounded-full px-3 py-3 font-bold ${
                        customer.pickupTime === t ? "bg-emerald-900 text-white" : "bg-gray-100 hover:bg-[#f5efe4]"
                      }`}
                    >
                      {t} min me
                    </button>
                  ))}
                </div>
                <div className="relative mt-4">
                  <User className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    value={customer.name}
                    onChange={(e) => setCustomer((prev) => ({ ...prev, name: e.target.value }))}
                    placeholder="Your name — e.g. Sarah"
                    className="w-full rounded-2xl border-2 border-gray-200 py-3 pl-12 pr-4 outline-none focus:border-emerald-900"
                  />
                </div>
                <div className="relative mt-3">
                  <Phone className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
                  <input
                    type="tel"
                    value={customer.phone}
                    onChange={(e) => setCustomer((prev) => ({ ...prev, phone: e.target.value }))}
                    placeholder="Phone — e.g. +1 (555) 010-2030"
                    className="w-full rounded-2xl border-2 border-gray-200 py-3 pl-12 pr-4 outline-none focus:border-emerald-900"
                  />
                </div>
              </div>
            )}

            {/* ============ DELIVERY DETAILS — naam + phone + address + area ============ */}
            {mode === "delivery" && (
              <div className="mt-6 rounded-2xl bg-white p-6 shadow-md">
                <h2 className="flex items-center gap-2 text-xl font-bold">
                  <Bike className="h-6 w-6 text-emerald-900" /> Delivery Details
                </h2>
                <p className="mt-1 text-sm text-gray-500">Where should the order go? The rider needs the right address.</p>
                <div className="relative mt-4">
                  <User className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    value={customer.name}
                    onChange={(e) => setCustomer((prev) => ({ ...prev, name: e.target.value }))}
                    placeholder="Your name — e.g. Sarah"
                    className="w-full rounded-2xl border-2 border-gray-200 py-3 pl-12 pr-4 outline-none focus:border-emerald-900"
                  />
                </div>
                <div className="relative mt-3">
                  <Phone className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
                  <input
                    type="tel"
                    value={customer.phone}
                    onChange={(e) => setCustomer((prev) => ({ ...prev, phone: e.target.value }))}
                    placeholder="Phone — e.g. +1 (555) 010-2030"
                    className="w-full rounded-2xl border-2 border-gray-200 py-3 pl-12 pr-4 outline-none focus:border-emerald-900"
                  />
                </div>
                <div className="relative mt-3">
                  <Home className="absolute left-4 top-4 h-5 w-5 text-gray-400" />
                  <textarea
                    value={customer.address}
                    onChange={(e) => setCustomer((prev) => ({ ...prev, address: e.target.value }))}
                    placeholder="Home address — e.g. House 12, Street 5, Gulgasht"
                    rows={2}
                    className="w-full rounded-2xl border-2 border-gray-200 py-3 pl-12 pr-4 outline-none focus:border-emerald-900"
                  />
                </div>
                <input
                  type="text"
                  value={customer.area}
                  onChange={(e) => setCustomer((prev) => ({ ...prev, area: e.target.value }))}
                  placeholder="Area — e.g. Gulgasht, Bosan Road"
                  className="mt-3 w-full rounded-2xl border-2 border-gray-200 py-3 px-4 outline-none focus:border-emerald-900"
                />
                {/* Delivery fee — SAMPLE: $35+ par FREE */}
                <div className="mt-4 space-y-1 rounded-2xl bg-[#faf6ef] p-4 text-sm">
                  <p className="flex justify-between">
                    <span className="text-gray-600">Items</span>
                    <span className="font-bold">${(total).toFixed(2)}</span>
                  </p>
                  <p className="flex justify-between">
                    <span className="text-gray-600">Delivery fee</span>
                    <span className="font-bold text-emerald-900">
                      {deliveryFee === 0 ? "FREE" : `$${deliveryFee.toFixed(2)}`}
                    </span>
                  </p>
                  {deliveryFee > 0 && (
                    <p className="text-xs text-gray-500">Orders of ${(FREE_DELIVERY_ABOVE).toFixed(2)} or more get FREE delivery.</p>
                  )}
                  <p className="flex justify-between border-t border-emerald-200 pt-2 text-base font-bold">
                    <span>Total</span>
                    <span className="text-emerald-900">${(total + deliveryFee).toFixed(2)}</span>
                  </p>
                </div>
              </div>
            )}

            {/* ============ FORM ERROR ============ */}
            {formError && (
              <p className="mt-6 rounded-2xl bg-red-50 p-4 text-center font-bold text-red-700">{formError}</p>
            )}

            {/* ============ ORDER BUTTON ============ */}
            <button
              onClick={handleOrder}
              className="mx-auto mt-6 flex w-fit items-center justify-center gap-2 rounded-full bg-emerald-900 px-10 py-4 text-lg font-bold text-white hover:bg-emerald-950"
            >
              <Check className="h-6 w-6" /> {isDineIn ? "Place Order" : "Continue to Payment"}
            </button>
            <p className="mt-3 text-center text-sm text-gray-500">
              {isDineIn
                ? "Your order comes first — pay from Pay Bill after your meal."
                : mode === "takeaway"
                  ? "Payment is in the next step — cash or card. Then pick up from the counter."
                  : "Payment is in the next step — cash or card. Then the rider brings it home."}
            </p>
          </>
        )}
      </main>

      {/* ============ DINE-IN CONFIRM + LOCATION MODAL ============ */}
      {showModal && isDineIn && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 px-4">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-2">
              <h2 className="text-xl font-bold">
                {modalStep === "confirm" && "Is this your final order?"}
                {modalStep === "location" && "Turn On Location"}
                {modalStep === "denied" && "Location Needed"}
                {modalStep === "far" && "You Are Not at the Restaurant"}
              </h2>
              <button onClick={closeModal} aria-label="Close" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gray-100 text-gray-600 hover:bg-gray-200">
                <X className="h-5 w-5" />
              </button>
            </div>

            {modalStep === "confirm" && (
              <>
                {/* Order summary — items + table number */}
                <div className="mt-4 space-y-2 rounded-2xl bg-[#faf6ef] p-4">
                  {items.map((it) => (
                    <div key={it.id} className="flex items-center justify-between text-sm">
                      <span className="font-semibold">{it.name} × {it.qty}</span>
                      <span className="font-bold">${(it.price * it.qty).toFixed(2)}</span>
                    </div>
                  ))}
                  <div className="flex items-center justify-between border-t border-emerald-200 pt-2 text-sm font-bold">
                    <span>Total</span>
                    <span>${(total).toFixed(2)}</span>
                  </div>
                  <p className="flex items-center gap-1 pt-1 text-sm font-semibold text-gray-700">
                    <MapPin className="h-4 w-4 text-emerald-900" /> Table {table}
                  </p>
                </div>
                <p className="mt-3 text-sm text-gray-500">Your order comes first — pay from Pay Bill after your meal.</p>
                <div className="mt-5 flex gap-3">
                  <button
                    onClick={() => {
                      // Testing me location OFF hai to seedha tracking — warna location step
                      if (!LOCATION_CHECK_ENABLED) {
                        proceedToTrack();
                      } else {
                        setModalStep("location");
                      }
                    }}
                    className="flex flex-1 items-center justify-center gap-2 rounded-full bg-emerald-900 px-4 py-3 font-bold text-white hover:bg-emerald-950"
                  >
                    <Check className="h-5 w-5" /> Yes, Place Order
                  </button>
                  <button
                    onClick={closeModal}
                    className="flex-1 rounded-full bg-gray-100 px-4 py-3 font-bold text-gray-700 hover:bg-gray-200"
                  >
                    Back
                  </button>
                </div>
              </>
            )}

            {modalStep === "location" && (
              <>
                <p className="mt-4 text-gray-600">
                  Dine-in order needs your location — to confirm you are at the restaurant.
                </p>
                <button
                  onClick={requestLocation}
                  disabled={locLoading}
                  className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-emerald-900 px-6 py-3 font-bold text-white hover:bg-emerald-950 disabled:opacity-60"
                >
                  <Navigation className="h-5 w-5" />
                  {locLoading ? "Getting location..." : "Turn On Location"}
                </button>
                <button
                  onClick={closeModal}
                  className="mt-3 w-full rounded-full bg-gray-100 px-4 py-3 font-bold text-gray-700 hover:bg-gray-200"
                >
                  Back
                </button>
              </>
            )}

            {modalStep === "denied" && (
              <>
                <p className="mt-4 text-gray-600">
                  Location is needed for a dine-in order — turn it on or choose Takeaway.
                </p>
                <button
                  onClick={requestLocation}
                  disabled={locLoading}
                  className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-emerald-900 px-6 py-3 font-bold text-white hover:bg-emerald-950 disabled:opacity-60"
                >
                  <Navigation className="h-5 w-5" />
                  {locLoading ? "Getting location..." : "Try Location Again"}
                </button>
                <button
                  onClick={() => {
                    // Takeaway chuno — table nahi, seedha payment (mode save karo)
                    saveOrderMeta("takeaway", customer);
                    resetOrderState();
                    void pushOrderToSupabase("takeaway", customer, table);
                    router.push(`/payment?mode=takeaway`);
                  }}
                  className="mt-3 w-full rounded-full bg-gray-100 px-4 py-3 font-bold text-gray-700 hover:bg-gray-200"
                >
                  Choose Takeaway
                </button>
                <button
                  onClick={closeModal}
                  className="mt-3 w-full rounded-full bg-gray-100 px-4 py-3 font-bold text-gray-700 hover:bg-gray-200"
                >
                  Back
                </button>
              </>
            )}

            {modalStep === "far" && (
              <>
                <p className="mt-4 text-gray-600">
                  You are not inside the restaurant — dine-in orders only work from the restaurant. To order from home, choose Takeaway.
                </p>
                <button
                  onClick={() => {
                    // Takeaway chuno — table nahi, seedha payment (mode save karo)
                    saveOrderMeta("takeaway", customer);
                    resetOrderState();
                    void pushOrderToSupabase("takeaway", customer, table);
                    router.push(`/payment?mode=takeaway`);
                  }}
                  className="mt-5 w-full rounded-full bg-emerald-900 px-6 py-3 font-bold text-white hover:bg-emerald-950"
                >
                  Choose Takeaway
                </button>
                <button
                  onClick={closeModal}
                  className="mt-3 w-full rounded-full bg-gray-100 px-4 py-3 font-bold text-gray-700 hover:bg-gray-200"
                >
                  Back
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// useSearchParams ke liye Suspense zaroori hai (Next.js ka rule)
export default function CartPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-white text-lg font-bold text-emerald-900">
          Cart is loading...
        </div>
      }
    >
      <CartContent />
    </Suspense>
  );
}
