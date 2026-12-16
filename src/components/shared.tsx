import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, Inbox, LoaderCircle, LockKeyhole } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/components/auth-provider";
import { CASH_NOTE, statusLabel } from "@/lib/constants";

export function PageHeader({ eyebrow, title, description, action }: { eyebrow?: string; title: string; description: string; action?: ReactNode }) {
  return (
    <header className="page-heading">
      <div>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {action}
    </header>
  );
}

export function EmptyState({ title = "لسه مفيش حاجة هنا", description, action }: { title?: string; description: string; action?: ReactNode }) {
  return (
    <div className="empty-state">
      <span className="empty-icon"><Inbox /></span>
      <h3>{title}</h3>
      <p>{description}</p>
      {action}
    </div>
  );
}

export function LoadingState({ label = "بنحمّل البيانات…" }: { label?: string }) {
  return <div className="loading-state" role="status"><LoaderCircle className="animate-spin" /><span>{label}</span></div>;
}

export function StatusBadge({ status }: { status: string }) {
  const variant = status === "approved" || status === "completed" || status === "fixed" || status === "accepted" ? "default" : status === "rejected" || status === "cancelled" ? "destructive" : "secondary";
  return <Badge variant={variant}>{statusLabel(status)}</Badge>;
}

export function AuthRequired({ children, message = "سجّل دخولك عشان تكمل وتحفظ بياناتك." }: { children: ReactNode; message?: string }) {
  const { user, loading } = useAuth();
  if (loading) return <LoadingState label="بنتأكد من الحساب…" />;
  if (!user) return (
    <div className="auth-required">
      <LockKeyhole />
      <div><h3>الخطوة دي محتاجة حساب</h3><p>{message}</p></div>
      <Button asChild><Link to="/auth">دخول أو حساب جديد <ArrowLeft /></Link></Button>
    </div>
  );
  return children;
}

export function CashNote() {
  return <p className="cash-note">{CASH_NOTE}</p>;
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string | undefined }) {
  return <label className="form-field"><span>{label}</span>{children}{hint && <small>{hint}</small>}</label>;
}

export function ErrorText({ error }: { error: unknown }) {
  if (!error) return null;
  const message = error instanceof Error ? error.message : "حصل خطأ. حاول مرة تانية.";
  return <p className="form-error" role="alert">{message}</p>;
}
