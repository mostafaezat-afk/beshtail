import { lazy, Suspense, useEffect, useRef, useState, type FormEvent } from "react";
import { ClientOnly, createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { BellRing, CheckCheck, Crosshair, MapPin, Navigation, ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/components/auth-provider";
import { useSettings } from "@/components/settings-provider";
import { AREA_COORDS, AREAS, REPORT_TYPES, type Area } from "@/lib/constants";
import { getCurrentPosition, type Coordinates } from "@/lib/geo";
import { haversineMeters } from "@/lib/fare";
import { AuthRequired, EmptyState, ErrorText, Field, LoadingState, PageHeader, StatusBadge } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

const ReportsMap = lazy(() => import("@/components/reports-map"));
type AlertLevel = "near" | "danger";

export const Route = createFileRoute("/reports")({
  head: () => ({ meta: [{ title: "بلاغات المنطقة على الخريطة | بشتيل" }, { name: "description", content: "بلاعة وحفرة ومطب وإضاءة وقمامة على OpenStreetMap، مع تأكيدات وتحذير GPS عند ٢٠ و١٠ أمتار." }, { property: "og:title", content: "بلاغات المنطقة | بشتيل" }, { property: "og:description", content: "حدد المشكلة على الخريطة وفعّل التحذير أثناء المشي أو القيادة." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: ReportsPage,
});

function ReportsPage() {
  const { area } = useSettings(); const queryClient = useQueryClient(); const { user } = useAuth();
  const [draftPoint, setDraftPoint] = useState<Coordinates | null>(null); const [warningEnabled, setWarningEnabled] = useState(false); const [alert, setAlert] = useState<{ level: AlertLevel; text: string } | null>(null); const [locationError, setLocationError] = useState(""); const audioRef = useRef<AudioContext | null>(null); const alertTimesRef = useRef(new Map<string, { level: AlertLevel; time: number }>());
  const { data: reports = [], isPending } = useQuery({ queryKey: ["reports", area], queryFn: async () => { const { data, error } = await supabase.from("reports").select("*").eq("moderation_status", "approved").eq("area", area).order("created_at", { ascending: false }).limit(100); if (error) throw error; return data; } });
  const reportsRef = useRef(reports); reportsRef.current = reports;

  useEffect(() => {
    if (!warningEnabled || !navigator.geolocation) return;
    const watchId = navigator.geolocation.watchPosition((position) => {
      const current = { lat: position.coords.latitude, lng: position.coords.longitude };
      let nearest: { id: string; type: string; distance: number } | null = null;
      for (const report of reportsRef.current.filter((item) => item.status === "active")) {
        const distance = haversineMeters(current, { lat: report.latitude, lng: report.longitude });
        if (distance <= 20 && (!nearest || distance < nearest.distance)) nearest = { id: report.id, type: report.report_type, distance };
      }
      if (!nearest) { setAlert(null); return; }
      const level: AlertLevel = nearest.distance <= 10 ? "danger" : "near";
      const text = level === "danger" ? `خطر قريب جدًا: ${nearest.type} على بعد ${Math.max(1, Math.round(nearest.distance))} أمتار` : `انتبه: ${nearest.type} على بعد ${Math.round(nearest.distance)} متر`;
      setAlert({ level, text });
      const previous = alertTimesRef.current.get(nearest.id); const now = Date.now();
      if (!previous || previous.level !== level || now - previous.time > 60000) {
        alertTimesRef.current.set(nearest.id, { level, time: now });
        navigator.vibrate?.(level === "danger" ? [300, 100, 300, 100, 500] : [200, 100, 200]);
        playTone(audioRef.current, level);
        if ("speechSynthesis" in window) { window.speechSynthesis.cancel(); const speech = new SpeechSynthesisUtterance(text); speech.lang = "ar-EG"; window.speechSynthesis.speak(speech); }
      }
    }, () => { setLocationError("تعذر تتبع الموقع. اسمح بالوصول للموقع وحاول تفعيل التحذير مرة أخرى."); setWarningEnabled(false); }, { enableHighAccuracy: true, maximumAge: 3000, timeout: 15000 });
    return () => { navigator.geolocation.clearWatch(watchId); if ("speechSynthesis" in window) window.speechSynthesis.cancel(); };
  }, [warningEnabled]);

  async function toggleWarning() {
    if (warningEnabled) { setWarningEnabled(false); setAlert(null); return; }
    setLocationError("");
    if (!navigator.geolocation) { setLocationError("المتصفح لا يدعم تتبع الموقع."); return; }
    try {
      const AudioConstructor = window.AudioContext;
      audioRef.current ??= new AudioConstructor();
      await audioRef.current.resume();
      await getCurrentPosition(); setWarningEnabled(true); toast.success("التحذير شغال طول ما الصفحة مفتوحة");
    } catch { setLocationError("محتاجين إذن الموقع والصوت لتشغيل التحذير أثناء الحركة."); }
  }
  async function confirm(reportId: string) {
    if (!user) { toast.info("سجّل دخولك لتأكيد أن المشكلة لسه موجودة"); return; }
    const { error } = await supabase.from("report_confirmations").insert({ report_id: reportId, user_id: user.id });
    if (error) { toast.error(error.code === "23505" ? "أنت أكدت البلاغ ده قبل كده" : error.message); return; }
    toast.success("شكرًا، تأكيدك مساعدة لأهل المنطقة"); await queryClient.invalidateQueries({ queryKey: ["reports"] });
  }
  return <div className="site-container page-section">
    {alert && <div className={`warning-overlay ${alert.level === "danger" ? "danger" : ""}`} role="alert"><strong>{alert.level === "danger" ? "⚠ خطر قريب جدًا" : "انتبه لمشكلة قريبة"}</strong><p>{alert.text}</p></div>}
    <PageHeader eyebrow="خريطة حية من أهل المنطقة" title="بلاغات المنطقة" description="دوس على الخريطة لتحديد مكان المشكلة، أو استخدم GPS. البلاغات الجديدة تظهر بعد الاعتماد، والتأكيدات توضح أنها «لسه موجودة»." action={<Button variant={warningEnabled ? "destructive" : "warning"} size="lg" onClick={toggleWarning}><BellRing />{warningEnabled ? "إيقاف التحذير" : "فعّل التحذير أثناء المشي/القيادة"}</Button>} />
    {warningEnabled && <div className="alert-banner mb-4"><Navigation className="ml-2 inline" />التتبع شغال طول ما الصفحة مفتوحة: تنبيه عند ٢٠ مترًا، وتحذير قوي عند ١٠ أمتار.</div>}{locationError && <p className="form-error">{locationError}</p>}
    <div className="map-wrap mb-6"><ClientOnly fallback={<LoadingState label="بنجهّز الخريطة…" />}><Suspense fallback={<LoadingState label="بنحمّل الخريطة…" />}><ReportsMap center={AREA_COORDS[area]} reports={reports} draftPoint={draftPoint} onPick={setDraftPoint} /></Suspense></ClientOnly></div>
    <div className="grid items-start gap-6 lg:grid-cols-[1fr_390px]"><section><h2 className="mb-4 text-xl">بلاغات {area}</h2>{isPending ? <LoadingState /> : reports.length === 0 ? <EmptyState title="مفيش بلاغات معتمدة على الخريطة" description="الخريطة فاضية حاليًا. أضف أول بلاغ حقيقي، وسيظهر للعامة بعد مراجعة المشرف." /> : <div className="list-stack">{reports.map((report) => <article className="request-card surface" key={report.id}><div className="request-card-head"><div><span className="eyebrow">هنا يوجد {report.report_type}</span><h3 className="mt-1">{report.street}</h3></div><StatusBadge status={report.status} /></div><p>{report.description || "بدون وصف إضافي."}</p><div className="provider-meta"><span>خطورة: {report.severity}</span><span><CheckCheck />{report.confirmations_count} تأكيد أنها لسه موجودة</span></div>{report.status === "active" && <Button size="sm" variant="outline" onClick={() => confirm(report.id)}><CheckCheck />لسه موجودة — أكّد</Button>}</article>)}</div>}</section>
      <div className="surface surface-padded"><h2 className="mb-4 text-xl">أضف بلاغًا على الخريطة</h2><AuthRequired><ReportForm point={draftPoint} setPoint={setDraftPoint} /></AuthRequired></div>
    </div>
  </div>;
}

function playTone(context: AudioContext | null, level: AlertLevel) {
  if (!context) return;
  const oscillator = context.createOscillator(); const gain = context.createGain(); oscillator.connect(gain); gain.connect(context.destination); oscillator.type = "square"; oscillator.frequency.value = level === "danger" ? 760 : 520; gain.gain.setValueAtTime(0.12, context.currentTime); gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + (level === "danger" ? 0.8 : 0.35)); oscillator.start(); oscillator.stop(context.currentTime + (level === "danger" ? 0.8 : 0.35));
}

function ReportForm({ point, setPoint }: { point: Coordinates | null; setPoint: (point: Coordinates) => void }) {
  const { user } = useAuth(); const { area: currentArea } = useSettings(); const queryClient = useQueryClient(); const [type, setType] = useState(REPORT_TYPES[0] ?? "أخرى"); const [description, setDescription] = useState(""); const [street, setStreet] = useState(""); const [severity, setSeverity] = useState("متوسطة"); const [area, setArea] = useState<Area>(currentArea); const [error, setError] = useState<unknown>(null); const [busy, setBusy] = useState(false);
  async function locate() { try { setPoint(await getCurrentPosition()); } catch (caught) { setError(caught); } }
  async function submit(event: FormEvent) { event.preventDefault(); if (!user) return; if (!point) { setError(new Error("حدد المكان بالضغط على الخريطة أو زر GPS.")); return; } setBusy(true); const { error } = await supabase.from("reports").insert({ reporter_id: user.id, report_type: type, description, street, area, latitude: point.lat, longitude: point.lng, severity, status: "active", moderation_status: "pending" }); setBusy(false); if (error) { setError(error); return; } toast.success("البلاغ قيد المراجعة ومخفي عن العامة"); setDescription(""); await queryClient.invalidateQueries({ queryKey: ["reports"] }); }
  return <form onSubmit={submit} className="grid gap-4"><Field label="نوع المشكلة"><select value={type} onChange={(event) => setType(event.target.value)}>{REPORT_TYPES.map((item) => <option key={item}>{item}</option>)}</select></Field><Field label="الشارع / العنوان الواضح"><Input required value={street} onChange={(event) => setStreet(event.target.value)} placeholder="مثال: شارع… بجوار…" /></Field><div className="form-grid"><Field label="الخطورة"><select value={severity} onChange={(event) => setSeverity(event.target.value)}><option>منخفضة</option><option>متوسطة</option><option>عالية</option></select></Field><Field label="المنطقة"><select value={area} onChange={(event) => setArea(event.target.value as Area)}>{AREAS.map((item) => <option key={item}>{item}</option>)}</select></Field></div><Button type="button" variant={point ? "secondary" : "outline"} onClick={locate}><Crosshair />{point ? `المكان: ${point.lat.toFixed(5)}، ${point.lng.toFixed(5)}` : "استخدم موقعي GPS"}</Button><p className="m-0 flex items-center gap-2 text-xs text-muted-foreground"><MapPin className="size-4" />يمكنك أيضًا النقر على الخريطة لوضع الدبوس.</p><Field label="وصف المشكلة"><Textarea value={description} onChange={(event) => setDescription(event.target.value)} /></Field><ErrorText error={error} /><Button type="submit" disabled={busy}><ShieldAlert />{busy ? "جارٍ الإرسال…" : "إرسال البلاغ للمراجعة"}</Button></form>;
}
