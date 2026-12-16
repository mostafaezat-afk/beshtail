import { useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { CalendarClock, Heart, MapPin, Phone, Star } from "lucide-react";
import { toast } from "sonner";
import type { Database } from "@/integrations/supabase/types";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/components/auth-provider";
import { useSettings } from "@/components/settings-provider";
import { AuthRequired, CashNote, ErrorText, Field } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { CATEGORY_MAP } from "@/lib/constants";

type Provider = Database["public"]["Tables"]["providers"]["Row"];

export function ProviderCard({ provider, favorite = false }: { provider: Provider; favorite?: boolean }) {
  const [open, setOpen] = useState(false);
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const category = CATEGORY_MAP[provider.category];
  async function toggleFavorite() {
    if (!user) { toast.info("سجّل دخولك عشان تحفظ المفضلة"); return; }
    const { error } = favorite ? await supabase.from("favorites").delete().eq("provider_id", provider.id).eq("user_id", user.id) : await supabase.from("favorites").insert({ provider_id: provider.id, user_id: user.id });
    if (error) { toast.error(error.message); return; }
    await queryClient.invalidateQueries({ queryKey: ["favorites"] });
    toast.success(favorite ? "اتشال من المفضلة" : "اتحفظ في المفضلة");
  }
  return <article className="provider-card surface">
    <div className="provider-card-head"><div><span className="eyebrow">{provider.role_label}</span><h3>{provider.name}</h3></div><button className="icon-button" onClick={toggleFavorite} aria-label={favorite ? "إزالة من المفضلة" : "إضافة للمفضلة"}><Heart className={favorite ? "fill-primary text-primary" : ""} /></button></div>
    <p><strong className="text-foreground">{provider.service}</strong>{provider.description ? ` — ${provider.description}` : ""}</p>
    <div className="provider-meta"><span><MapPin />{provider.area}</span>{provider.schedule && <span><CalendarClock />{provider.schedule}</span>}{provider.price > 0 && <span><Star />يبدأ من {provider.price} جنيه</span>}</div>
    <div className="provider-actions"><Dialog open={open} onOpenChange={setOpen}><DialogTrigger asChild><Button>{category?.action ?? "اطلب الخدمة"}</Button></DialogTrigger><DialogContent className="max-h-[92dvh] overflow-y-auto"><DialogHeader><DialogTitle>{category?.action ?? "طلب خدمة"} — {provider.name}</DialogTitle><DialogDescription>الطلب هيتسجل ويظهر لك ولمقدم الخدمة في «حسابي».</DialogDescription></DialogHeader><AuthRequired><ServiceRequestForm provider={provider} onDone={() => setOpen(false)} /></AuthRequired></DialogContent></Dialog>
      <Button variant="outline" asChild><a href={`tel:${provider.phone}`}><Phone />اتصال</a></Button></div>
  </article>;
}

function ServiceRequestForm({ provider, onDone }: { provider: Provider; onDone: () => void }) {
  const { user } = useAuth();
  const { area } = useSettings();
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [date, setDate] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent) {
    event.preventDefault(); if (!user) return; setBusy(true); setError(null);
    const { error } = await supabase.from("requests").insert({ requester_id: user.id, provider_id: provider.id, category: provider.category, subtype: provider.service, area: provider.area || area, contact_phone: phone, address, scheduled_at: date ? new Date(date).toISOString() : null, details: { notes } });
    setBusy(false); if (error) { setError(error); return; }
    toast.success("اتسجل طلبك وهيظهر في حسابي"); onDone();
  }
  return <form onSubmit={submit} className="grid gap-4"><Field label="رقم الهاتف"><Input required value={phone} onChange={(event) => setPhone(event.target.value)} inputMode="tel" dir="ltr" placeholder="01xxxxxxxxx" /></Field><Field label="العنوان أو مكان الخدمة"><Input required value={address} onChange={(event) => setAddress(event.target.value)} /></Field><Field label="اليوم والوقت (اختياري)"><Input type="datetime-local" value={date} onChange={(event) => setDate(event.target.value)} /></Field><Field label="تفاصيل إضافية"><Textarea value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="اكتب أي تفاصيل تساعد مقدم الخدمة" /></Field><CashNote /><ErrorText error={error} /><Button disabled={busy} type="submit">{busy ? "جارٍ إرسال الطلب…" : "تأكيد الطلب"}</Button></form>;
}
