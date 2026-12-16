import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { SearchX } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { CATEGORIES, CATEGORY_MAP } from "@/lib/constants";
import { useSettings } from "@/components/settings-provider";
import { EmptyState, LoadingState, PageHeader } from "@/components/shared";
import { ProviderCard } from "@/components/provider-card";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/services")({
  validateSearch: (search: Record<string, unknown>): { category?: string; search?: string } => ({ ...(typeof search["category"] === "string" ? { category: search["category"] } : {}), ...(typeof search["search"] === "string" ? { search: search["search"] } : {}) }),
  head: () => ({ meta: [{ title: "دليل الخدمات المحلية | بشتيل" }, { name: "description", content: "مقدمو خدمات معتمدون في الطبي والتعليم والحرف والرياضة والمطاعم والوظائف والخدمات الحكومية والتطوع." }, { property: "og:title", content: "دليل خدمات المنطقة | بشتيل" }, { property: "og:description", content: "تصفح مجانًا واطلب أو احجز من مقدم خدمة معتمد." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: ServicesPage,
});

function ServicesPage() {
  const { area } = useSettings();
  const { category = "", search = "" } = Route.useSearch();
  const navigate = useNavigate();
  const { data: providers = [], isPending, error, refetch } = useQuery({
    queryKey: ["providers", area],
    queryFn: async () => {
      const { data, error } = await supabase.from("providers").select("*").eq("status", "approved").eq("area", area).order("created_at", { ascending: false }).limit(60);
      if (error) throw error; return data;
    },
  });
  const { data: favorites = [] } = useQuery({ queryKey: ["favorites"], queryFn: async () => { const { data } = await supabase.from("favorites").select("provider_id"); return data ?? []; } });
  const normalized = search.trim().toLowerCase();
  const visible = providers.filter((provider) => (!category || provider.category === category) && (!normalized || `${provider.name} ${provider.service} ${provider.description} ${provider.role_label}`.toLowerCase().includes(normalized)));
  const activeCategory = CATEGORY_MAP[category];
  return <div className="site-container page-section"><PageHeader eyebrow={`مقدمو خدمة معتمدون في ${area}`} title={activeCategory?.title ?? (search ? `نتائج البحث: ${search}` : "دليل خدمات المنطقة")} description={activeCategory?.description ?? "اختار القسم، شوف التفاصيل والسعر والمواعيد، واطلب أو احجز. أي خدمة جديدة بتفضل مخفية لحد اعتماد المشرف."} action={<Button asChild variant="hero"> <a href="/join">سجّل خدمتك</a></Button>} />
    <div className="chip-row mb-6"><button className="filter-chip" data-active={!category} onClick={() => void navigate({ to: "/services", search: { search, category: "" } })}>الكل</button>{CATEGORIES.filter((item) => item.id !== "transport" && item.id !== "shopping").map((item) => <button key={item.id} className="filter-chip" data-active={category === item.id} onClick={() => void navigate({ to: "/services", search: { category: item.id, search } })}>{item.short}</button>)}</div>
    {isPending ? <LoadingState /> : error ? <EmptyState title="مش قادرين نحمّل الدليل" description="راجع اتصالك بالإنترنت وحاول مرة تانية." action={<Button onClick={() => void refetch()}>حاول تاني</Button>} /> : visible.length === 0 ? <EmptyState title={providers.length === 0 ? `لسه مفيش مقدمي خدمات معتمدين في ${area}` : "مفيش نتائج مطابقة"} description={providers.length === 0 ? "الدليل بيبدأ فاضي بجد. أول خدمة تسجل وتعتمد من المشرف هتظهر هنا تلقائيًا." : "جرّب قسمًا آخر أو امسح كلمة البحث."} action={providers.length === 0 ? <Button asChild><a href="/join">كن أول مقدم خدمة</a></Button> : <Button variant="outline" onClick={() => void navigate({ to: "/services", search: { category: "", search: "" } })}><SearchX />مسح البحث</Button>} /> : <div className="card-grid">{visible.map((provider) => <ProviderCard key={provider.id} provider={provider} favorite={favorites.some((favorite) => favorite.provider_id === provider.id)} />)}</div>}
  </div>;
}
