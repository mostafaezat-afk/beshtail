import { useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { BadgeCheck, Crosshair, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/components/auth-provider";
import { useSettings } from "@/components/settings-provider";
import { AREAS, CATEGORIES, ROLE_LABELS, VEHICLE_TYPES, type Area } from "@/lib/constants";
import { getCurrentPosition, type Coordinates } from "@/lib/geo";
import { AuthRequired, ErrorText, Field, PageHeader } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

export const Route = createFileRoute("/join")({
  head: () => ({ meta: [{ title: "سجّل خدمتك في بشتيل" }, { name: "description", content: "سجّل كسائق أو طبيب أو مدرس أو صنايعي أو صاحب محل أو مندوب توصيل. تظهر خدمتك بعد اعتماد المشرف." }, { property: "og:title", content: "قدّم خدمتك لأهل منطقتك | بشتيل" }, { property: "og:description", content: "تسجيل مقدم خدمة بمراجعة قبل النشر." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: JoinPage,
});

const ROLE_BY_CATEGORY: Record<string, string> = { transport: "driver", medical: "doctor", education: "teacher", shopping: "shop_owner", crafts: "craftsman" };

function JoinPage() {
  return <div className="site-container page-section"><PageHeader eyebrow="اشتغل من مكانك" title="سجّل خدمتك لأهل المنطقة" description="املأ بياناتك بصدق. التسجيل هيكون «قيد المراجعة» ومخفي عن الزوار لحد ما المشرف يعتمدُه." /><AuthRequired message="التسجيل كمقدم خدمة محتاج حساب عشان تتابع حالة خدمتك والطلبات الموجهة لك."><JoinForm /></AuthRequired></div>;
}

function JoinForm() {
  const { user } = useAuth(); const { area: selectedArea } = useSettings();
  const [category, setCategory] = useState("crafts"); const [name, setName] = useState(""); const [service, setService] = useState(""); const [description, setDescription] = useState(""); const [area, setArea] = useState<Area>(selectedArea); const [price, setPrice] = useState("0"); const [schedule, setSchedule] = useState(""); const [phone, setPhone] = useState(""); const [address, setAddress] = useState(""); const [vehicle, setVehicle] = useState(VEHICLE_TYPES[0]); const [point, setPoint] = useState<Coordinates | null>(null); const [error, setError] = useState<unknown>(null); const [busy, setBusy] = useState(false);
  const role = ROLE_BY_CATEGORY[category] ?? (category === "shopping" ? "shop_owner" : "user");
  async function locate() { try { setPoint(await getCurrentPosition()); toast.success("اتحفظ موقع الخدمة"); } catch (caught) { setError(caught); } }
  async function submit(event: FormEvent) {
    event.preventDefault(); if (!user) return; setBusy(true); setError(null);
    const { error: providerError } = await supabase.from("providers").insert({ owner_id: user.id, category, name, role_label: ROLE_LABELS[role] ?? "مقدم خدمة", service, description, area, price: Number(price) || 0, schedule, phone, address, latitude: point?.lat ?? null, longitude: point?.lng ?? null, vehicle_type: category === "transport" ? (vehicle ?? null) : null, status: "pending" });
    if (!providerError && role !== "user") await supabase.from("user_roles").insert({ user_id: user.id, role: role as "driver" }).then(({ error }) => { if (error && error.code !== "23505") throw error; });
    setBusy(false); if (providerError) { setError(providerError); return; }
    toast.success("خدمتك اتسجلت قيد المراجعة"); setName(""); setService(""); setDescription("");
  }
  return <form onSubmit={submit} className="surface surface-padded"><div className="mb-5 flex gap-3 rounded-lg bg-secondary p-4 text-sm leading-7"><ShieldCheck className="shrink-0 text-primary" /><p className="m-0">صلاحية مقدم الخدمة بتتضاف لحسابك بدون التأثير على باقي أدوارك. لا يمكن اختيار أو الحصول على دور مشرف من هذه الصفحة.</p></div><div className="form-grid">
    <Field label="القسم"><select value={category} onChange={(event) => setCategory(event.target.value)}>{CATEGORIES.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}</select></Field>
    <Field label="الاسم الظاهر للناس"><Input required value={name} onChange={(event) => setName(event.target.value)} placeholder="اسمك أو اسم النشاط" /></Field>
    <Field label="الخدمة المقدمة"><Input required value={service} onChange={(event) => setService(event.target.value)} placeholder="مثال: صيانة كهرباء منازل" /></Field>
    <Field label="المنطقة"><select value={area} onChange={(event) => setArea(event.target.value as Area)}>{AREAS.map((item) => <option key={item}>{item}</option>)}</select></Field>
    {category === "transport" && <Field label="نوع المركبة"><select value={vehicle} onChange={(event) => setVehicle(event.target.value)}>{VEHICLE_TYPES.map((item) => <option key={item}>{item}</option>)}</select></Field>}
    <Field label="السعر المبدئي بالجنيه"><Input type="number" min="0" step="0.5" value={price} onChange={(event) => setPrice(event.target.value)} /></Field>
    <Field label="المواعيد"><Input value={schedule} onChange={(event) => setSchedule(event.target.value)} placeholder="مثال: يوميًا من ١٠ ص لـ ١٠ م" /></Field>
    <Field label="الهاتف"><Input required inputMode="tel" dir="ltr" value={phone} onChange={(event) => setPhone(event.target.value)} /></Field>
    <Field label="العنوان"><Input value={address} onChange={(event) => setAddress(event.target.value)} /></Field>
    <div className="flex items-end"><Button type="button" variant="outline" onClick={locate}><Crosshair />{point ? "تم تحديد الموقع" : "حدد موقعي GPS"}</Button></div>
    <div className="form-field-full"><Field label="وصف الخبرة أو الخدمة"><Textarea value={description} onChange={(event) => setDescription(event.target.value)} /></Field></div>
  </div><ErrorText error={error} /><div className="mt-5 flex items-center gap-3"><Button type="submit" size="lg" disabled={busy}><BadgeCheck />{busy ? "جارٍ الإرسال…" : "إرسال للمراجعة"}</Button><span className="text-xs text-muted-foreground">الحالة الأولى: قيد المراجعة</span></div></form>;
}
