import { useEffect, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Copy, Flag, Gauge, MapPin, Pause, Play, RotateCcw, Share2, Timer, X } from "lucide-react";
import { toast } from "sonner";
import { calculateFare, DEFAULT_FARE_SETTINGS, formatDuration, haversineMeters, type Demand, type FareSettings } from "@/lib/fare";
import { formatCoordinates, type Coordinates } from "@/lib/geo";
import { ErrorText, Field, PageHeader } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/fare")({
  head: () => ({ meta: [{ title: "حاسبة أجرة التوك توك | بشتيل" }, { name: "description", content: "رحلة حية بالـGPS تحسب المسافة والوقت والأجرة بنموذج ديدي والتقريب لأقرب 5 جنيهات." }, { property: "og:title", content: "حاسبة أجرة التوك توك — بشتيل" }, { property: "og:description", content: "ابدأ الرحلة وانهِها، والأجرة تتحسب تلقائيًا." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: FarePage,
});

type Phase = "idle" | "running" | "paused" | "finished";
const SETTINGS_KEY = "beshtail-fare-settings";

function loadSettings(): FareSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw) return { ...DEFAULT_FARE_SETTINGS, ...(JSON.parse(raw) as Partial<FareSettings>) };
  } catch { /* ignore */ }
  return DEFAULT_FARE_SETTINGS;
}

function FarePage() {
  const [settings, setSettings] = useState<FareSettings>(DEFAULT_FARE_SETTINGS);
  const [demand, setDemand] = useState<Demand>("normal");
  const [extras, setExtras] = useState({ waiting: 0, stops: 0, passengers: 0 });
  const [phase, setPhase] = useState<Phase>("idle");
  const [startPoint, setStartPoint] = useState<Coordinates | null>(null);
  const [endPoint, setEndPoint] = useState<Coordinates | null>(null);
  const [current, setCurrent] = useState<Coordinates | null>(null);
  const [distanceMeters, setDistanceMeters] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [speedKmh, setSpeedKmh] = useState(0);
  const [error, setError] = useState<unknown>(null);
  const watchId = useRef<number | null>(null);
  const lastPoint = useRef<Coordinates | null>(null);
  const startedAt = useRef(0);
  const accumulated = useRef(0);
  const phaseRef = useRef<Phase>("idle");
  phaseRef.current = phase;

  useEffect(() => { setSettings(loadSettings()); }, []);
  useEffect(() => {
    if (phase !== "running") return;
    const timer = setInterval(() => setElapsedSeconds(accumulated.current + (Date.now() - startedAt.current) / 1000), 500);
    return () => clearInterval(timer);
  }, [phase]);
  useEffect(() => () => { if (watchId.current != null) navigator.geolocation?.clearWatch(watchId.current); }, []);

  const fare = calculateFare({ distanceKm: distanceMeters / 1000, durationMinutes: elapsedSeconds / 60, settings, demand, extras });

  function onPosition(position: GeolocationPosition) {
    const point: Coordinates = { lat: position.coords.latitude, lng: position.coords.longitude, accuracy: position.coords.accuracy };
    setCurrent(point);
    if (position.coords.speed != null && position.coords.speed >= 0) setSpeedKmh(position.coords.speed * 3.6);
    if (phaseRef.current !== "running") { lastPoint.current = point; return; }
    const last = lastPoint.current;
    if (!last) { lastPoint.current = point; return; }
    const segment = haversineMeters(last, point);
    // Filter GPS jitter and impossible jumps: only count real movement.
    if (segment >= 5 && segment <= 500 && (point.accuracy ?? 999) <= 60) {
      setDistanceMeters((value) => value + segment);
      lastPoint.current = point;
    } else if (segment > 500) {
      lastPoint.current = point;
    }
  }

  function startWatch() {
    if (!navigator.geolocation) { setError(new Error("المتصفح لا يدعم تحديد الموقع.")); return false; }
    watchId.current = navigator.geolocation.watchPosition(onPosition, () => setError(new Error("لم نتمكن من تحديد موقعك. اسمح بالوصول للموقع وحاول تاني.")), { enableHighAccuracy: true, timeout: 15000, maximumAge: 2000 });
    return true;
  }

  function startTrip() {
    setError(null); setDistanceMeters(0); setElapsedSeconds(0); accumulated.current = 0; lastPoint.current = null; setEndPoint(null);
    if (!navigator.geolocation) { setError(new Error("المتصفح لا يدعم تحديد الموقع.")); return; }
    navigator.geolocation.getCurrentPosition((position) => {
      const point: Coordinates = { lat: position.coords.latitude, lng: position.coords.longitude, accuracy: position.coords.accuracy };
      setStartPoint(point); setCurrent(point); lastPoint.current = point;
      startedAt.current = Date.now(); setPhase("running"); startWatch();
      toast.success("بدأت الرحلة — خليك فاتح الصفحة أثناء المشوار");
    }, () => setError(new Error("لم نتمكن من تحديد موقع البداية. اسمح بالوصول للموقع وحاول تاني.")), { enableHighAccuracy: true, timeout: 15000 });
  }

  function pauseTrip() { accumulated.current += (Date.now() - startedAt.current) / 1000; setElapsedSeconds(accumulated.current); setPhase("paused"); }
  function resumeTrip() { startedAt.current = Date.now(); lastPoint.current = current; setPhase("running"); }

  function endTrip() {
    if (phase === "running") accumulated.current += (Date.now() - startedAt.current) / 1000;
    setElapsedSeconds(accumulated.current);
    if (watchId.current != null) { navigator.geolocation.clearWatch(watchId.current); watchId.current = null; }
    navigator.geolocation?.getCurrentPosition((position) => setEndPoint({ lat: position.coords.latitude, lng: position.coords.longitude, accuracy: position.coords.accuracy }), () => setEndPoint(current), { enableHighAccuracy: true, timeout: 10000 });
    setPhase("finished");
  }

  function cancelTrip() {
    if (watchId.current != null) { navigator.geolocation.clearWatch(watchId.current); watchId.current = null; }
    setPhase("idle"); setDistanceMeters(0); setElapsedSeconds(0); accumulated.current = 0; setStartPoint(null); setEndPoint(null); setCurrent(null);
  }

  function updateSettings(next: FareSettings) { setSettings(next); try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(next)); } catch { /* ignore */ } }

  const summary = `رحلة توك توك — بشتيل\nالمسافة: ${(distanceMeters / 1000).toFixed(2)} كم\nالوقت: ${formatDuration(elapsedSeconds)}\nالأجرة قبل التقريب: ${fare.beforeRounding.toFixed(2)} جنيه\nالأجرة النهائية (تقريب لأقرب 5): ${fare.rounded} جنيه`;

  return <div className="site-container page-section">
    <PageHeader eyebrow="رحلة حية بالـGPS" title="حاسبة أجرة التوك توك" description="دوس «ابدأ الرحلة» عند الركوب و«نهاية الرحلة» عند الوصول، والمسافة والوقت والأجرة يتحسبوا تلقائيًا بنموذج ديدي والتقريب لأقرب 5 جنيهات. خلي الصفحة مفتوحة أثناء المشوار." />
    <div className="grid items-start gap-6 lg:grid-cols-[1.2fr_.8fr]">
      <section className="surface surface-padded grid gap-5">
        <div className="grid grid-cols-2 gap-3 text-center md:grid-cols-4">
          <div className="soft-panel p-3"><Gauge className="mx-auto mb-1" /><strong className="block text-xl">{(distanceMeters / 1000).toFixed(2)} كم</strong><span className="text-xs text-muted-foreground">المسافة الفعلية</span></div>
          <div className="soft-panel p-3"><Timer className="mx-auto mb-1" /><strong className="block text-xl" dir="ltr">{formatDuration(elapsedSeconds)}</strong><span className="text-xs text-muted-foreground">وقت الرحلة</span></div>
          <div className="soft-panel p-3"><MapPin className="mx-auto mb-1" /><strong className="block text-xl">{speedKmh.toFixed(0)} كم/س</strong><span className="text-xs text-muted-foreground">السرعة الحالية</span></div>
          <div className="soft-panel p-3"><Flag className="mx-auto mb-1" /><strong className="block text-xl">{fare.rounded} جنيه</strong><span className="text-xs text-muted-foreground">الأجرة الحالية</span></div>
        </div>
        <div className="grid gap-1 text-sm text-muted-foreground">
          {startPoint && <p className="m-0">نقطة البداية: {formatCoordinates(startPoint)}</p>}
          {current && phase !== "finished" && <p className="m-0">الموقع الحالي: {formatCoordinates(current)}{current.accuracy ? ` • دقة GPS حوالي ${Math.round(current.accuracy)} متر` : ""}</p>}
          {endPoint && phase === "finished" && <p className="m-0">نقطة النهاية: {formatCoordinates(endPoint)}</p>}
        </div>
        <ErrorText error={error} />
        {phase === "idle" && <Button size="lg" className="min-h-16 text-xl" onClick={startTrip}><Play /> ابدأ الرحلة</Button>}
        {(phase === "running" || phase === "paused") && <div className="grid gap-3">
          <Button size="lg" className="min-h-16 text-xl" onClick={endTrip}><Flag /> نهاية الرحلة</Button>
          <div className="flex gap-3">
            {phase === "running" ? <Button variant="outline" className="flex-1" onClick={pauseTrip}><Pause /> إيقاف مؤقت</Button> : <Button variant="outline" className="flex-1" onClick={resumeTrip}><Play /> استكمال</Button>}
            <Button variant="outline" className="flex-1" onClick={cancelTrip}><X /> إلغاء الرحلة</Button>
          </div>
        </div>}
        {phase === "finished" && <div className="grid gap-3">
          <div className="soft-panel p-4 grid gap-1">
            <strong className="text-lg">ملخص الرحلة</strong>
            <span>المسافة: {(distanceMeters / 1000).toFixed(2)} كم • الوقت: {formatDuration(elapsedSeconds)}</span>
            <span>الأساسية والمسافة والوقت: {fare.baseCost.toFixed(2)} جنيه{demand !== "normal" ? ` • بعد عامل الطلب: ${fare.demandAdjusted.toFixed(2)} جنيه` : ""}</span>
            {fare.extrasTotal > 0 && <span>إضافات منفصلة: {fare.extrasTotal.toFixed(2)} جنيه</span>}
            {fare.minimumApplied && <span>اتطبق الحد الأدنى {settings.minimum} جنيه</span>}
            <span>قبل التقريب: {fare.beforeRounding.toFixed(2)} جنيه</span>
            <strong className="text-2xl">الأجرة النهائية: {fare.rounded} جنيه</strong>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button onClick={() => { void navigator.clipboard?.writeText(summary); toast.success("اتنسخ الملخص"); }}><Copy /> نسخ الملخص</Button>
            <Button variant="outline" onClick={() => { if (navigator.share) void navigator.share({ text: summary }); else { void navigator.clipboard?.writeText(summary); toast.success("اتنسخ الملخص"); } }}><Share2 /> مشاركة</Button>
            <Button variant="outline" onClick={cancelTrip}><RotateCcw /> رحلة جديدة</Button>
          </div>
        </div>}
      </section>
      <aside className="surface surface-padded grid gap-4">
        <h2 className="m-0 text-lg">إعدادات الأجرة</h2>
        <div className="form-grid">
          <Field label="الأجرة الأساسية (جنيه)"><Input type="number" min="0" step="0.5" value={settings.base} onChange={(e) => updateSettings({ ...settings, base: Number(e.target.value) || 0 })} /></Field>
          <Field label="سعر الكيلو (جنيه)"><Input type="number" min="0" step="0.5" value={settings.perKm} onChange={(e) => updateSettings({ ...settings, perKm: Number(e.target.value) || 0 })} /></Field>
          <Field label="سعر الدقيقة (جنيه)"><Input type="number" min="0" step="0.1" value={settings.perMinute} onChange={(e) => updateSettings({ ...settings, perMinute: Number(e.target.value) || 0 })} /></Field>
          <Field label="الحد الأدنى (جنيه)"><Input type="number" min="0" step="1" value={settings.minimum} onChange={(e) => updateSettings({ ...settings, minimum: Number(e.target.value) || 0 })} /></Field>
          <Field label="حالة الطلب"><select value={demand} onChange={(e) => setDemand(e.target.value as Demand)}><option value="normal">عادي ×1.0</option><option value="peak">ذروة ×1.2</option><option value="high">طلب مرتفع ×1.5</option></select></Field>
          <Field label="انتظار إضافي (جنيه)"><Input type="number" min="0" step="1" value={extras.waiting} onChange={(e) => setExtras({ ...extras, waiting: Number(e.target.value) || 0 })} /></Field>
          <Field label="وقفات إضافية (جنيه)"><Input type="number" min="0" step="1" value={extras.stops} onChange={(e) => setExtras({ ...extras, stops: Number(e.target.value) || 0 })} /></Field>
          <Field label="ركاب/حمولة إضافية (جنيه)"><Input type="number" min="0" step="1" value={extras.passengers} onChange={(e) => setExtras({ ...extras, passengers: Number(e.target.value) || 0 })} /></Field>
        </div>
        <p className="m-0 text-xs text-muted-foreground">المعادلة: (الأساسية + المسافة + الوقت) × عامل الطلب + الإضافات المنفصلة، ثم الحد الأدنى، ثم تقريب إلزامي لأقرب 5 (17 تبقى 15 و18 تبقى 20). القيم دي محلية قابلة للتعديل ومحفوظة على جهازك.</p>
        <Button variant="outline" onClick={() => updateSettings(DEFAULT_FARE_SETTINGS)}>رجّع الافتراضي (5 / 6 / 0.5 / 15)</Button>
      </aside>
    </div>
  </div>;
}
