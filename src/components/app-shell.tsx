import { useState, type FormEvent, type ReactNode } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { Accessibility, Calculator, House, Map, MapPin, Moon, Search, ShieldCheck, Sun, UserRound, LayoutGrid, Bot, CloudSun } from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import { useSettings } from "@/components/settings-provider";
import { AREAS, type Area } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { BeshtailBot } from "@/components/beshtail-bot";

export function Logo() {
  return (
    <Link to="/" className="brand" aria-label="بشتيل — الرئيسية">
      <svg className="brand-mark" viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <path d="M24 3C13 3 5 11 5 21c0 13 19 24 19 24s19-11 19-24C43 11 35 3 24 3Z" fill="currentColor" />
        <path d="M17 14h10a6 6 0 0 1 0 12H17V14Zm0 12h12a6 6 0 0 1 0 12H17V26Z" stroke="var(--accent)" strokeWidth="4" strokeLinejoin="round" />
        <circle cx="36" cy="11" r="5" fill="var(--accent)" />
      </svg>
      <span className="brand-copy"><strong>بشتيل</strong><small>خدمات المنطقة بين إيديك</small></span>
    </Link>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const { area, setArea, dark, setDark, simple, setSimple } = useSettings();
  const { user, isAdmin } = useAuth();
  const [search, setSearch] = useState("");
  const navigate = useNavigate();

  function submitSearch(event: FormEvent) {
    event.preventDefault();
    void navigate({ to: "/services", search: search.trim() ? { search: search.trim() } : {} });
  }

  return (
    <>
      <header className="site-header">
        <div className="site-container header-inner">
          <Logo />
          <nav className="desktop-nav" aria-label="التنقل الرئيسي">
            <Link to="/services">الخدمات</Link>
            <Link to="/transport">مواصلات</Link>
            <Link to="/shopping">تسوق</Link>
            <Link to="/reports">بلاغات المنطقة</Link>
            <Link to="/community">مجتمعنا</Link>
            <Link to="/tools">أدوات يومية</Link>
          </nav>
          <div className="header-tools">
            <select className="area-select" aria-label="اختار المنطقة" value={area} onChange={(event) => setArea(event.target.value as Area)}>
              {AREAS.map((item) => <option key={item}>{item}</option>)}
            </select>
            <button className="icon-button" onClick={() => setSimple(!simple)} aria-pressed={simple} title="الوضع البسيط بأزرار كبيرة"><Accessibility /></button>
            <button className="icon-button" onClick={() => setDark(!dark)} aria-label={dark ? "مظهر فاتح" : "مظهر داكن"}>{dark ? <Sun /> : <Moon />}</button>
            <Button className="account-link" variant={user ? "secondary" : "default"} size="sm" asChild><Link to={user ? "/account" : "/auth"}><UserRound />{user ? "حسابي" : "دخول"}</Link></Button>
          </div>
        </div>
        <div className="site-container header-search">
          <form onSubmit={submitSearch} className="contents">
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="دور على دكتور، صنايعي، محل أو أي خدمة…" aria-label="بحث عام" />
            <Button type="submit" variant="secondary" aria-label="بحث"><Search /><span className="hidden sm:inline">بحث</span></Button>
          </form>
        </div>
      </header>
      <main className="app-main">{children}</main>
      <footer className="site-footer">
        <div className="site-container footer-grid">
          <div><Logo /><p>دليل وخدمات بشتيل وأوسيم والوراق والمهندسين. كل الخدمات والإعلانات بتبدأ بأهل المنطقة، والدفع نقدًا لمقدم الخدمة فقط.</p></div>
          <div><h3>روابط سريعة</h3><Link to="/join">سجّل خدمتك</Link><Link to="/fare">حاسبة أجرة التوك توك</Link><Link to="/weather">الطقس ومواقيت الصلاة</Link><Link to="/emergency">نجدة</Link></div>
          <div><h3>الأمان والمتابعة</h3><Link to="/account">طلباتي وإشعاراتي</Link>{isAdmin && <Link to="/admin"><ShieldCheck className="inline" /> لوحة المشرف</Link>}<Link to="/admin">شرح صلاحية المشرف</Link><span className="flex items-center gap-1 text-sm text-muted-foreground"><CloudSun /> بيانات حية عند توفر الشبكة</span></div>
        </div>
      </footer>
      <nav className="mobile-nav" aria-label="التنقل على الموبايل">
        <Link to="/"><House />الرئيسية</Link>
        <Link to="/services"><LayoutGrid />الخدمات</Link>
        <Link to="/reports"><Map />البلاغات</Link>
        <Link to="/fare"><Calculator />الأجرة</Link>
        <Link to={user ? "/account" : "/auth"}><UserRound />حسابي</Link>
      </nav>
      <BeshtailBot />
    </>
  );
}
