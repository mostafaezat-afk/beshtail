import { useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { MessageSquareText, Newspaper, Search, Send } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/components/auth-provider";
import { useSettings } from "@/components/settings-provider";
import { AREAS, type Area } from "@/lib/constants";
import { AuthRequired, EmptyState, ErrorText, Field, PageHeader, StatusBadge } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export const Route = createFileRoute("/community")({
  head: () => ({ meta: [{ title: "أخبار ومفقودات وشكاوى المنطقة | بشتيل" }, { name: "description", content: "أخبار معتمدة وبلاغات مفقودات وموجودات وشكاوى خاصة لأهل بشتيل وأوسيم والوراق والمهندسين." }, { property: "og:title", content: "مجتمع بشتيل والمنطقة" }, { property: "og:description", content: "شارك خبرًا أو بلاغ مفقودات أو شكوى بشكل مسؤول." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: CommunityPage,
});

function CommunityPage() {
  return <div className="site-container page-section"><PageHeader eyebrow="مشاركة مسؤولة من أهل المنطقة" title="مجتمعنا" description="الأخبار تُنشر بعد الاعتماد، والمفقودات تظهر ببيانات التواصل التي تختارها، أما الشكاوى فتبقى خاصة بك وبالمشرف." /><Tabs defaultValue="news" className="w-full"><TabsList className="grid h-auto w-full grid-cols-3 p-1"><TabsTrigger value="news" className="min-h-11"><Newspaper />الأخبار</TabsTrigger><TabsTrigger value="lost" className="min-h-11"><Search />مفقودات</TabsTrigger><TabsTrigger value="complaints" className="min-h-11"><MessageSquareText />شكاوى</TabsTrigger></TabsList><TabsContent value="news"><NewsSection /></TabsContent><TabsContent value="lost"><LostSection /></TabsContent><TabsContent value="complaints"><ComplaintsSection /></TabsContent></Tabs></div>;
}

function NewsSection() {
  const { area } = useSettings(); const { data: news = [] } = useQuery({ queryKey: ["community-news", area], queryFn: async () => { const { data, error } = await supabase.from("news").select("*").eq("status", "approved").eq("area", area).order("created_at", { ascending: false }).limit(30); if (error) throw error; return data; } });
  return <div className="grid items-start gap-6 pt-5 lg:grid-cols-[1fr_380px]"><section>{news.length === 0 ? <EmptyState title={`مفيش أخبار معتمدة في ${area}`} description="المحتوى يبدأ فارغًا. أي خبر ترسله يراجعه المشرف أولًا ثم يظهر هنا." /> : <div className="list-stack">{news.map((item) => <article className="surface surface-padded" key={item.id}><span className="eyebrow">{item.area} • خبر معتمد</span><h2 className="mb-2 mt-2 text-xl">{item.title}</h2><p className="whitespace-pre-wrap leading-8 text-muted-foreground">{item.content}</p></article>)}</div>}</section><CommunityForm title="شارك خبرًا للمراجعة"><NewsForm /></CommunityForm></div>;
}

function NewsForm() {
  const { user } = useAuth(); const { area: currentArea } = useSettings(); const queryClient = useQueryClient(); const [title, setTitle] = useState(""); const [content, setContent] = useState(""); const [area, setArea] = useState<Area>(currentArea); const [error, setError] = useState<unknown>(null);
  async function submit(event: FormEvent) { event.preventDefault(); if (!user) return; const { error } = await supabase.from("news").insert({ author_id: user.id, title, content, area, status: "pending" }); if (error) { setError(error); return; } toast.success("الخبر قيد المراجعة ولن يظهر قبل الاعتماد"); setTitle(""); setContent(""); await queryClient.invalidateQueries({ queryKey: ["my-news"] }); }
  return <form onSubmit={submit} className="grid gap-4"><Field label="عنوان الخبر"><Input required value={title} onChange={(event) => setTitle(event.target.value)} /></Field><Field label="المنطقة"><select value={area} onChange={(event) => setArea(event.target.value as Area)}>{AREAS.map((item) => <option key={item}>{item}</option>)}</select></Field><Field label="تفاصيل الخبر"><Textarea required value={content} onChange={(event) => setContent(event.target.value)} /></Field><ErrorText error={error} /><Button type="submit"><Send />إرسال للمراجعة</Button></form>;
}

function LostSection() {
  const { area } = useSettings(); const { user } = useAuth(); const queryClient = useQueryClient(); const { data: items = [] } = useQuery({ queryKey: ["lost-found", area], queryFn: async () => { const { data, error } = await supabase.from("lost_found").select("*").eq("area", area).order("created_at", { ascending: false }).limit(40); if (error) throw error; return data; } });
  async function resolve(id: string) { const { error } = await supabase.from("lost_found").update({ status: "resolved" }).eq("id", id); if (error) toast.error(error.message); else { toast.success("تم تحديث الحالة"); await queryClient.invalidateQueries({ queryKey: ["lost-found"] }); } }
  return <div className="grid items-start gap-6 pt-5 lg:grid-cols-[1fr_380px]"><section>{items.length === 0 ? <EmptyState title="مفيش بلاغات مفقودات" description="لو فقدت شيئًا أو شخصًا، أو وجدت شيئًا، أضف أول بلاغ حقيقي هنا." /> : <div className="list-stack">{items.map((item) => <article className="request-card surface" key={item.id}><div className="request-card-head"><div><span className="eyebrow">{item.kind === "lost" ? "مفقود" : "موجود"} • {item.area}</span><h3 className="mt-1">{item.title}</h3></div><StatusBadge status={item.status} /></div><p className="leading-7">{item.description}</p><div className="provider-meta"><span>تواصل: {item.contact}</span></div>{user?.id === item.user_id && item.status === "open" && <Button size="sm" variant="outline" onClick={() => resolve(item.id)}>تم العثور / إغلاق البلاغ</Button>}</article>)}</div>}</section><CommunityForm title="أضف بلاغ مفقودات"><LostForm /></CommunityForm></div>;
}

function LostForm() {
  const { user } = useAuth(); const { area: currentArea } = useSettings(); const queryClient = useQueryClient(); const [kind, setKind] = useState("lost"); const [title, setTitle] = useState(""); const [description, setDescription] = useState(""); const [contact, setContact] = useState(""); const [area, setArea] = useState<Area>(currentArea); const [error, setError] = useState<unknown>(null);
  async function submit(event: FormEvent) { event.preventDefault(); if (!user) return; const { error } = await supabase.from("lost_found").insert({ user_id: user.id, kind, title, description, contact, area, status: "open" }); if (error) { setError(error); return; } toast.success("تم نشر بلاغ المفقودات"); setTitle(""); setDescription(""); await queryClient.invalidateQueries({ queryKey: ["lost-found"] }); }
  return <form onSubmit={submit} className="grid gap-4"><Field label="نوع البلاغ"><select value={kind} onChange={(event) => setKind(event.target.value)}><option value="lost">شيء / شخص مفقود</option><option value="found">شيء / شخص موجود</option></select></Field><Field label="عنوان واضح"><Input required value={title} onChange={(event) => setTitle(event.target.value)} placeholder="مثال: محفظة سوداء مفقودة" /></Field><Field label="المنطقة"><select value={area} onChange={(event) => setArea(event.target.value as Area)}>{AREAS.map((item) => <option key={item}>{item}</option>)}</select></Field><Field label="الوصف"><Textarea required value={description} onChange={(event) => setDescription(event.target.value)} /></Field><Field label="وسيلة التواصل الظاهرة"><Input required value={contact} onChange={(event) => setContact(event.target.value)} /></Field><ErrorText error={error} /><Button type="submit">نشر البلاغ</Button></form>;
}

function ComplaintsSection() {
  return <div className="grid items-start gap-6 pt-5 lg:grid-cols-[1fr_380px]"><div className="soft-panel"><h2>خصوصيتك أولًا</h2><p className="leading-8">الشكوى لا تظهر في أي صفحة عامة. تصل للمشرف، وتقدر تتابع حالتها من «حسابي». لا ترسل بيانات حساسة غير لازمة للمراجعة.</p></div><CommunityForm title="إرسال شكوى خاصة"><ComplaintForm /></CommunityForm></div>;
}

function ComplaintForm() {
  const { user } = useAuth(); const { area: currentArea } = useSettings(); const [title, setTitle] = useState(""); const [description, setDescription] = useState(""); const [area, setArea] = useState<Area>(currentArea); const [error, setError] = useState<unknown>(null);
  async function submit(event: FormEvent) { event.preventDefault(); if (!user) return; const { error } = await supabase.from("complaints").insert({ user_id: user.id, title, description, area, status: "pending" }); if (error) { setError(error); return; } toast.success("وصلت الشكوى للمراجعة"); setTitle(""); setDescription(""); }
  return <form onSubmit={submit} className="grid gap-4"><Field label="موضوع الشكوى"><Input required value={title} onChange={(event) => setTitle(event.target.value)} /></Field><Field label="المنطقة"><select value={area} onChange={(event) => setArea(event.target.value as Area)}>{AREAS.map((item) => <option key={item}>{item}</option>)}</select></Field><Field label="التفاصيل"><Textarea required value={description} onChange={(event) => setDescription(event.target.value)} /></Field><ErrorText error={error} /><Button type="submit">إرسال بخصوصية</Button></form>;
}

function CommunityForm({ title, children }: { title: string; children: React.ReactNode }) {
  return <div className="surface surface-padded"><h2 className="mb-4 text-lg">{title}</h2><AuthRequired>{children}</AuthRequired></div>;
}
