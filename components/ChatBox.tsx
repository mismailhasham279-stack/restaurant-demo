"use client";
import { useEffect, useRef, useState } from "react";
import { MessageCircle, Send, Receipt, WifiOff } from "lucide-react";
import {
  isSupabaseConfigured,
  fetchChatHistory,
  sendChatMessage,
  subscribeToTableChat,
  type ChatMessage,
} from "../lib/supabase";

// ---- ChatBox — customer aur staff dono ke liye waisa hi ----
// Table number ke hisab se chat dikhata hai. Supabase Realtime se
// naya message foran aata hai; agar realtime na chale to har 2
// second me dobara parhta hai (kitchen/track wali polling style).
// Supabase keys na hon to koi fake message nahi — saaf note dikhata hai.

// ---- Quick chips — aik tap me message (Xtrudeo wale service buttons
// ki jagah: ye button nahi, chat ke andar shortcut hain) ----
const QUICK_CHIPS = ["Water please", "Bill please", "Clean table", "Call waiter"];

export default function ChatBox({
  tableNumber,
  sender,
  senderName,
}: {
  tableNumber: number;
  sender: "customer" | "staff";
  senderName: string;
}) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [showNewPill, setShowNewPill] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  // User neeche ke qareeb hai ya purane message parhne upar gaya hai —
  // upar ho to naya message use zabardasti neeche nahi kheenchega.
  const nearBottomRef = useRef(true);
  const prevCountRef = useRef(0);

  const scrollToBottom = (smooth: boolean) => {
    try {
      bottomRef.current?.scrollIntoView({ behavior: smooth ? "smooth" : "auto" });
    } catch {
      // scroll na ho to bhi chat chalta rahe
    }
    setShowNewPill(false);
  };

  const onMessagesScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const nearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 120;
    nearBottomRef.current = nearBottom;
    if (nearBottom) setShowNewPill(false);
  };

  // Sirf GENUINELY naya message aane par scroll karo, aur sirf tab jab
  // user pehle se neeche ke qareeb ho (ya pehli load ho, ya apna message ho).
  // 2-second polling har dafa nayi list deti hai — us par scroll NAHI hoga,
  // warna purane message parhte hue screen neeche bhaag jati thi.
  useEffect(() => {
    const prevCount = prevCountRef.current;
    prevCountRef.current = messages.length;
    if (messages.length <= prevCount) return;
    const last = messages[messages.length - 1];
    if (prevCount === 0) {
      scrollToBottom(false);
    } else if (nearBottomRef.current || last?.sender === sender) {
      scrollToBottom(true);
    } else {
      setShowNewPill(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messages]);

  // History + Realtime + 2 second polling fallback
  useEffect(() => {
    if (!isSupabaseConfigured) return;
    // Table badli — nayi chat neeche se shuru ho, purani ginti bhool jao
    prevCountRef.current = 0;
    nearBottomRef.current = true;
    setShowNewPill(false);
    let alive = true;
    const load = async () => {
      const list = await fetchChatHistory(tableNumber);
      if (alive) setMessages(list);
    };
    load();
    const unsubscribe = subscribeToTableChat(tableNumber, (msg) => {
      if (!alive) return;
      setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
    });
    const poll = setInterval(load, 2000);
    return () => {
      alive = false;
      unsubscribe();
      clearInterval(poll);
    };
  }, [tableNumber]);

  const send = async (text: string) => {
    const clean = text.trim();
    if (!clean || sending) return;
    if (!isSupabaseConfigured) {
      setError("Supabase is not connected — add the keys in .env.local, then chat will work.");
      return;
    }
    setSending(true);
    setError("");
    const res = await sendChatMessage({
      tableNumber,
      sender,
      senderName,
      message: clean,
      kind: "text",
      billTotal: null,
    });
    setSending(false);
    if (res.ok) setInput("");
    else setError(res.error || "Message not sent — please try again.");
  };

  // ---- Supabase connect nahi hai — fake chat kabhi nahi dikhana ----
  if (!isSupabaseConfigured) {
    return (
      <div className="rounded-2xl border-2 border-dashed border-emerald-300 bg-[#faf6ef] p-6 text-center shadow-sm">
        <p className="flex items-center justify-center gap-2 text-lg font-bold text-emerald-900">
          <WifiOff className="h-6 w-6" /> Chat is off right now
        </p>
        <p className="mt-2 text-sm text-emerald-900">
          Connect Supabase — run the SQL, add the URL + anon key in .env.local,
          then restart the dev server. Real chat will work here after that.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl bg-white shadow-md">
      {/* Header */}
      <div className="flex items-center gap-2 border-b px-4 py-3">
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#f5efe4]">
          <MessageCircle className="h-5 w-5 text-emerald-900" />
        </span>
        <div>
          <p className="font-bold">Table {tableNumber} — Chat</p>
          <p className="text-xs text-gray-500">
            {sender === "customer" ? "Talk to our staff" : "Talk to the customer"}
          </p>
        </div>
        <span className="ml-auto flex items-center gap-1.5 rounded-full bg-green-100 px-3 py-1 text-xs font-bold text-green-700">
          <span className="h-2 w-2 rounded-full bg-green-500" /> Live
        </span>
      </div>

      {/* Messages */}
      <div className="relative">
      <div ref={scrollRef} onScroll={onMessagesScroll} className="h-80 overflow-y-auto px-4 py-4">
        {messages.length === 0 ? (
          <p className="mt-10 text-center text-sm text-gray-500">
            No messages yet — write the first one!
          </p>
        ) : (
          <div className="space-y-3">
            {messages.map((m) => {
              const mine = m.sender === sender;
              // Bill card — counter ne bill chat me bheja
              if (m.kind === "bill") {
                return (
                  <div key={m.id} className="flex justify-center">
                    <div className="w-full max-w-xs rounded-2xl border border-emerald-200 bg-[#faf6ef] p-4 text-center">
                      <Receipt className="mx-auto h-6 w-6 text-emerald-700" />
                      <p className="mt-1 font-bold text-emerald-950">Bill — Table {m.table_number}</p>
                      <p className="text-2xl font-extrabold text-emerald-800">${(m.bill_total ?? 0).toFixed(2)}</p>
                      <p className="mt-1 text-xs text-emerald-900">{m.message}</p>
                    </div>
                  </div>
                );
              }
              return (
                <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                  <div
                    className={`max-w-[75%] rounded-2xl px-4 py-2 ${
                      mine ? "bg-emerald-900 text-white" : "bg-gray-100 text-gray-900"
                    }`}
                  >
                    <p className={`flex items-center gap-1.5 text-xs font-bold ${mine ? "text-[#f5efe4]" : "text-gray-500"}`}>
                      {/* Staff ko saaf pata chale message kis table se aaya hai */}
                      {!mine && sender === "staff" && (
                        <span className="rounded-full bg-emerald-900 px-2 py-0.5 text-[11px] font-extrabold text-white">
                          Table {m.table_number}
                        </span>
                      )}
                      {m.sender_name}
                    </p>
                    <p className="mt-0.5">{m.message}</p>
                  </div>
                </div>
              );
            })}
            <div ref={bottomRef} />
          </div>
        )}
      </div>
      {/* Upar purane message parh rahe ho aur naya aa jaye to ye button —
          screen khud neeche nahi jayegi, dabao to naye message par le jayega */}
      {showNewPill && (
        <button
          onClick={() => scrollToBottom(true)}
          className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-emerald-900 px-4 py-1.5 text-sm font-bold text-white shadow-lg hover:bg-emerald-950"
        >
          New message ↓
        </button>
      )}
      </div>

      {/* Quick chips — aik tap me message bhejo */}
      <div className="flex flex-wrap gap-2 border-t px-4 pt-3">
        {QUICK_CHIPS.map((chip) => (
          <button
            key={chip}
            onClick={() => send(chip)}
            disabled={sending}
            className="rounded-full border border-emerald-200 bg-[#faf6ef] px-3 py-1.5 text-sm font-bold text-emerald-950 hover:bg-[#f5efe4] disabled:opacity-50"
          >
            {chip}
          </button>
        ))}
      </div>

      {/* Input */}
      <div className="flex gap-2 p-4">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") send(input);
          }}
          placeholder="Write a message..."
          className="flex-1 rounded-full border-2 border-gray-200 px-4 py-2.5 outline-none focus:border-emerald-900"
        />
        <button
          onClick={() => send(input)}
          disabled={sending || input.trim() === ""}
          className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-900 text-white hover:bg-emerald-950 disabled:opacity-50"
          aria-label="Send"
        >
          <Send className="h-5 w-5" />
        </button>
      </div>
      {error && <p className="px-4 pb-4 text-sm font-bold text-red-600">{error}</p>}
    </div>
  );
}
