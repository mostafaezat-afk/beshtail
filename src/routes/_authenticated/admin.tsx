import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, KeyRound, ShieldCheck, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/components/auth-provider";
import { EmptyState, LoadingState, PageHeader, StatusBadge } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({ meta: [{ title: "لوحة المشرف | بشتيل" }, { name: "description", content: "اعتماد مقدمي الخدمة والمنتجات والأخبار ومراجعة نجدة والبلاغات والشكاوى بصلاحيات آمنة." }, { property: "og:title", content: "إدارة ومراجعة بشتيل" }, { property: "og:description", content: "صلاحيات المشرف لا تُمنح من واجهة التسجيل." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: AdminPage,
});

type TableName = "providers" | "products" | "news" | "emergencies" | "reports" | "complaints";
type ModerationRow = { id: string; status?: string; moderation_status?: string; [key: string]: unknown };

function AdminPage() {
  const { isAdmin } = useAuth(); const queryClient = useQueryClient(); const [busy, setBusy] = useState("");
  const { data, isPending } = useQuery({ queryKey: ["admin-review"], enabled: isAdmin, queryFn: async () => {
    const [providers, products, news, emergencies, reports, complaints] = await Promise.all([
      supabase.from("providers").select("*").order("created_at", { ascending: false }).limit(100),
      supabase.from("products").select("*").order("created_at", { ascending: false }).limit(100),
      supabase.from("news").select("*").order("created_at", { ascending: false }).limit(100),
      supabase.from("emergencies").select("*").order("created_at", { ascending: false }).limit(100),
      supabase.from("reports").select("*").order("created_at", { ascending: false }).limit(100),
      supabase.from("complaints").select("*").order("created_at", { ascending: false }).limit(100),
    ]);
    for (const result of [providers, products, news, emergencies, reports, complaints]) if (result.error) throw result.error;
    return { providers: providers.data ?? [], products: products.data ?? [], news: news.data ?? [], emergencies: emergencies.data ?? [], reports: reports.data ?? [], complaints: complaints.data ?? [] };
  } });
  async function update(table: TableName, id: string, values: Record<string, string>) {
    setBusy(id); const { error } = await supabase.from(table).update(values as never).eq("id", id); setBusy(""); if (error) { toast.error(error.message); return; } toast.success("تم حفظ المراجعة"); await queryClient.invalidateQueries({ queryKey: ["admin-review"] }); await queryClient.invalidateQueries();
  }
  if (!isAdmin) return <div className="site-container page-section"><PageHeader title="صلاحية المشرف" description="هذه الصفحة توضح طريقة التعيين الآمن، ولا تمنح أي صلاحية من الواجهة." /><div className="surface surface-padded max-w-3xl"><ShieldCheck className="mb-4 size-12 text-primary" /><h2>تعيين أول مشرف يتم يدويًا فقط</h2><ol className="space-y-3 leading-8"><li>أنشئ حساب المستخدم المطلوب من صفحة التسجيل وأكّد بريده.</li><li>من إدارة Lovable Cloud افتح قاعدة البيانات ثم جدول <bdi>user_roles</bdi>.</li><li>ابحث عن معرّف المستخدم <bdi>user_id</bdi> وأضف له دور <bdi>admin</bdi> يدويًا من هناك.</li><li>سجّل الخروج ثم الدخول. لا توجد كلمة سر أو زر في التطبيق لمنح الصلاحية، ولا تعتمد العملية على بيانات التسجيل القابلة للتعديل.</li></ol><p className="soft-panel">حتى لو فتح مستخدم هذه الصفحة، قواعد قاعدة البيانات تمنعه من قراءة المراجعات أو اعتماد أي محتوى بدون الدور اليدوي.</p></div></div>;
  return <div className="site-container page-section"><PageHeader eyebrow="مراجعة واعتماد" title="لوحة المشرف" description="اعتمد أو ارفض الخدمات والمنتجات والأخبار ونجدة والبلاغات، وتابع الشكاوى وحلها. كل تغيير ينعكس فورًا على الظهور العام." />
    {isPending || !data ? <LoadingState /> : <Tabs defaultValue="providers"><TabsList className="mb-5 grid h-auto w-full grid-cols-3 p-1 md:grid-cols-6"><TabsTrigger value="providers">الخدمات ({data.providers.length})</TabsTrigger><TabsTrigger value="products">المنتجات ({data.products.length})</TabsTrigger><TabsTrigger value="news">الأخبار ({data.news.length})</TabsTrigger><TabsTrigger value="emergencies">نجدة ({data.emergencies.length})</TabsTrigger><TabsTrigger value="reports">البلاغات ({data.reports.length})</TabsTrigger><TabsTrigger value="complaints">الشكاوى ({data.complaints.length})</TabsTrigger></TabsList>
      <TabsContent value="providers"><ModerationList rows={data.providers} empty="مفيش تسجيلات خدمات" render={(row) => <><strong>{String(row['name'])} — {String(row['service'])}</strong><p>{String(row['category'])} • {String(row['area'])} • {String(row['phone'])}</p></>} actions={(row) => <ReviewActions busy={busy === row.id} onApprove={() => update("providers", row.id, { status: "approved" })} onReject={() => update("providers", row.id, { status: "rejected" })} />} /></TabsContent>
      <TabsContent value="products"><ModerationList rows={data.products} empty="مفيش منتجات" render={(row) => <><strong>{String(row['name'])}</strong><p>{String(row['price'])} جنيه • مخزون {String(row['stock'])} • {String(row['area'])}</p></>} actions={(row) => <ReviewActions busy={busy === row.id} onApprove={() => update("products", row.id, { status: "approved" })} onReject={() => update("products", row.id, { status: "rejected" })} />} /></TabsContent>
      <TabsContent value="news"><ModerationList rows={data.news} empty="مفيش أخبار" render={(row) => <><strong>{String(row['title'])}</strong><p>{String(row['content'])}</p></>} actions={(row) => <ReviewActions busy={busy === row.id} onApprove={() => update("news", row.id, { status: "approved" })} onReject={() => update("news", row.id, { status: "rejected" })} />} /></TabsContent>
      <TabsContent value="emergencies"><ModerationList rows={data.emergencies} empty="مفيش بلاغات نجدة" render={(row) => <><strong>{String(row['description'])}</strong><p>{String(row['severity'])} • {String(row['area'])} • {String(row['address'])}</p></>} actions={(row) => <div className="request-actions"><ReviewActions busy={busy === row.id} onApprove={() => update("emergencies", row.id, { status: "approved" })} onReject={() => update("emergencies", row.id, { status: "rejected" })} /><Button size="sm" variant="secondary" onClick={() => update("emergencies", row.id, { status: "resolved" })}>تم الحل</Button></div>} /></TabsContent>
      <TabsContent value="reports"><ModerationList rows={data.reports} empty="مفيش بلاغات منطقة" render={(row) => <><strong>هنا يوجد {String(row['report_type'])}</strong><p>{String(row['street'])} • {String(row['area'])} • {String(row['description'])}</p></>} actions={(row) => <div className="request-actions"><ReviewActions busy={busy === row.id} onApprove={() => update("reports", row.id, { moderation_status: "approved" })} onReject={() => update("reports", row.id, { moderation_status: "rejected" })} /><Button size="sm" variant="secondary" onClick={() => update("reports", row.id, { status: "fixed" })}>اتصلحت</Button></div>} /></TabsContent>
      <TabsContent value="complaints"><ModerationList rows={data.complaints} empty="مفيش شكاوى" render={(row) => <><strong>{String(row['title'])}</strong><p>{String(row['area'])} • {String(row['description'])}</p></>} actions={(row) => <div className="request-actions"><Button size="sm" onClick={() => update("complaints", row.id, { status: "in_review" })}>جارٍ المراجعة</Button><Button size="sm" variant="secondary" onClick={() => update("complaints", row.id, { status: "resolved" })}>تم الحل</Button></div>} /></TabsContent>
    </Tabs>}
  </div>;
}

function ModerationList({ rows, empty, render, actions }: { rows: ModerationRow[]; empty: string; render: (row: ModerationRow) => React.ReactNode; actions: (row: ModerationRow) => React.ReactNode }) {
  if (rows.length === 0) return <EmptyState title={empty} description="أي سجل جديد يحتاج مراجعة سيظهر هنا." />;
  return <div className="list-stack">{rows.map((row) => <article className="request-card surface" key={row.id}><div className="request-card-head"><div>{render(row)}</div><StatusBadge status={row.moderation_status ?? row.status ?? "pending"} /></div>{actions(row)}</article>)}</div>;
}

function ReviewActions({ onApprove, onReject, busy }: { onApprove: () => void; onReject: () => void; busy: boolean }) {
  return <div className="request-actions"><Button size="sm" disabled={busy} onClick={onApprove}><Check />اعتماد</Button><Button size="sm" variant="outline" disabled={busy} onClick={onReject}><X />رفض</Button></div>;
}
