import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, BellRing, Calculator, ChevronLeft, MapPin, Newspaper, ShieldAlert, Sparkles } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { CATEGORIES } from "@/lib/constants";
import { useSettings } from "@/components/settings-provider";
import { WeatherPanel } from "@/components/weather-panel";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/shared";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [{ title: "بشتيل — خدمات المنطقة بين إيديك" }, { name: "description", content: "مواصلات وطبيب وصنايعي وتسوق وبلاغات وأخبار بشتيل وأوسيم والوراق والمهندسين. تصفح بحرية واطلب بسهولة." }, { property: "og:title", content: "بشتيل — خدمات المنطقة بين إيديك" }, { property: "og:description", content: "كل خدمات منطقتك، من أهلها وإليها." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: HomePage,
});

function HomePage() {
  const { area, simple } = useSettings();
  const { data: news = [] } = useQuery({
    queryKey: ["home-news", area],
    queryFn: async () => {
      const { data, error } = await supabase.from("news").select("id,title,content,created_at").eq("status", "approved").eq("area", area).order("created_at", { ascending: false }).limit(3);
      if (error) throw error;
      return data;
    },
  });

  return <>
    <section className="home-hero">
      <div className="site-container hero-grid">
        <div className="hero-copy animate-enter">
          <span className="hero-kicker"><MapPin /> من بشتيل… لكل المنطقة</span>
          <h1>المنطقة كلها<br /><em>بين إيديك.</em></h1>
          <p>مشوار، دكتور، صنايعي، أو حتى بلاعة محتاجة بلاغ — اطلب وشارك وتابع، من مكان واحد بسيط وقريب منك.</p>
          <div className="hero-actions"><Button variant="hero" size="lg" asChild><Link to="/services">محتاج خدمة إيه؟ <ArrowLeft /></Link></Button><Button variant="outline" size="lg" asChild><Link to="/join">سجّل خدمتك</Link></Button></div>
          <span className="hero-note">تصفح بحرية من غير حساب • الدفع نقدًا لمقدم الخدمة</span>
        </div>
        <div className="area-radar" aria-label={`خدمات منطقة ${area}`}>
          <span className="radar-ring ring-one" /><span className="radar-ring ring-two" /><span className="radar-ring ring-three" />
          <div className="radar-center"><MapPin /><strong>{area}</strong><span>منطقتك المختارة</span></div>
          {CATEGORIES.slice(0, 6).map((category, index) => { const Icon = category.icon; return <span key={category.id} className={`radar-item radar-${index + 1}`}><Icon /><b>{category.short}</b></span>; })}
        </div>
      </div>
    </section>

    <div className="site-container home-content">
      <section className="home-section"><div className="section-title"><div><p className="eyebrow">اختار واطلب في دقايق</p><h2>كل الخدمات حواليك</h2></div><Link className="text-sm font-bold text-primary" to="/services">كل الأقسام <ChevronLeft className="inline" /></Link></div>
        <div className={`category-grid ${simple ? "simple" : ""}`}>{CATEGORIES.map((category, index) => { const Icon = category.icon; const target = category.id === "transport" ? "/transport" : category.id === "shopping" ? "/shopping" : "/services"; return <Link key={category.id} to={target} search={target === "/services" ? { category: category.id } : {}} className="category-card" style={{ animationDelay: `${index * 35}ms` }}><span className="category-icon"><Icon /></span><strong>{category.title}</strong><small>{category.description}</small><ChevronLeft /></Link>; })}</div>
      </section>

      <section className="home-split">
        <div><div className="section-title"><div><p className="eyebrow">على حسب منطقتك</p><h2>الجو والصلاة</h2></div><Link className="text-sm font-bold text-primary" to="/weather">التفاصيل</Link></div><WeatherPanel compact /></div>
        <div className="quick-tools"><div className="section-title"><div><p className="eyebrow">أدوات من يومك</p><h2>أسرع ٣ وصلات</h2></div></div>
          <Link to="/reports" className="quick-link danger"><BellRing /><div><strong>بلاغ على الخريطة</strong><span>حدد المكان وفعّل تحذير القرب</span></div><ChevronLeft /></Link>
          <Link to="/fare" className="quick-link"><Calculator /><div><strong>حاسبة أجرة التوك توك</strong><span>GPS ووقت ومعامل طلب</span></div><ChevronLeft /></Link>
          <Link to="/emergency" className="quick-link"><ShieldAlert /><div><strong>نجدة</strong><span>بلاغ طارئ بمراجعته قبل النشر</span></div><ChevronLeft /></Link>
        </div>
      </section>

      <section className="home-section"><div className="section-title"><div><p className="eyebrow">صوت المنطقة</p><h2>آخر أخبار {area}</h2><p>الأخبار بتظهر هنا بعد اعتماد المشرف بس.</p></div><Button variant="outline" size="sm" asChild><Link to="/community"><Newspaper />شارك أو تصفح</Link></Button></div>
        {news.length === 0 ? <EmptyState title="لسه مفيش أخبار معتمدة" description={`أول خبر معتمد عن ${area} هيظهر هنا. مفيش أخبار تجريبية أو محتوى وهمي.`} /> : <div className="card-grid">{news.map((item) => <article className="surface provider-card" key={item.id}><Sparkles className="text-accent" /><h3>{item.title}</h3><p>{item.content}</p></article>)}</div>}
      </section>
    </div>
  </>;
}
