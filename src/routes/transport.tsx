import { useState, type FormEvent } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { CarFront, Crosshair, MapPin, Navigation, Phone } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/components/auth-provider";
import { useSettings } from "@/components/settings-provider";
import { getCurrentPosition, type Coordinates } from "@/lib/geo";
import { VEHICLE_TYPES } from "@/lib/constants";
import { AuthRequired, CashNote, EmptyState, ErrorText, Field, PageHeader } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

export const Route = createFileRoute("/transport")({
  head: () => ({ meta: [{ title: "مواصلات ورحلات المنطقة | بشتيل" }, { name: "description", content: "اطلب توك توك أو تروسيكل أو موتوسيكل أو عربية أو نصف نقل، وحدد الركوب والوجهة بالنص أو GPS." }, { property: "og:title", content: "مواصلات بشتيل والمنطقة" }, { property: "og:description", content: "طلب رحلة حقيقي مع متابعة القبول والإنهاء." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: TransportPage,
});

function TransportPage() {
  const { area } = useSettings();
  const { data: drivers = [] } = useQuery({ queryKey: ["drivers", area], queryFn: async () => { const { data, error } = await supabase.from("providers").select("*").eq("category", "transport").eq("status", "approved").eq("area", area).order("created_at", { ascending: false }).limit(30); if (error) throw error; return data; } });
  return <div className="site-container page-section"><PageHeader eyebrow="من الباب للباب" title="مواصلات المنطقة" description="اختار المركبة واكتب مكان الركوب والوجهة أو استخدم GPS. تقدر تطلب سائق معين أو تبعت الطلب لكل السائقين المعتمدين." />
    <div className="grid items-start gap-6 lg:grid-cols-[1.35fr_.65fr]"><div className="surface surface-padded"><AuthRequired message="طلب الرحلة ومتابعة حالته محتاجين حساب. تصفح السائقين المعتمدين متاح بدون دخول."><RideForm drivers={drivers} /></AuthRequired></div>
      <aside><h2 className="mb-4 text-lg">سائقون معتمدون في {area}</h2>{drivers.length === 0 ? <EmptyState title="لسه مفيش سائقين معتمدين" description="طلبك يتسجل، وأول سائق معتمد متاح في القسم يقدر يراجع الطلبات العامة من حسابه." /> : <div className="list-stack">{drivers.map((driver) => <div className="surface p-4" key={driver.id}><div className="flex items-start gap-3"><span className="category-icon"><CarFront /></span><div className="min-w-0 flex-1"><strong>{driver.name}</strong><p className="m-0 text-sm text-muted-foreground">{driver.vehicle_type} • {driver.service}</p></div><Button size="icon" variant="outline" asChild><a href={`tel:${driver.phone}`} aria-label={`اتصل بـ ${driver.name}`}><Phone /></a></Button></div></div>)}</div>}</aside>
    </div>
  </div>;
}

function RideForm({ drivers }: { drivers: { id: string; name: string; vehicle_type: string | null }[] }) {
  const { user } = useAuth(); const { area } = useSettings(); const navigate = useNavigate();
  const [vehicle, setVehicle] = useState(VEHICLE_TYPES[0] ?? "توك توك"); const [providerId, setProviderId] = useState(""); const [pickup, setPickup] = useState(""); const [destination, setDestination] = useState(""); const [pickupPoint, setPickupPoint] = useState<Coordinates | null>(null); const [destinationPoint, setDestinationPoint] = useState<Coordinates | null>(null); const [phone, setPhone] = useState(""); const [notes, setNotes] = useState(""); const [error, setError] = useState<unknown>(null); const [busy, setBusy] = useState(false);
  const matching = drivers.filter((driver) => !vehicle || driver.vehicle_type === vehicle);
  async function locate(kind: "pickup" | "destination") { try { const point = await getCurrentPosition(); if (kind === "pickup") { setPickupPoint(point); if (!pickup) setPickup(`موقع GPS: ${point.lat.toFixed(5)}، ${point.lng.toFixed(5)}`); } else { setDestinationPoint(point); if (!destination) setDestination(`موقع GPS: ${point.lat.toFixed(5)}، ${point.lng.toFixed(5)}`); } } catch (caught) { setError(caught); } }
  async function submit(event: FormEvent) {
    event.preventDefault(); if (!user) return; if (!pickup.trim() || !destination.trim()) { setError(new Error("اكتب مكان الركوب والوجهة.")); return; }
    setBusy(true); setError(null);
    const { error } = await supabase.from("requests").insert({ requester_id: user.id, provider_id: providerId || null, category: "transport", subtype: vehicle, area, contact_phone: phone, address: pickup, pickup, destination, pickup_lat: pickupPoint?.lat ?? null, pickup_lng: pickupPoint?.lng ?? null, destination_lat: destinationPoint?.lat ?? null, destination_lng: destinationPoint?.lng ?? null, details: { notes } });
    setBusy(false); if (error) { setError(error); return; } toast.success("طلب الرحلة اتسجل"); await navigate({ to: "/account", search: { tab: "requests" } });
  }
  return <form onSubmit={submit} className="grid gap-5"><div><h2 className="mb-1 text-xl">اطلب رحلة</h2><p className="m-0 text-sm text-muted-foreground">السائق يقبل أو يرفض، وتتابع كل تحديث من حسابي.</p></div><div className="form-grid"><Field label="نوع المركبة"><select value={vehicle} onChange={(event) => { setVehicle(event.target.value); setProviderId(""); }}>{VEHICLE_TYPES.map((item) => <option key={item}>{item}</option>)}</select></Field><Field label="اختار سائقًا (اختياري)"><select value={providerId} onChange={(event) => setProviderId(event.target.value)}><option value="">كل السائقين المتاحين</option>{matching.map((driver) => <option key={driver.id} value={driver.id}>{driver.name}</option>)}</select></Field>
    <Field label="مكان الركوب"><div className="flex gap-2"><Input required value={pickup} onChange={(event) => setPickup(event.target.value)} placeholder="الشارع أو علامة مميزة" /><Button type="button" size="icon" variant="outline" onClick={() => locate("pickup")} aria-label="حدد مكان الركوب GPS"><Crosshair /></Button></div></Field>
    <Field label="الوجهة"><div className="flex gap-2"><Input required value={destination} onChange={(event) => setDestination(event.target.value)} placeholder="رايح فين؟" /><Button type="button" size="icon" variant="outline" onClick={() => locate("destination")} aria-label="حدد الوجهة GPS"><Navigation /></Button></div></Field>
    <Field label="رقم هاتفك"><Input required inputMode="tel" dir="ltr" value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="01xxxxxxxxx" /></Field><Field label="ملاحظات للسائق"><Textarea value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="عدد الركاب أو أي تفاصيل" /></Field></div><div className="flex gap-2 text-xs text-muted-foreground"><MapPin className="size-4" />موقعك لا يُرسل إلا بعد ضغط زر GPS وإرسال الطلب.</div><CashNote /><ErrorText error={error} /><Button type="submit" size="lg" disabled={busy}>{busy ? "جارٍ إرسال الطلب…" : "تأكيد طلب الرحلة"}</Button></form>;
}
