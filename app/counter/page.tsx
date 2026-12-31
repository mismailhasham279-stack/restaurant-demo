"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Receipt,
  ChefHat,
  ShieldCheck,
  Check,
  CheckCircle2,
  Banknote,
  CreditCard,
  Printer,
  Users,
  ShoppingBag,
  TrendingUp,
  LayoutDashboard,
  Plus,
  Minus,
  ShoppingCart,
  MessageCircle,
  Send,
  Bike,
  Clock,
  Droplets,
  Sparkles,
  Bell,
  AlertTriangle,
  X,
} from "lucide-react";
import ChatBox from "../../components/ChatBox";
import { sendChatMessage, supabase, type ChatMessage } from "../../lib/supabase";
import {
  fetchActiveServiceRequests,
  resolveServiceRequest,
  subscribeToServiceRequests,
} from "../../lib/supabase-requests";
import {
  createOrder,
  fetchLatestActiveOrder,
  fetchOrdersForOwner,
  isSupabaseConfigured,
  storeOrderId,
  supabaseOrderToHistoryEntry,
} from "../../lib/supabase-orders";

// ---- Aaj ki billing — ASLI (kitchen "Serve Karo" par bane history record se) ----
// Owner dashboard bhi YAHI record parhta hai — is liye counter aur owner ke
// numbers hamesha aik jaise hote hain. Payment baad me ho to "Pending" hota hai.
const HISTORY_KEY = "bistro_order_history";
type HistoryEntry = {
  id: number;
  date: string;
  time: string;
  table: number;
  mode?: string;
  items: { name: string; qty: number; price: number }[];
  total: number;
  payment: string;
  status: string;
};
type Billing = { totalSales: number; totalOrders: number; cash: number; online: number; pending: number };
const EMPTY_BILLING: Billing = { totalSales: 0, totalOrders: 0, cash: 0, online: 0, pending: 0 };
function todayStr(): string {
  return new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}
function billingFromEntries(entries: HistoryEntry[]): Billing {
  const today = todayStr();
  const list = entries.filter((e) => e && e.date === today);
  const sum = (arr: HistoryEntry[]) => arr.reduce((s, e) => s + (Number(e.total) || 0), 0);
  const pay = (p: string) => (p || "").toLowerCase();
  const isCash = (e: HistoryEntry) => pay(e.payment).includes("cash");
  const isOnline = (e: HistoryEntry) =>
    pay(e.payment).includes("card");
  return {
    totalSales: sum(list),
    totalOrders: list.length,
    cash: sum(list.filter(isCash)),
    online: sum(list.filter(isOnline)),
    pending: sum(list.filter((e) => !isCash(e) && !isOnline(e))),
  };
}

function readBilling(): Billing {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    if (!Array.isArray(parsed)) return EMPTY_BILLING;
    return billingFromEntries(parsed as HistoryEntry[]);
  } catch {
    return EMPTY_BILLING;
  }
}

// ---- Counter se order ke liye wahi 8 menu items jo homepage/menu par hain — WAHI local photos ----
const COUNTER_MENU = [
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

// ---- Payment verify karne wale orders (sample) ----
type PendingOrder = {
  id: number;
  table: number;
  name: string;
  method: "Card on Table" | "Cash on Table";
  amount: number;
};

const INITIAL_PENDING: PendingOrder[] = [
  { id: 25, table: 5, name: "Sarah", method: "Card on Table", amount: 31.47 },
  { id: 26, table: 3, name: "Mike", method: "Card on Table", amount: 28.98 },
  { id: 27, table: 7, name: "Emma", method: "Cash on Table", amount: 12.99 },
];

// ---- Live orders (sample) ----
type LiveStatus = "Preparing" | "Ready" | "Served";

type LiveOrder = {
  id: number;
  table: number;
  items: { name: string; qty: number }[];
  status: LiveStatus;
};

const INITIAL_LIVE: LiveOrder[] = [
  { id: 24, table: 5, items: [{ name: "Classic Cheeseburger", qty: 2 }, { name: "French Fries", qty: 1 }], status: "Preparing" },
  { id: 23, table: 2, items: [{ name: "Pepperoni Pizza", qty: 1 }, { name: "Caesar Salad", qty: 1 }], status: "Ready" },
  { id: 22, table: 8, items: [{ name: "Cold Coffee", qty: 1 }, { name: "Chocolate Cake", qty: 2 }], status: "Served" },
];

// ---- Tables (sample bill) ----
type TableInfo = {
  n: number;
  occupied: boolean;
  bill: number;
  items: { name: string; qty: number; price: number }[];
};

const TABLES: TableInfo[] = [
  { n: 1, occupied: false, bill: 0, items: [] },
  { n: 2, occupied: false, bill: 0, items: [] },
  {
    n: 3,
    occupied: true,
    bill: 28.98,
    items: [
      { name: "Pepperoni Pizza", qty: 1, price: 15.99 },
      { name: "Classic Cheeseburger", qty: 1, price: 12.99 },
    ],
  },
  { n: 4, occupied: false, bill: 0, items: [] },
  {
    n: 5,
    occupied: true,
    bill: 31.47,
    items: [
      { name: "Classic Cheeseburger", qty: 2, price: 12.99 },
      { name: "Cold Coffee", qty: 1, price: 5.49 },
    ],
  },
  { n: 6, occupied: false, bill: 0, items: [] },
  {
    n: 7,
    occupied: true,
    bill: 12.99,
    items: [
      { name: "Classic Cheeseburger", qty: 1, price: 12.99 },
    ],
  },
  { n: 8, occupied: false, bill: 0, items: [] },
];

// ---- Customer ka live order — cart + mode + customer, localStorage se ----
type OrderMode = "dine-in" | "takeaway" | "delivery";
type Customer = { name: string; phone: string; address: string; area: string; pickupTime: string };
const EMPTY_CUSTOMER: Customer = { name: "", phone: "", address: "", area: "", pickupTime: "20" };

type CustomerLiveOrder = {
  items: { name: string; qty: number; price: number; level?: string }[];
  mode: OrderMode;
  customer: Customer;
  status: string;
  table: number;
  instructions: string | null;
};

function readCustomerLiveOrder(): CustomerLiveOrder | null {
  try {
    const raw = localStorage.getItem("bistro_placed_order");
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return null;
    const items = parsed
      .map((s: any) => ({
        name: String(s.name || ""),
        qty: Number(s.qty) || 1,
        price: Number(s.price) || 0,
        level: typeof s.level === "string" ? s.level : undefined,
      }))
      .filter((it: { name: string }) => it.name);
    if (items.length === 0) return null;
    let instructions: string | null = null;
    try {
      instructions = localStorage.getItem("bistro_order_instructions") || null;
    } catch {
      // ignore
    }
    const modeRaw = localStorage.getItem("bistro_order_mode");
    const mode: OrderMode =
      modeRaw === "takeaway" || modeRaw === "delivery" ? modeRaw : "dine-in";
    let customer = EMPTY_CUSTOMER;
    try {
      const cRaw = localStorage.getItem("bistro_customer");
      if (cRaw) {
        const c = JSON.parse(cRaw);
        if (c && typeof c === "object") {
          customer = {
            name: typeof c.name === "string" ? c.name : "",
            phone: typeof c.phone === "string" ? c.phone : "",
            address: typeof c.address === "string" ? c.address : "",
            area: typeof c.area === "string" ? c.area : "",
            pickupTime: typeof c.pickupTime === "string" ? c.pickupTime : "20",
          };
        }
      }
    } catch {
      // ignore
    }
    const status = localStorage.getItem("bistro_order_status") || "received";
    const table = parseInt(localStorage.getItem("bistro_table") || "5", 10) || 5;
    return { items, mode, customer, status, table, instructions };
  } catch {
    return null;
  }
}

// ---- Live order ka status label — mode ke hisab se (Takeaway: Picked Up, Delivery: Delivered) ----
function liveStatusLabel(status: string, mode: OrderMode): { label: string; color: string } {
  if (status === "cancelled") return { label: "Cancelled", color: "bg-red-500" };
  if (status === "served") {
    if (mode === "takeaway") return { label: "Picked Up", color: "bg-gray-500" };
    if (mode === "delivery") return { label: "Delivered", color: "bg-gray-500" };
    return { label: "Served", color: "bg-gray-500" };
  }
  if (status === "ready" && mode === "takeaway") return { label: "Ready for Pickup", color: "bg-green-600" };
  if (status === "ready" && mode === "delivery") return { label: "Out for Delivery", color: "bg-green-600" };
  if (status === "received") return { label: "New", color: "bg-red-500" };
  if (status === "preparing") return { label: "Preparing", color: "bg-[#c9a227]" };
  return { label: "Ready", color: "bg-green-600" };
}

const methodIcon = (m: PendingOrder["method"]) => {
  if (m === "Card on Table") return <CreditCard className="h-5 w-5" />;
  return <Banknote className="h-5 w-5" />;
};

const statusPill = (s: LiveStatus) => {
  if (s === "Preparing") return "bg-[#f5efe4] text-emerald-900";
  if (s === "Ready") return "bg-green-100 text-green-800";
  return "bg-gray-200 text-gray-700";
};

// ---- Service requests — customer ki table se Pani / Bill / Table saaf ----
// localStorage "bistro_service_requests": [{ id, table, type, time }]
// Track page se aati hain, kitchen/counter "Ho gaya" dabate hi khatam hoti hain.
type ServiceType = "water" | "bill" | "clean" | "come" | "low-rating";
type ServiceRequest = { id: number | string; table: number; type: ServiceType; time: string };
const SERVICE_KEY = "bistro_service_requests";
const SERVICE_LABELS: Record<ServiceType, string> = {
  water: "Water please",
  bill: "Bill please",
  clean: "Clean table",
  come: "Call waiter",
  "low-rating": "Low rating — check table",
};

function readServiceRequests(): ServiceRequest[] {
  try {
    const raw = localStorage.getItem(SERVICE_KEY);
    const list = raw ? JSON.parse(raw) : null;
    if (!Array.isArray(list)) return [];
    return list.filter(
      (r: any) =>
        r && typeof r.id === "number" && Number(r.table) > 0 &&
        (r.type === "water" || r.type === "bill" || r.type === "clean" || r.type === "come" || r.type === "low-rating")
    );
  } catch {
    return [];
  }
}

// ---- Table chat unread — kis table ka naya message aaya hai ----
// Chat ab page ke neeche nahi hai: har order/table card par apna Chat
// button hai. Naya customer message aaye to USI table ke card par laal
// badge aa jata hai. Chat kholte hi badge saaf ho jata hai. Koi
// auto-switch nahi — screen kahin nahi bhaagti, staff jahan hai wahi rehta hai.
function useTableChatUnread(channelName: string) {
  const [openChatTable, setOpenChatTable] = useState<number | null>(null);
  const [unreadByTable, setUnreadByTable] = useState<Record<number, number>>({});
  const openChatTableRef = useRef<number | null>(null);
  // Page khulne se pehle ke messages "dekhe hue" hain — badge sirf naye par
  const baselineMaxIdRef = useRef<number | null>(null);
  const processedIdsRef = useRef<Set<number>>(new Set());

  const handleIncoming = (msg: ChatMessage) => {
    if (msg.sender !== "customer") return;
    if (baselineMaxIdRef.current === null || msg.id <= baselineMaxIdRef.current) return;
    if (processedIdsRef.current.has(msg.id)) return;
    processedIdsRef.current.add(msg.id);
    // Us table ki chat khuli hai — message wahi dikh raha hai, badge nahi
    if (openChatTableRef.current === msg.table_number) return;
    setUnreadByTable((prev) => ({ ...prev, [msg.table_number]: (prev[msg.table_number] || 0) + 1 }));
  };

  useEffect(() => {
    if (!supabase) return;
    const client = supabase;
    let alive = true;
    const baseline = async () => {
      const { data } = await client
        .from("restaurant_chat_messages")
        .select("id")
        .eq("sender", "customer")
        .order("id", { ascending: false })
        .limit(1);
      if (!alive) return;
      baselineMaxIdRef.current = data && data.length > 0 ? data[0].id : 0;
    };
    void baseline();
    const channel = client
      .channel(channelName)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "restaurant_chat_messages" },
        (payload) => {
          if (alive) handleIncoming(payload.new as ChatMessage);
        },
      )
      .subscribe();
    // Polling fallback — realtime na chale to har 3 second me naye message dekho
    const poll = setInterval(async () => {
      if (baselineMaxIdRef.current === null) return;
      const { data } = await client
        .from("restaurant_chat_messages")
        .select("*")
        .eq("sender", "customer")
        .gt("id", baselineMaxIdRef.current)
        .order("id", { ascending: false })
        .limit(50);
      if (!alive || !data) return;
      for (const row of [...(data as ChatMessage[])].reverse()) handleIncoming(row);
    }, 3000);
    return () => {
      alive = false;
      client.removeChannel(channel);
      clearInterval(poll);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [channelName]);

  const openChat = (table: number) => {
    openChatTableRef.current = table;
    setOpenChatTable(table);
    setUnreadByTable((prev) => ({ ...prev, [table]: 0 }));
  };
  const closeChat = () => {
    openChatTableRef.current = null;
    setOpenChatTable(null);
  };
  const totalUnread = Object.values(unreadByTable).reduce((s, n) => s + n, 0);
  return { openChatTable, unreadByTable, totalUnread, openChat, closeChat };
}

// ---- Chat button — card par, naya message ho to laal badge ke sath ----
function ChatButton({ unread, onClick }: { unread: number; onClick: () => void }) {
  return (
    <button
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      className={`relative flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2.5 text-sm font-bold ${
        unread > 0
          ? "bg-red-500 text-white hover:bg-red-600"
          : "bg-[#f5efe4] text-emerald-950 hover:bg-[#efe6d4]"
      }`}
      title={unread > 0 ? `${unread} new message${unread > 1 ? "s" : ""} — tap to open chat` : "Chat with this table"}
    >
      <MessageCircle className="h-5 w-5" /> Chat
      {unread > 0 && (
        <span className="absolute -right-1 -top-1 flex h-6 min-w-[24px] items-center justify-center rounded-full bg-white px-1 text-xs font-extrabold text-red-600 ring-2 ring-red-500">
          {unread}
        </span>
      )}
    </button>
  );
}

export default function CounterPage() {
  const [pending, setPending] = useState<PendingOrder[]>(INITIAL_PENDING);
  const [verifiedIds, setVerifiedIds] = useState<number[]>([]);
  const [live, setLive] = useState<LiveOrder[]>(INITIAL_LIVE);
  const [selectedTable, setSelectedTable] = useState<TableInfo | null>(null);

  // ---- Customer ka live order — har 2 second me dobara parho ----
  // Supabase row ho to wahan se (doosre device ka order bhi), warna localStorage.
  const [customerOrder, setCustomerOrder] = useState<CustomerLiveOrder | null>(null);
  useEffect(() => {
    let alive = true;
    const refresh = async () => {
      const row = await fetchLatestActiveOrder();
      if (!alive) return;
      if (row) {
        setCustomerOrder({
          items: row.items.map((it) => ({ name: it.name, qty: it.qty, price: it.price, level: it.level })),
          mode: row.mode === "takeaway" || row.mode === "delivery" ? row.mode : "dine-in",
          customer: {
            name: row.customer_name || "",
            phone: row.customer_phone || "",
            address: row.delivery_address || "",
            area: "",
            pickupTime: row.pickup_time || "20",
          },
          status: row.status === "paid" ? "served" : row.status,
          table: row.table_number ?? 5,
          instructions: row.instructions ?? null,
        });
        return;
      }
      setCustomerOrder(readCustomerLiveOrder());
    };
    refresh();
    const id = setInterval(refresh, 2000);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, []);

  // ---- Aaj ki billing — har 2 second me dobara parho (live hisaab) ----
  // Supabase connect ho to served/paid orders wahan se, warna localStorage history.
  const [billing, setBilling] = useState<Billing>(EMPTY_BILLING);
  useEffect(() => {
    let alive = true;
    const refresh = async () => {
      if (isSupabaseConfigured) {
        const rows = await fetchOrdersForOwner();
        if (!alive) return;
        setBilling(billingFromEntries(rows.map(supabaseOrderToHistoryEntry)));
        return;
      }
      setBilling(readBilling());
    };
    refresh();
    const id = setInterval(refresh, 2000);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, []);

  // ---- Service requests — Supabase pehle (phone se aaye to bhi dikhe), warna localStorage ----
  const [serviceRequests, setServiceRequests] = useState<ServiceRequest[]>([]);
  useEffect(() => {
    let alive = true;
    const refresh = async () => {
      const rows = await fetchActiveServiceRequests();
      if (!alive) return;
      if (rows === null) {
        setServiceRequests(readServiceRequests());
        return;
      }
      setServiceRequests(
        rows.map((r) => ({
          id: r.id,
          table: r.table_number,
          type: (r.type === "water" || r.type === "bill" || r.type === "clean" || r.type === "come" || r.type === "low-rating"
            ? r.type
            : "water") as ServiceType,
          time: new Date(r.created_at).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }),
        }))
      );
    };
    refresh();
    const unsub = subscribeToServiceRequests(() => {
      void refresh();
    });
    const id = setInterval(() => {
      void refresh();
    }, 2000);
    return () => {
      alive = false;
      unsub();
      clearInterval(id);
    };
  }, []);

  const doneServiceRequest = (id: number | string) => {
    if (typeof id === "string") {
      // Supabase wali request — resolve karo (doosre device par bhi khatam hogi)
      void resolveServiceRequest(id);
      setServiceRequests((prev) => prev.filter((r) => r.id !== id));
      return;
    }
    try {
      const next = readServiceRequests().filter((r) => r.id !== id);
      localStorage.setItem(SERVICE_KEY, JSON.stringify(next));
      setServiceRequests(next);
    } catch {
      // localStorage na chale to bhi screen se hata do
      setServiceRequests((prev) => prev.filter((r) => r.id !== id));
    }
  };

  // ---- Order from Counter — table, items aur qty (DINE-IN) ----
  const [counterTable, setCounterTable] = useState(1);
  const [counterQty, setCounterQty] = useState<Record<number, number>>({});
  const [counterMsg, setCounterMsg] = useState("");

  // ---- Chat — har table card par apna Chat button + unread badge ----
  // Page ke neeche alag chat section NAHI hai. Jis table ka message aaye,
  // usi ke card par badge aata hai; Chat dabao to usi table ki chat khulti hai.
  const { openChatTable, unreadByTable, openChat, closeChat } =
    useTableChatUnread("bistro-counter-chat-unread");
  const [billSentMsg, setBillSentMsg] = useState("");

  // Bill chat me bhejo — customer ki chat me bill card aa jayega (Xtrudeo jaisa)
  const sendBillToChat = async (t: TableInfo) => {
    const res = await sendChatMessage({
      tableNumber: t.n,
      sender: "staff",
      senderName: "Counter",
      message: `Table ${t.n} — your bill is ready: $${t.bill.toFixed(2)}`,
      kind: "bill",
      billTotal: t.bill,
    });
    if (res.ok) setBillSentMsg(`Bill Table ${t.n} ki chat me bhej diya!`);
    else setBillSentMsg("Bill not sent — Supabase is not connected. Add the keys in .env.local first.");
  };

  const changeCounterQty = (id: number, delta: number) => {
    setCounterMsg("");
    setCounterQty((prev) => {
      const next = Math.max(0, (prev[id] || 0) + delta);
      const copy = { ...prev };
      if (next === 0) delete copy[id];
      else copy[id] = next;
      return copy;
    });
  };

  const counterTotal = COUNTER_MENU.reduce(
    (sum, item) => sum + item.price * (counterQty[item.id] || 0),
    0,
  );

  // Order Karo — cart + table + status localStorage me save karo, order kitchen screen par aa jayega
  // Counter se order hamesha DINE-IN hota hai — mode bhi dine-in save karo.
  const placeCounterOrder = () => {
    const items = COUNTER_MENU.filter((item) => (counterQty[item.id] || 0) > 0).map((item) => ({
      name: item.name,
      qty: counterQty[item.id],
      price: item.price,
      img: item.img,
    }));
    if (items.length === 0) {
      setCounterMsg("Select at least one item first!");
      return;
    }
    try {
      // Counter se order — placed order me likho (kitchen yahi parhta hai), shopping cart ko haath na lagao
      localStorage.setItem("bistro_placed_order", JSON.stringify(items));
      localStorage.setItem("bistro_order_placed_at", String(Date.now()));
      localStorage.removeItem("bistro_paid");
      localStorage.setItem("bistro_table", String(counterTable));
      localStorage.setItem("bistro_order_status", "received");
      localStorage.setItem("bistro_order_mode", "dine-in");
      localStorage.removeItem("bistro_customer");
    } catch {
      // localStorage na chale to bhi message dikhao
    }
    // Supabase me bhi order bhejo — doosre device ki kitchen me bhi aaye (fire-and-forget)
    void (async () => {
      const row = await createOrder({
        tableNumber: counterTable,
        mode: "dine-in",
        customerName: null,
        customerPhone: null,
        deliveryAddress: null,
        items: items.map((it) => ({ name: it.name, qty: it.qty, price: it.price, img: it.img })),
        total: items.reduce((s, it) => s + it.price * it.qty, 0),
        pickupTime: null,
        orderCode: "M" + String(Date.now()).slice(-4),
      });
      if (row) storeOrderId(row.id);
    })();
    setCounterQty({});
    setCounterMsg("Order sent to the kitchen!");
  };

  // Verify dabao — order live orders me chala jata hai (kitchen ko bhej diya)
  const verify = (o: PendingOrder) => {
    setVerifiedIds((prev) => [...prev, o.id]);
    setPending((prev) => prev.filter((p) => p.id !== o.id));
    setLive((prev) => [
      ...prev,
      {
        id: o.id,
        table: o.table,
        items:
          o.id === 25
            ? [{ name: "Classic Cheeseburger", qty: 2 }, { name: "Cold Coffee", qty: 1 }]
            : o.id === 26
              ? [{ name: "Pepperoni Pizza", qty: 1 }, { name: "Classic Cheeseburger", qty: 1 }]
              : [{ name: "Classic Cheeseburger", qty: 1 }],
        status: "Preparing",
      },
    ]);
  };

  const advance = (id: number) => {
    setLive((prev) =>
      prev.map((o) => {
        if (o.id !== id) return o;
        if (o.status === "Preparing") return { ...o, status: "Ready" };
        if (o.status === "Ready") return { ...o, status: "Served" };
        return o;
      }),
    );
  };

  const removeServed = (id: number) => setLive((prev) => prev.filter((o) => o.id !== id));

  const customerTotal = customerOrder
    ? customerOrder.items.reduce((s, it) => s + it.price * it.qty, 0)
    : 0;
  const customerStatus = customerOrder
    ? liveStatusLabel(customerOrder.status, customerOrder.mode)
    : null;

  return (
    <div className="min-h-screen bg-gray-100 text-gray-900">
      {/* ============ HEADER ============ */}
      <header className="bg-gray-900 px-4 py-4 text-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <p className="flex items-center gap-2 text-2xl font-bold">
            <Receipt className="h-7 w-7 text-emerald-700" /> Counter
          </p>
          <div className="flex gap-2">
            <Link
              href="/kitchen"
              className="flex items-center gap-2 rounded-full bg-emerald-900 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-950"
            >
              <ChefHat className="h-5 w-5" /> Kitchen Display
            </Link>
            <Link
              href="/owner"
              className="flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-gray-900 hover:bg-gray-200"
            >
              <LayoutDashboard className="h-5 w-5" /> Owner Dashboard
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8">
        {/* ============ 1. AAJ KI BILLING ============ */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl bg-emerald-900 p-5 text-white shadow-md">
            <p className="flex items-center gap-2 text-sm font-semibold"><TrendingUp className="h-5 w-5" /> Total Sales</p>
            <p className="mt-2 text-3xl font-extrabold">${billing.totalSales.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
          </div>
          <div className="rounded-2xl bg-white p-5 shadow-md">
            <p className="flex items-center gap-2 text-sm font-semibold text-gray-500"><ShoppingBag className="h-5 w-5 text-emerald-900" /> Total Orders</p>
            <p className="mt-2 text-3xl font-extrabold">{billing.totalOrders}</p>
          </div>
          <div className="rounded-2xl bg-white p-5 shadow-md">
            <p className="flex items-center gap-2 text-sm font-semibold text-gray-500"><Banknote className="h-5 w-5 text-green-600" /> Cash</p>
            <p className="mt-2 text-3xl font-extrabold">${billing.cash.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
          </div>
          <div className="rounded-2xl bg-white p-5 shadow-md">
            <p className="flex items-center gap-2 text-sm font-semibold text-gray-500"><CreditCard className="h-5 w-5 text-blue-600" /> Card</p>
            <p className="mt-2 text-3xl font-extrabold">${billing.online.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
          </div>
        </div>
        {billing.pending > 0 && (
          <p className="mt-3 text-center text-sm font-bold text-emerald-900">
            Pending: ${billing.pending.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} — payment still due (dine-in pays after serving)
          </p>
        )}

        {/* ============ LIVE ORDER — customer ka asli order (cart se) ============ */}
        <section className="mt-10">
          <h2 className="flex items-center gap-2 text-2xl font-bold">
            <Clock className="h-7 w-7 text-emerald-900" /> Live Order — Customer order
          </h2>
          <p className="mt-1 text-gray-600">
            Dine-in, Takeaway ya Delivery — jo bhi order aaye, yahan us ka mode + customer dikhega.
          </p>
          {customerOrder && customerStatus ? (
            <div className="mt-5 rounded-2xl border-2 border-emerald-800 bg-white p-6 shadow-md">
              <div className="flex items-start justify-between gap-3">
                <div>
                  {customerOrder.mode === "takeaway" ? (
                    <>
                      <p className="text-2xl font-extrabold text-emerald-900">Takeaway</p>
                      {customerOrder.customer.name && (
                        <p className="mt-1 font-bold">
                          {customerOrder.customer.name} · {customerOrder.customer.phone}
                        </p>
                      )}
                      <p className="text-sm text-gray-500">
                        Pickup: {customerOrder.customer.pickupTime || "20"} min me · Counter par Order # dikhao
                      </p>
                    </>
                  ) : customerOrder.mode === "delivery" ? (
                    <>
                      <p className="text-2xl font-extrabold text-emerald-900">Delivery</p>
                      {customerOrder.customer.name && (
                        <p className="mt-1 font-bold">
                          {customerOrder.customer.name} · {customerOrder.customer.phone}
                        </p>
                      )}
                      {customerOrder.customer.address && (
                        <p className="text-sm text-gray-500">
                          {customerOrder.customer.address}
                          {customerOrder.customer.area ? `, ${customerOrder.customer.area}` : ""}
                        </p>
                      )}
                    </>
                  ) : (
                    <>
                      <p className="text-2xl font-extrabold text-emerald-900">Table {customerOrder.table}</p>
                      <p className="text-sm text-gray-500">Dine-in — kha kar Pay Bill karega</p>
                    </>
                  )}
                </div>
                <div className="flex shrink-0 flex-col items-end gap-2">
                  <span className={`rounded-full px-4 py-1.5 text-sm font-bold text-white ${customerStatus.color}`}>
                    {customerStatus.label}
                  </span>
                  {customerOrder.mode === "takeaway" && (
                    <span className="rounded-full bg-gray-900 px-3 py-1 text-xs font-bold text-white">TAKEAWAY</span>
                  )}
                  {customerOrder.mode === "delivery" && (
                    <span className="flex items-center gap-1 rounded-full bg-blue-600 px-3 py-1 text-xs font-bold text-white">
                      <Bike className="h-3.5 w-3.5" /> DELIVERY
                    </span>
                  )}
                </div>
              </div>
              <ul className="mt-5 space-y-2">
                {customerOrder.items.map((it, i) => (
                  <li key={i} className="flex items-start justify-between gap-3 border-b border-gray-100 pb-2">
                    <div className="min-w-0">
                      <p className="font-bold leading-snug">
                        {it.name} <span className="font-normal text-gray-500">× {it.qty}</span>
                      </p>
                      {it.level && it.level !== "Normal" && it.level !== "Medium" && (
                        <span className="mt-1 inline-block rounded-full bg-[#f5efe4] px-2 py-0.5 text-xs font-extrabold text-emerald-900">
                          {it.level === "Mild" || it.level === "Hot" ? "Spice" : "Sugar"}: {it.level}
                        </span>
                      )}
                    </div>
                    <span className="shrink-0 font-bold">${(it.price * it.qty).toFixed(2)}</span>
                  </li>
                ))}
              </ul>
              {customerOrder.instructions && (
                <div className="mt-3 rounded-xl bg-[#faf6ef] px-3 py-2">
                  <p className="text-xs font-extrabold uppercase tracking-wide text-emerald-800">Kitchen Note</p>
                  <p className="mt-0.5 text-sm font-bold leading-snug text-emerald-950">{customerOrder.instructions}</p>
                </div>
              )}
              <p className="mt-4 flex justify-between text-lg font-bold">
                <span>Total</span>
                <span className="text-emerald-900">${(customerTotal).toFixed(2)}</span>
              </p>
            </div>
          ) : (
            <div className="mt-5 rounded-2xl border-2 border-dashed border-gray-300 bg-white p-8 text-center shadow-sm">
              <p className="text-lg font-semibold text-gray-500">
                No live order — it will appear here when a customer orders.
              </p>
            </div>
          )}
        </section>

        {/* ============ TABLE REQUESTS — Pani / Bill / Table saaf ============ */}
        <div className="mt-10">
          <p className="mb-1 text-xl font-extrabold">Table Requests</p>
          <p className="mb-4 text-sm text-gray-500">
            The customer asked for water, the bill, cleaning, the waiter, or gave a low rating — tap &quot;Done&quot; when finished.
          </p>
          {serviceRequests.length === 0 ? (
            <div className="rounded-2xl border-2 border-dashed border-gray-300 bg-white p-6 text-center shadow-sm">
              <p className="text-lg font-semibold text-gray-500">No requests.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {serviceRequests.map((r) => (
                <div key={r.id} className="flex items-center justify-between gap-3 rounded-2xl bg-white p-5 shadow-md">
                  <div className="flex items-center gap-3">
                    <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#f5efe4] text-emerald-900">
                      {r.type === "water" ? (
                        <Droplets className="h-6 w-6" />
                      ) : r.type === "bill" ? (
                        <Receipt className="h-6 w-6" />
                      ) : r.type === "come" ? (
                        <Bell className="h-6 w-6" />
                      ) : r.type === "low-rating" ? (
                        <AlertTriangle className="h-6 w-6 text-red-600" />
                      ) : (
                        <Sparkles className="h-6 w-6" />
                      )}
                    </span>
                    <div>
                      <p className="text-lg font-extrabold">Table {r.table} — {SERVICE_LABELS[r.type]}</p>
                      <p className="text-sm text-gray-500">{r.time}</p>
                    </div>
                  </div>
                  <button
                    onClick={() => doneServiceRequest(r.id)}
                    className="flex shrink-0 items-center gap-1 rounded-full bg-green-600 px-5 py-2.5 font-bold text-white hover:bg-green-700"
                  >
                    <Check className="h-5 w-5" /> Done
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* ============ COUNTER SE ORDER ============ */}
        <section className="mt-10">
          <h2 className="flex items-center gap-2 text-2xl font-bold">
            <ShoppingCart className="h-7 w-7 text-emerald-900" /> Order from Counter
          </h2>
          <p className="mt-1 text-gray-600">
            Customer at the counter? Pick the table, choose items, tap Place Order — it goes straight to the kitchen.
          </p>

          {/* Table select karo */}
          <div className="mt-5 rounded-2xl bg-white p-5 shadow-md">
            <p className="font-bold">Select table</p>
            <div className="mt-3 grid grid-cols-4 gap-3 sm:grid-cols-8">
              {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                <button
                  key={n}
                  onClick={() => {
                    setCounterTable(n);
                    setCounterMsg("");
                  }}
                  className={`rounded-full px-4 py-2 font-bold ${
                    counterTable === n
                      ? "bg-emerald-900 text-white"
                      : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                  }`}
                >
                  Table {n}
                </button>
              ))}
            </div>
          </div>

          {/* Menu items — qty + / - */}
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {COUNTER_MENU.map((item) => (
              <div key={item.id} className="rounded-2xl bg-white p-4 shadow-md">
                <img src={item.img} alt={item.name} className="h-32 w-full rounded-xl object-cover" />
                <p className="mt-3 text-lg font-bold">{item.name}</p>
                <p className="text-sm text-gray-500">{item.desc}</p>
                <p className="mt-1 text-lg font-extrabold text-emerald-900">${(item.price).toFixed(2)}</p>
                <div className="mt-3 flex items-center justify-between">
                  <button
                    onClick={() => changeCounterQty(item.id, -1)}
                    className="flex h-9 w-9 items-center justify-center rounded-full bg-gray-100 font-bold text-gray-700 hover:bg-gray-200"
                    aria-label={`Less ${item.name}`}
                  >
                    <Minus className="h-5 w-5" />
                  </button>
                  <span className="text-xl font-extrabold">{counterQty[item.id] || 0}</span>
                  <button
                    onClick={() => changeCounterQty(item.id, 1)}
                    className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-900 font-bold text-white hover:bg-emerald-950"
                    aria-label={`More ${item.name}`}
                  >
                    <Plus className="h-5 w-5" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Total + Order Karo */}
          <div className="mt-5 rounded-2xl bg-white p-5 shadow-md">
            <p className="flex justify-between text-lg font-bold">
              <span>Table {counterTable} — Total</span>
              <span className="text-emerald-900">${(counterTotal).toFixed(2)}</span>
            </p>
            <button
              onClick={placeCounterOrder}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-emerald-900 px-6 py-3 font-bold text-white hover:bg-emerald-950"
            >
              <ShoppingCart className="h-5 w-5" /> Place Order
            </button>
            {counterMsg && (
              <p
                className={`mt-4 flex items-center gap-2 rounded-2xl p-4 font-bold ${
                  counterMsg === "Order sent to the kitchen!"
                    ? "bg-green-100 text-green-800"
                    : "bg-[#f5efe4] text-emerald-900"
                }`}
              >
                {counterMsg === "Order sent to the kitchen!" && <CheckCircle2 className="h-6 w-6" />}
                {counterMsg}
              </p>
            )}
          </div>
        </section>

        {/* ============ 2. PAYMENT VERIFY KARO ============ */}
        <section className="mt-10">
          <h2 className="flex items-center gap-2 text-2xl font-bold">
            <ShieldCheck className="h-7 w-7 text-emerald-900" /> Verify Payment
          </h2>
          <p className="mt-1 text-gray-600">
            Check the payment at the counter, then tap Verify — the order goes to the kitchen.
          </p>

          <div className="mt-5 space-y-4">
            {pending.map((o) => (
              <div key={o.id} className="flex flex-col gap-4 rounded-2xl bg-white p-5 shadow-md sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-xl font-bold">
                    Order #{o.id} · Table {o.table}
                  </p>
                  <p className="mt-1 text-gray-600">
                    {o.name} · <span className="font-semibold">{o.method}</span>
                  </p>
                  <p className="mt-1 flex items-center gap-2 text-sm text-gray-500">
                    {methodIcon(o.method)} Screenshot counter par dikhaya jayega
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <p className="text-2xl font-extrabold text-emerald-900">${(o.amount).toFixed(2)}</p>
                  {o.method === "Cash on Table" ? (
                    <div className="flex flex-col items-end gap-1">
                      <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-bold text-gray-600">
                        Cash — no verification needed
                      </span>
                      <button
                        onClick={() => verify(o)}
                        className="flex items-center gap-2 rounded-full bg-green-600 px-5 py-2 font-bold text-white hover:bg-green-700"
                      >
                        <Check className="h-5 w-5" /> Serve
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => verify(o)}
                      className="flex items-center gap-2 rounded-full bg-emerald-900 px-5 py-2 font-bold text-white hover:bg-emerald-950"
                    >
                      <ShieldCheck className="h-5 w-5" /> Verify
                    </button>
                  )}
                </div>
              </div>
            ))}
            {pending.length === 0 && (
              <p className="rounded-2xl bg-white p-6 text-center text-gray-500 shadow-md">
                No payments to verify — new orders will appear here.
              </p>
            )}
            {verifiedIds.length > 0 && (
              <div className="rounded-2xl bg-green-100 p-4 font-bold text-green-800">
                <p className="flex items-center gap-2">
                  <CheckCircle2 className="h-6 w-6" />
                  Verified — {verifiedIds.map((id) => `Order #${id}`).join(", ")} kitchen ko bhej diya.
                </p>
              </div>
            )}
          </div>
        </section>

        {/* ============ 3. LIVE ORDERS ============ */}
        <section className="mt-10">
          <h2 className="flex items-center gap-2 text-2xl font-bold">
            <ChefHat className="h-7 w-7 text-emerald-900" /> Live Orders
          </h2>
          <div className="mt-5 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {live.map((o) => (
              <div key={o.id} className="rounded-2xl bg-white p-5 shadow-md">
                <div className="flex items-center justify-between">
                  <p className="text-xl font-bold">Order #{o.id}</p>
                  <span className={`rounded-full px-3 py-1 text-sm font-bold ${statusPill(o.status)}`}>
                    {o.status}
                  </span>
                </div>
                <p className="mt-1 text-sm text-gray-500">Table {o.table}</p>
                <ul className="mt-4 space-y-2">
                  {o.items.map((it, i) => (
                    <li key={i} className="flex justify-between border-b border-gray-100 pb-2">
                      <span>{it.name}</span>
                      <span className="font-bold">× {it.qty}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-4 flex gap-2">
                  {o.status === "Preparing" && (
                    <button
                      onClick={() => advance(o.id)}
                      className="flex-1 rounded-full bg-green-600 px-4 py-2 font-bold text-white hover:bg-green-700"
                    >
                      Mark Ready
                    </button>
                  )}
                  {o.status === "Ready" && (
                    <button
                      onClick={() => advance(o.id)}
                      className="flex-1 rounded-full bg-gray-800 px-4 py-2 font-bold text-white hover:bg-gray-900"
                    >
                      Mark Served
                    </button>
                  )}
                  {o.status === "Served" && (
                    <button
                      onClick={() => removeServed(o.id)}
                      className="flex-1 rounded-full bg-gray-200 px-4 py-2 font-bold text-gray-700 hover:bg-gray-300"
                    >
                      Done — Remove
                    </button>
                  )}
                  {/* Chat isi order ki table ke sath — naya message aaye to badge yahi */}
                  <ChatButton unread={unreadByTable[o.table] || 0} onClick={() => openChat(o.table)} />
                </div>
              </div>
            ))}
            {live.length === 0 && (
              <p className="rounded-2xl bg-white p-6 text-center text-gray-500 shadow-md md:col-span-2 lg:col-span-3">
                No live orders.
              </p>
            )}
          </div>
        </section>

        {/* ============ 4. TABLES ============ */}
        <section className="mt-10">
          <h2 className="flex items-center gap-2 text-2xl font-bold">
            <Users className="h-7 w-7 text-emerald-900" /> Tables
          </h2>
          <p className="mt-1 text-gray-600">Tap an occupied table — its bill shows below.</p>
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {TABLES.map((t) => (
              <div
                key={t.n}
                onClick={() => t.occupied && setSelectedTable(t)}
                className={`rounded-2xl border-2 p-5 text-center shadow-sm ${
                  t.occupied
                    ? "cursor-pointer border-emerald-700 bg-[#faf6ef] hover:bg-[#f5efe4]"
                    : "border-gray-200 bg-white"
                } ${selectedTable?.n === t.n ? "ring-4 ring-emerald-300" : ""}`}
              >
                <p className="text-2xl font-extrabold">Table {t.n}</p>
                {t.occupied ? (
                  <>
                    <p className="mt-2 inline-block rounded-full bg-emerald-900 px-3 py-1 text-sm font-bold text-white">
                      Occupied
                    </p>
                    <p className="mt-2 text-lg font-bold text-emerald-900">${(t.bill).toFixed(2)}</p>
                  </>
                ) : (
                  <p className="mt-2 inline-block rounded-full bg-green-100 px-3 py-1 text-sm font-bold text-green-700">
                    Free
                  </p>
                )}
                {/* Chat isi table ke card par — naya message aaye to badge yahi dikhega */}
                <div className="mt-3 flex justify-center">
                  <ChatButton
                    unread={unreadByTable[t.n] || 0}
                    onClick={() => openChat(t.n)}
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Selected table ka bill */}
          {selectedTable && (
            <div className="mt-6 rounded-2xl bg-white p-6 shadow-md">
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-bold">Table {selectedTable.n} — Bill</h3>
                <button
                  onClick={() => setSelectedTable(null)}
                  className="rounded-full bg-gray-100 px-4 py-1 text-sm font-bold text-gray-600 hover:bg-gray-200"
                >
                  Close
                </button>
              </div>
              <ul className="mt-4 space-y-3">
                {selectedTable.items.map((it, i) => (
                  <li key={i} className="flex justify-between border-b border-gray-100 pb-2">
                    <span>
                      {it.name} <span className="text-gray-500">× {it.qty}</span>
                    </span>
                    <span className="font-bold">${(it.price * it.qty).toFixed(2)}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-4 flex justify-between border-t pt-3 text-lg font-bold">
                <span>Total</span>
                <span className="text-emerald-900">${(selectedTable.bill).toFixed(2)}</span>
              </p>
              <button
                onClick={() => window.print()}
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-emerald-900 px-6 py-3 font-bold text-white hover:bg-emerald-950"
              >
                <Printer className="h-5 w-5" /> Print Bill
              </button>
              {/* Bill chat me bhejo — customer ki chat me bill card aa jayega */}
              <button
                onClick={() => sendBillToChat(selectedTable)}
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-full bg-green-600 px-6 py-3 font-bold text-white hover:bg-green-700"
              >
                <Send className="h-5 w-5" /> Send bill to chat
              </button>
              <button
                onClick={() => openChat(selectedTable.n)}
                className="relative mt-3 flex w-full items-center justify-center gap-2 rounded-full bg-[#f5efe4] px-6 py-3 font-bold text-emerald-950 hover:bg-[#efe6d4]"
              >
                <MessageCircle className="h-5 w-5" /> Chat with Table {selectedTable.n}
                {(unreadByTable[selectedTable.n] || 0) > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-6 min-w-[24px] items-center justify-center rounded-full bg-red-500 px-1 text-xs font-extrabold text-white ring-2 ring-white">
                    {unreadByTable[selectedTable.n]}
                  </span>
                )}
              </button>
              {billSentMsg && (
                <p className="mt-3 rounded-xl bg-green-100 p-3 text-center text-sm font-bold text-green-700">
                  {billSentMsg}
                </p>
              )}
            </div>
          )}
        </section>


        {/* ============ TABLE CHAT MODAL — card ke Chat button se khulta hai ============ */}
        {openChatTable !== null && (
          <div
            className="fixed inset-0 z-[60] flex items-end justify-center bg-black/50 p-3 sm:items-center sm:p-4"
            onClick={closeChat}
          >
            <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto" onClick={(e) => e.stopPropagation()}>
              <div className="mb-2 flex justify-end">
                <button
                  onClick={closeChat}
                  className="flex items-center gap-1 rounded-full bg-white px-4 py-2 text-sm font-bold text-gray-700 shadow-md hover:bg-gray-100"
                >
                  <X className="h-4 w-4" /> Close chat
                </button>
              </div>
              <ChatBox tableNumber={openChatTable} sender="staff" senderName={"Counter"} />
            </div>
          </div>
        )}

        {/* ============ DEMO NOTE ============ */}
        <p className="mt-10 rounded-2xl bg-[#faf6ef] p-4 text-center text-sm text-emerald-950">
          Demo note: the table bills above are samples. Live orders, billing and
          chat run on Supabase once it is connected.
        </p>
      </main>
    </div>
  );
}
