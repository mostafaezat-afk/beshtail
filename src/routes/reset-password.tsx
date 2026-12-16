import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ErrorText, Field, PageHeader } from "@/components/shared";

export const Route = createFileRoute("/reset-password")({
  head: () => ({ meta: [{ title: "تعيين كلمة سر جديدة | بشتيل" }, { name: "description", content: "تعيين كلمة سر جديدة بعد رابط الاسترجاع." }, { property: "og:title", content: "استرجاع حساب بشتيل" }, { property: "og:description", content: "تعيين كلمة سر جديدة بأمان." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [recovery, setRecovery] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  useEffect(() => { setRecovery(window.location.hash.includes("type=recovery")); }, []);
  async function submit(event: FormEvent) {
    event.preventDefault(); setError(null);
    if (password.length < 8) { setError(new Error("كلمة السر لازم تكون ٨ حروف على الأقل.")); return; }
    if (password !== confirm) { setError(new Error("كلمتا السر غير متطابقتين.")); return; }
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) { setError(error); return; }
    toast.success("اتغيرت كلمة السر"); await navigate({ to: "/account" });
  }
  return <div className="site-container page-section"><div className="mx-auto max-w-xl"><PageHeader title="كلمة سر جديدة" description="الصفحة دي مخصصة لرابط الاسترجاع اللي وصلك على بريدك." /><div className="surface surface-padded">{!recovery ? <div className="empty-state"><h3>رابط الاسترجاع غير مكتمل</h3><p>افتح الصفحة من الرابط الموجود في رسالة استرجاع كلمة السر، أو اطلب رابطًا جديدًا.</p><Button asChild><Link to="/auth">طلب رابط جديد</Link></Button></div> : <form className="grid gap-4" onSubmit={submit}><Field label="كلمة السر الجديدة"><Input type="password" dir="ltr" minLength={8} value={password} onChange={(event) => setPassword(event.target.value)} required /></Field><Field label="كرر كلمة السر"><Input type="password" dir="ltr" minLength={8} value={confirm} onChange={(event) => setConfirm(event.target.value)} required /></Field><ErrorText error={error} /><Button disabled={busy} type="submit">{busy ? "جارٍ الحفظ…" : "حفظ كلمة السر"}</Button></form>}</div></div></div>;
}
