import { useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Crosshair, MapPin, Phone, ShieldAlert, TriangleAlert } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/components/auth-provider";
import { useSettings } from "@/components/settings-provider";
import { AREAS, type Area } from "@/lib/constants";
import { getCurrentPosition, type Coordinates } from "@/lib/geo";
import { AuthRequired, EmptyState, ErrorText, Field, LoadingState, PageHeader, StatusBadge } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

export const Route = createFileRoute("/emergency")({
  head: () => ({ meta: [{ title: "نجدة — بلاغات طارئة | بشتيل" }, { name: "description", content: "إرسال بلاغ طارئ بالوصف والخطورة والموقع واختيار إظهار الهاتف، مع مراجعة قبل الظهور العام." }, { property: "og:title", content: "نجدة | بشتيل" }, { property: "og:description", content: "بلاغ طارئ من أهل المنطقة بمراجعة المشرف." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: EmergencyPage,
});

function EmergencyPage() {
  const { area } = useSettings();
  const { data: emergencies = [], isPending } = useQuery({ queryKey: ["emergencies", area], queryFn: async () => { const { data, error } = await supabase.from("emergencies").select("id,description,severity,area,address,latitude,longitude,public_phone,status,created_at").in("status", ["approved", "resolved"]).eq("area", area).order("created_at", { ascending: false }).limit(30); if (error) throw error; return data; } });
  return <div className="site-container page-section"><PageHeader eyebrow="بلاغ مسؤول، مش بديل عن الجهات المختصة" title="نجدة" description="لو في خطر فوري اتصل بالإسعاف أو الشرطة أو المطافئ أولًا. البلاغ هنا يساعد المنطقة، ولا يظهر للعامة إلا بعد اعتماد المشرف." />
    <div className="alert-banner danger mb-6 flex items-center gap-3"><TriangleAlert /><p className="m-0">إسعاف: ١٢٣ • شرطة النجدة: ١٢٢ • المطافئ: ١٨٠</p></div>
    <div className="grid items-start gap-6 lg:grid-cols-2"><div className="surface surface-padded"><h2 className="mb-5 text-xl">إرسال بلاغ نجدة</h2><AuthRequired message="إرسال البلاغ محتاج حساب عشان المشرف يقدر يراجعه وتتابع حالته."><EmergencyForm /></AuthRequired></div><section><h2 className="mb-4 text-xl">بلاغات معتمدة في {area}</h2>{isPending ? <LoadingState /> : emergencies.length === 0 ? <EmptyState title="مفيش بلاغات نجدة معتمدة" description="أي بلاغ جديد هيفضل قيد المراجعة ومخفي، ولن يظهر هنا إلا بعد الاعتماد." /> : <div className="list-stack">{emergencies.map((item) => <article className="request-card surface" key={item.id}><div className="request-card-head"><div><StatusBadge status={item.status} /><h3 className="mt-2">{item.description}</h3></div><ShieldAlert className="text-destructive" /></div><div className="provider-meta"><span>خطورة: {item.severity}</span><span><MapPin />{item.address || item.area}</span></div>{item.public_phone && <Button variant="outline" size="sm" asChild><a href={`tel:${item.public_phone}`}><Phone />{item.public_phone}</a></Button>}</article>)}</div>}</section></div>
  </div>;
}

function EmergencyForm() {
  const { user } = useAuth(); const { area: currentArea } = useSettings(); const queryClient = useQueryClient();
  const [description, setDescription] = useState(""); const [severity, setSeverity] = useState("متوسطة"); const [area, setArea] = useState<Area>(currentArea); const [address, setAddress] = useState(""); const [phone, setPhone] = useState(""); const [showPhone, setShowPhone] = useState(false); const [point, setPoint] = useState<Coordinates | null>(null); const [error, setError] = useState<unknown>(null); const [busy, setBusy] = useState(false);
  async function locate() { try { setPoint(await getCurrentPosition()); } catch (caught) { setError(caught); } }
  async function submit(event: FormEvent) {
    event.preventDefault(); if (!user) return; setBusy(true); setError(null);
    const { data, error: insertError } = await supabase.from("emergencies").insert({ user_id: user.id, description, severity, area, address, latitude: point?.lat ?? null, longitude: point?.lng ?? null, public_phone: showPhone ? phone : null, status: "pending" }).select("id").single();
    if (!insertError && data) { const { error: contactError } = await supabase.from("emergency_contacts").insert({ emergency_id: data.id, user_id: user.id, phone, show_phone: showPhone }); if (contactError) { await supabase.from("emergencies").delete().eq("id", data.id); setError(contactError); setBusy(false); return; } }
    setBusy(false); if (insertError) { setError(insertError); return; }
    toast.success("بلاغك قيد المراجعة ومخفي عن العامة"); setDescription(""); setAddress(""); await queryClient.invalidateQueries({ queryKey: ["emergencies"] });
  }
  return <form onSubmit={submit} className="grid gap-4"><Field label="وصف الحالة"><Textarea required value={description} onChange={(event) => setDescription(event.target.value)} placeholder="اكتب ما يحدث بوضوح وبدون مبالغة" /></Field><div className="form-grid"><Field label="درجة الخطورة"><select value={severity} onChange={(event) => setSeverity(event.target.value)}><option>منخفضة</option><option>متوسطة</option><option>عالية</option><option>حرجة</option></select></Field><Field label="المنطقة"><select value={area} onChange={(event) => setArea(event.target.value as Area)}>{AREAS.map((item) => <option key={item}>{item}</option>)}</select></Field></div><Field label="العنوان أو أقرب علامة"><Input value={address} onChange={(event) => setAddress(event.target.value)} /></Field><Button type="button" variant="outline" onClick={locate}><Crosshair />{point ? `تم تحديد GPS (${point.lat.toFixed(4)}، ${point.lng.toFixed(4)})` : "إرفاق موقعي GPS"}</Button><Field label="هاتف للتواصل"><Input required inputMode="tel" dir="ltr" value={phone} onChange={(event) => setPhone(event.target.value)} /></Field><label className="flex items-start gap-3 rounded-lg bg-muted p-3 text-sm"><input type="checkbox" className="mt-1 size-5" checked={showPhone} onChange={(event) => setShowPhone(event.target.checked)} /><span>إظهار رقم هاتفي للعامة بعد اعتماد البلاغ. لو لم تختاره يبقى الرقم خاصًا بك وبالمشرف.</span></label><ErrorText error={error} /><Button variant="destructive" size="lg" disabled={busy} type="submit">{busy ? "جارٍ الإرسال…" : "إرسال قيد المراجعة"}</Button></form>;
}
