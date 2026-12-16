import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/shared";
import { WeatherPanel } from "@/components/weather-panel";

export const Route = createFileRoute("/weather")({
  head: () => ({ meta: [{ title: "الطقس ومواقيت الصلاة | بشتيل" }, { name: "description", content: "طقس حقيقي ومواقيت صلاة اليوم حسب منطقتك في بشتيل وأوسيم والوراق والمهندسين." }, { property: "og:title", content: "الطقس ومواقيت الصلاة | بشتيل" }, { property: "og:description", content: "بيانات مباشرة وبديل واضح عند تعذر الاتصال." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: WeatherPage,
});

function WeatherPage() {
  return <div className="site-container page-section"><PageHeader eyebrow="بيانات حية بلا مفاتيح" title="الطقس ومواقيت الصلاة" description="اختار منطقتك من الشريط العلوي. البيانات من Open-Meteo وAladhan، وتظهر رسالة واضحة لو أي خدمة غير متاحة." /><WeatherPanel /></div>;
}
