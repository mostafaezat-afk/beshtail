import { useQuery } from "@tanstack/react-query";
import { CloudSun, Droplets, RefreshCw, Sunrise, Wind } from "lucide-react";
import { AREA_COORDS } from "@/lib/constants";
import { useSettings } from "@/components/settings-provider";
import { Button } from "@/components/ui/button";

const PRAYERS: Record<string, string> = { Fajr: "الفجر", Dhuhr: "الظهر", Asr: "العصر", Maghrib: "المغرب", Isha: "العشاء" };
const WEATHER: Record<number, string> = { 0: "سماء صافية", 1: "صافي غالبًا", 2: "غائم جزئيًا", 3: "غائم", 45: "ضباب", 48: "ضباب", 51: "رذاذ خفيف", 61: "مطر خفيف", 63: "مطر", 65: "مطر غزير", 80: "زخات مطر", 95: "عاصفة رعدية" };

export function WeatherPanel({ compact = false }: { compact?: boolean }) {
  const { area } = useSettings();
  const coords = AREA_COORDS[area];
  const weatherQuery = useQuery({
    queryKey: ["weather", area],
    queryFn: async () => {
      const response = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${coords.lat}&longitude=${coords.lng}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m&timezone=Africa%2FCairo`);
      if (!response.ok) throw new Error("تعذر تحميل الطقس");
      return await response.json() as { current: { temperature_2m: number; relative_humidity_2m: number; weather_code: number; wind_speed_10m: number } };
    },
    staleTime: 15 * 60 * 1000,
    retry: 1,
  });
  const prayerQuery = useQuery({
    queryKey: ["prayers", area],
    queryFn: async () => {
      const response = await fetch(`https://api.aladhan.com/v1/timings?latitude=${coords.lat}&longitude=${coords.lng}&method=5`);
      if (!response.ok) throw new Error("تعذر تحميل المواقيت");
      const result = await response.json() as { data: { timings: Record<string, string> } };
      return result.data.timings;
    },
    staleTime: 60 * 60 * 1000,
    retry: 1,
  });

  return (
    <section className={`weather-panel ${compact ? "compact" : ""}`} aria-label={`الطقس والصلاة في ${area}`}>
      <div className="weather-top"><div><p className="eyebrow">دلوقتي في {area}</p>{weatherQuery.isPending ? <strong>بنقرأ الطقس…</strong> : weatherQuery.isError ? <strong>الطقس غير متاح</strong> : <><strong className="temperature">{Math.round(weatherQuery.data.current.temperature_2m)}°</strong><span>{WEATHER[weatherQuery.data.current.weather_code] ?? "حالة الطقس الحالية"}</span></>}</div><CloudSun className="weather-icon" /></div>
      {weatherQuery.isError ? <div className="weather-fallback"><p>مش قادرين نوصل لخدمة الطقس. الشبكة ممكن تكون غير مستقرة.</p><Button size="sm" variant="secondary" onClick={() => void weatherQuery.refetch()}><RefreshCw />حاول تاني</Button></div> : weatherQuery.data && <div className="weather-details"><span><Droplets />رطوبة {weatherQuery.data.current.relative_humidity_2m}٪</span><span><Wind />رياح {Math.round(weatherQuery.data.current.wind_speed_10m)} كم/س</span></div>}
      {!compact && <div className="prayer-block"><h3><Sunrise />مواقيت الصلاة اليوم</h3>{prayerQuery.isPending ? <p>بنحمّل المواقيت…</p> : prayerQuery.isError ? <div className="weather-fallback"><p>المواقيت غير متاحة دلوقتي. راجع التقويم المحلي عند انقطاع الخدمة.</p><Button size="sm" variant="secondary" onClick={() => void prayerQuery.refetch()}><RefreshCw />حاول تاني</Button></div> : <div className="prayer-grid">{Object.entries(PRAYERS).map(([key, label]) => <div key={key}><span>{label}</span><strong>{prayerQuery.data[key] ?? "—"}</strong></div>)}</div>}</div>}
    </section>
  );
}
