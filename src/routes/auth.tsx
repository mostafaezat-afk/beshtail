import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, useRouter } from "@tanstack/react-router";
import { KeyRound, Mail, UserRound } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/components/auth-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageHeader, Field, ErrorText } from "@/components/shared";

export const Route = createFileRoute("/auth")({
  validateSearch: (search: Record<string, unknown>): { redirect?: string } => (typeof search["redirect"] === "string" && search["redirect"].startsWith("/") ? { redirect: search["redirect"] } : {}),
  head: () => ({ meta: [{ title: "دخول أو حساب جديد | بشتيل" }, { name: "description", content: "حساب آمن واحد لطلباتك وحجوزاتك وخدماتك في بشتيل، بأدوار متعددة." }, { property: "og:title", content: "حسابك في بشتيل" }, { property: "og:description", content: "دخول آمن بالبريد وكلمة السر." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: AuthPage,
});

type Mode = "signin" | "signup" | "forgot";

function AuthPage() {
  const { user, loading } = useAuth();
  const { redirect = "/account" } = Route.useSearch();
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("signin");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [notice, setNotice] = useState("");

  useEffect(() => { if (!loading && user) router.history.replace(redirect); }, [user, loading, redirect, router]);

  async function submit(event: FormEvent) {
    event.preventDefault(); setBusy(true); setError(null); setNotice("");
    try {
      if (mode === "forgot") {
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/reset-password` });
        if (error) throw error;
        setNotice("لو البريد مسجل، هيوصلك رابط تغيير كلمة السر. راجع بريدك.");
      } else if (mode === "signup") {
        if (fullName.trim().length < 2) throw new Error("اكتب اسمك بالكامل.");
        if (password.length < 8) throw new Error("كلمة السر لازم تكون ٨ حروف على الأقل.");
        const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { full_name: fullName.trim() }, emailRedirectTo: window.location.origin } });
        if (error) throw error;
        if (!data.session) setNotice("تم إنشاء الحساب. افتح بريدك واضغط رابط التأكيد الأول، وبعدها سجّل دخولك.");
        else router.history.replace(redirect);
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        toast.success("أهلًا بيك في بشتيل"); router.history.replace(redirect);
      }
    } catch (caught) { setError(caught); } finally { setBusy(false); }
  }

  return <div className="site-container page-section"><div className="mx-auto max-w-xl"><PageHeader eyebrow="حساب واحد، أدوار متعددة" title={mode === "signup" ? "اعمل حسابك" : mode === "forgot" ? "استرجع كلمة السر" : "أهلًا بعودتك"} description="احفظ طلباتك وحجوزاتك وخدماتك ومفضلاتك. التصفح العام متاح دايمًا بدون حساب." />
    <div className="surface surface-padded">
      {mode !== "forgot" && <div className="mb-6 grid grid-cols-2 gap-2 rounded-lg bg-muted p-1"><Button variant={mode === "signin" ? "default" : "ghost"} onClick={() => { setMode("signin"); setError(null); }}>تسجيل دخول</Button><Button variant={mode === "signup" ? "default" : "ghost"} onClick={() => { setMode("signup"); setError(null); }}>حساب جديد</Button></div>}
      <form onSubmit={submit} className="grid gap-4">
        {mode === "signup" && <Field label="الاسم بالكامل"><div className="relative"><UserRound className="absolute top-3 right-3 size-4 text-muted-foreground" /><Input className="pr-9" value={fullName} onChange={(event) => setFullName(event.target.value)} autoComplete="name" required /></div></Field>}
        <Field label="البريد الإلكتروني"><div className="relative"><Mail className="absolute top-3 right-3 size-4 text-muted-foreground" /><Input className="pr-9" type="email" dir="ltr" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" required /></div></Field>
        {mode !== "forgot" && <Field label="كلمة السر" hint={mode === "signup" ? "٨ حروف أو أرقام على الأقل" : undefined}><div className="relative"><KeyRound className="absolute top-3 right-3 size-4 text-muted-foreground" /><Input className="pr-9" type="password" dir="ltr" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete={mode === "signup" ? "new-password" : "current-password"} required minLength={8} /></div></Field>}
        <ErrorText error={error} />{notice && <p className="rounded-lg bg-secondary p-4 leading-8 text-secondary-foreground">{notice}</p>}
        <Button type="submit" size="lg" disabled={busy}>{busy ? "ثواني…" : mode === "signup" ? "إنشاء الحساب" : mode === "forgot" ? "إرسال رابط الاسترجاع" : "دخول"}</Button>
      </form>
      <button className="mt-5 text-sm font-bold text-primary" onClick={() => { setMode(mode === "forgot" ? "signin" : "forgot"); setError(null); }}>{mode === "forgot" ? "ارجع لتسجيل الدخول" : "نسيت كلمة السر؟"}</button>
    </div>
    <p className="mt-5 text-center text-xs leading-6 text-muted-foreground">لا يمكن إنشاء حساب مشرف من هنا. تعيين المشرف يتم يدويًا وبشكل مستقل من إدارة قاعدة البيانات.</p>
  </div></div>;
}
