import { useMemo, useState, type FormEvent } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Minus, Plus, ShoppingBasket, ShoppingCart, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { useAuth } from "@/components/auth-provider";
import { useSettings } from "@/components/settings-provider";
import { AuthRequired, CashNote, EmptyState, ErrorText, Field, LoadingState, PageHeader } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

type Product = Database["public"]["Tables"]["products"]["Row"];
type CartLine = { product: Product; quantity: number };

export const Route = createFileRoute("/shopping")({
  head: () => ({ meta: [{ title: "تسوق محلي وتوصيل | بشتيل" }, { name: "description", content: "منتجات محلات بشتيل وأوسيم والوراق والمهندسين، سلة وطلب توصيل نقدًا عند الاستلام." }, { property: "og:title", content: "تسوق من محلات منطقتك | بشتيل" }, { property: "og:description", content: "سلة حقيقية وطلب توصيل محفوظ ومتابعة للحالة." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: ShoppingPage,
});

function ShoppingPage() {
  const { area } = useSettings(); const [cart, setCart] = useState<CartLine[]>([]); const [open, setOpen] = useState(false);
  const { data: products = [], isPending } = useQuery({ queryKey: ["products", area], queryFn: async () => { const { data, error } = await supabase.from("products").select("*").eq("status", "approved").eq("area", area).order("created_at", { ascending: false }).limit(60); if (error) throw error; return data; } });
  const { data: providers = [] } = useQuery({ queryKey: ["shops", area], queryFn: async () => { const { data, error } = await supabase.from("providers").select("id,name").eq("category", "shopping").eq("status", "approved").eq("area", area); if (error) throw error; return data; } });
  const providerNames = useMemo(() => new Map(providers.map((provider) => [provider.id, provider.name])), [providers]);
  const total = cart.reduce((sum, line) => sum + Number(line.product.price) * line.quantity, 0);
  function add(product: Product) {
    if (cart.length && cart[0]?.product.provider_id !== product.provider_id) { toast.error("السلة بتكون من محل واحد. خلّص الطلب أو امسح السلة الأول."); return; }
    setCart((current) => { const found = current.find((line) => line.product.id === product.id); return found ? current.map((line) => line.product.id === product.id ? { ...line, quantity: Math.min(product.stock, line.quantity + 1) } : line) : [...current, { product, quantity: 1 }]; });
    toast.success("اتضاف للسلة");
  }
  function quantity(productId: string, change: number) { setCart((current) => current.map((line) => line.product.id === productId ? { ...line, quantity: Math.max(0, Math.min(line.product.stock, line.quantity + change)) } : line).filter((line) => line.quantity > 0)); }
  return <div className="site-container page-section"><PageHeader eyebrow={`من محلات ${area}`} title="تسوق محلي من غير مشوار" description="اختار منتجات من محل واحد في الطلب، راجع السلة، واكتب العنوان ورقمك. كل المنتجات الظاهرة معتمدة." />
    <div className="grid items-start gap-6 lg:grid-cols-[1fr_340px]"><div>{isPending ? <LoadingState /> : products.length === 0 ? <EmptyState title={`لسه مفيش منتجات معتمدة في ${area}`} description="مفيش منتجات تجريبية. أصحاب المحلات يقدروا يسجلوا خدمتهم، وبعد الاعتماد يضيفوا منتجاتهم للمراجعة." /> : <div className="card-grid">{products.map((product) => <article className="provider-card surface" key={product.id}><div className="flex items-start justify-between gap-2"><span className="category-icon"><ShoppingBasket /></span><span className="text-xs text-muted-foreground">{product.stock > 0 ? `متاح ${product.stock}` : "غير متاح"}</span></div><div><p className="eyebrow">{providerNames.get(product.provider_id) ?? "محل محلي"}</p><h3>{product.name}</h3></div><p>{product.description || "منتج محلي من محل معتمد."}</p><div className="mt-auto flex items-center justify-between gap-3"><strong className="text-lg text-primary">{product.price} جنيه</strong><Button size="sm" disabled={product.stock <= 0} onClick={() => add(product)}><Plus />أضف</Button></div></article>)}</div>}</div>
      <aside className="surface surface-padded lg:sticky lg:top-40"><div className="mb-4 flex items-center gap-2"><ShoppingCart className="text-primary" /><h2 className="m-0 text-lg">سلتك</h2><span className="rounded-full bg-secondary px-2 text-sm">{cart.reduce((sum, line) => sum + line.quantity, 0)}</span></div>{cart.length === 0 ? <p className="leading-7 text-muted-foreground">السلة فاضية. دوس «أضف» على أي منتج متاح.</p> : <><div className="list-stack">{cart.map((line) => <div key={line.product.id} className="border-b pb-3"><div className="flex justify-between gap-2"><strong>{line.product.name}</strong><button onClick={() => quantity(line.product.id, -line.quantity)} aria-label="حذف"><Trash2 className="size-4 text-destructive" /></button></div><div className="mt-2 flex items-center justify-between"><div className="flex items-center gap-2"><Button type="button" size="icon" variant="outline" onClick={() => quantity(line.product.id, -1)}><Minus /></Button><span>{line.quantity}</span><Button type="button" size="icon" variant="outline" onClick={() => quantity(line.product.id, 1)}><Plus /></Button></div><strong>{Number(line.product.price) * line.quantity} ج</strong></div></div>)}</div><div className="my-4 flex justify-between text-lg"><strong>الإجمالي</strong><strong>{total} جنيه</strong></div><Dialog open={open} onOpenChange={setOpen}><DialogTrigger asChild><Button className="w-full" size="lg">إتمام طلب التوصيل</Button></DialogTrigger><DialogContent><DialogHeader><DialogTitle>بيانات التوصيل</DialogTitle><DialogDescription>الإجمالي {total} جنيه، نقدًا للمحل أو المندوب.</DialogDescription></DialogHeader><AuthRequired><CheckoutForm cart={cart} total={total} onDone={() => { setCart([]); setOpen(false); }} /></AuthRequired></DialogContent></Dialog></>}<CashNote /></aside>
    </div>
  </div>;
}

function CheckoutForm({ cart, total, onDone }: { cart: CartLine[]; total: number; onDone: () => void }) {
  const { user } = useAuth(); const { area } = useSettings(); const navigate = useNavigate(); const [phone, setPhone] = useState(""); const [address, setAddress] = useState(""); const [notes, setNotes] = useState(""); const [error, setError] = useState<unknown>(null); const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent) { event.preventDefault(); if (!user || !cart[0]) return; setBusy(true); const { error } = await supabase.from("requests").insert({ requester_id: user.id, provider_id: cart[0].product.provider_id, category: "shopping", subtype: "طلب توصيل محلي", area, contact_phone: phone, address, total, details: { notes, items: cart.map((line) => ({ product_id: line.product.id, name: line.product.name, price: Number(line.product.price), quantity: line.quantity })) } }); setBusy(false); if (error) { setError(error); return; } toast.success("طلب التوصيل اتسجل"); onDone(); await navigate({ to: "/account", search: { tab: "requests" } }); }
  return <form onSubmit={submit} className="grid gap-4"><Field label="رقم الهاتف"><Input required inputMode="tel" dir="ltr" value={phone} onChange={(event) => setPhone(event.target.value)} /></Field><Field label="عنوان التوصيل بالتفصيل"><Textarea required value={address} onChange={(event) => setAddress(event.target.value)} placeholder="الشارع، رقم العقار، الدور وعلامة مميزة" /></Field><Field label="ملاحظات (اختياري)"><Input value={notes} onChange={(event) => setNotes(event.target.value)} /></Field><ErrorText error={error} /><Button disabled={busy} type="submit">{busy ? "جارٍ إرسال الطلب…" : `تأكيد الطلب — ${total} جنيه نقدًا`}</Button></form>;
}
