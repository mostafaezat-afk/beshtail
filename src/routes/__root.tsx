import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Outlet, Link, createRootRouteWithContext, useRouter, HeadContent, Scripts, type ErrorComponentProps } from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";
import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { AuthProvider } from "@/components/auth-provider";
import { SettingsProvider } from "@/components/settings-provider";
import { AppShell } from "@/components/app-shell";
import { Toaster } from "@/components/ui/sonner";

function NotFoundComponent() {
  return <div className="site-container page-section"><div className="empty-state"><h1 className="text-5xl">٤٠٤</h1><h2>الصفحة دي مش موجودة</h2><p>يمكن الرابط قديم أو الصفحة اتنقلت. ارجع للرئيسية واختار الخدمة اللي محتاجها.</p><Link className="inline-flex rounded-md bg-primary px-5 py-3 font-bold text-primary-foreground" to="/">ارجع للرئيسية</Link></div></div>;
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => { reportLovableError(error, { boundary: "tanstack_root_error_component" }); }, [error]);
  return <div className="site-container page-section"><div className="empty-state"><h1>حصلت مشكلة في تحميل الصفحة</h1><p>جرّب تاني، أو ارجع للرئيسية. بياناتك المحفوظة مش بتتمسح.</p><div className="flex gap-2"><button className="rounded-md bg-primary px-5 py-3 font-bold text-primary-foreground" onClick={() => { void router.invalidate(); reset(); }}>حاول تاني</button><Link className="rounded-md border px-5 py-3" to="/">الرئيسية</Link></div></div></div>;
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { title: "بشتيل — خدمات المنطقة بين إيديك" },
      { name: "description", content: "خدمات ومواصلات وتسوق وبلاغات بشتيل وأوسيم والوراق والمهندسين في مكان واحد." },
      { name: "author", content: "بشتيل" },
      { property: "og:title", content: "بشتيل — خدمات المنطقة بين إيديك" },
      { property: "og:description", content: "كل خدمات منطقتك، من أهلها وإليها." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "theme-color", content: "#126b70" },
    ],
    links: [{ rel: "stylesheet", href: appCss }, { rel: "icon", href: "/favicon.ico", type: "image/x-icon" }],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return <html lang="ar" dir="rtl"><head><HeadContent /></head><body>{children}<Scripts /></body></html>;
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  return <QueryClientProvider client={queryClient}><SettingsProvider><AuthProvider><AppShell><Outlet /></AppShell><Toaster position="top-center" richColors /></AuthProvider></SettingsProvider></QueryClientProvider>;
}
