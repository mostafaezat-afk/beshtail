import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Baby, Gift, HeartPulse, Pill, Scale, Trash2, Trophy } from "lucide-react";
import { toast } from "sonner";
import { EmptyState, Field, PageHeader } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";

export const Route = createFileRoute("/tools")({
  head: () => ({ meta: [{ title: "أدوات يومية | بشتيل" }, { name: "description", content: "تذكير أدوية وبطاقة طبية ومتابعة حمل ودفتر هدايا وحاسبة مواريث وتقسيم تكلفة الملعب — بياناتك على جهازك." }, { property: "og:title", content: "أدوات بشتيل اليومية" }, { property: "og:description", content: "أدوات عملية لأهل المنطقة، محفوظة على جهازك." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: ToolsPage,
});

function useLocal<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(initial);
  useEffect(() => { try { const raw = localStorage.getItem(key); if (raw) setValue(JSON.parse(raw) as T); } catch { /* ignore */ } }, [key]);
  const save = (next: T) => { setValue(next); try { localStorage.setItem(key, JSON.stringify(next)); } catch { /* ignore */ } };
  return [value, save] as const;
}

type Medicine = { id: string; name: string; dose: string; times: string };
type GiftEntry = { id: string; name: string; occasion: string; amount: number; direction: "gave" | "received" };

function ToolsPage() {
  return <div className="site-container page-section">
    <PageHeader eyebrow="على جهازك" title="أدوات يومية" description="أدوات عملية لأهل المنطقة. كل البيانات دي محفوظة على جهازك بس ومش بتتبعت لأي مكان." />
    <Tabs defaultValue="medicine">
      <TabsList className="mb-5 grid h-auto w-full grid-cols-3 p-1 md:grid-cols-6">
        <TabsTrigger value="medicine"><Pill /> أدوية</TabsTrigger>
        <TabsTrigger value="card"><HeartPulse /> بطاقة طبية</TabsTrigger>
        <TabsTrigger value="pregnancy"><Baby /> متابعة حمل</TabsTrigger>
        <TabsTrigger value="gifts"><Gift /> دفتر هدايا</TabsTrigger>
        <TabsTrigger value="inheritance"><Scale /> مواريث</TabsTrigger>
        <TabsTrigger value="pitch"><Trophy /> تقسيم ملعب</TabsTrigger>
      </TabsList>
      <TabsContent value="medicine"><MedicineTool /></TabsContent>
      <TabsContent value="card"><MedicalCardTool /></TabsContent>
      <TabsContent value="pregnancy"><PregnancyTool /></TabsContent>
      <TabsContent value="gifts"><GiftsTool /></TabsContent>
      <TabsContent value="inheritance"><InheritanceTool /></TabsContent>
      <TabsContent value="pitch"><PitchTool /></TabsContent>
    </Tabs>
  </div>;
}

function MedicineTool() {
  const [items, save] = useLocal<Medicine[]>("beshtail-medicines", []);
  const [name, setName] = useState(""); const [dose, setDose] = useState(""); const [times, setTimes] = useState("");
  useEffect(() => {
    const timer = setInterval(() => {
      const now = new Date(); const hhmm = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
      for (const item of items) {
        if (item.times.split(/[،,]/).map((t) => t.trim()).includes(hhmm) && now.getSeconds() < 30) {
          toast.info(`ميعاد دوا ${item.name} — ${item.dose}`);
          if ("Notification" in window && Notification.permission === "granted") new Notification("تذكير دواء — بشتيل", { body: `${item.name}: ${item.dose}` });
        }
      }
    }, 30000);
    return () => clearInterval(timer);
  }, [items]);
  function add(event: FormEvent) { event.preventDefault(); save([...items, { id: crypto.randomUUID(), name, dose, times }]); setName(""); setDose(""); setTimes(""); toast.success("اتحفظ الدوا"); }
  return <div className="grid items-start gap-6 lg:grid-cols-2">
    <form onSubmit={add} className="surface surface-padded grid gap-4">
      <h2 className="m-0 text-lg">ضيف دوا</h2>
      <Field label="اسم الدوا"><Input required value={name} onChange={(e) => setName(e.target.value)} /></Field>
      <Field label="الجرعة"><Input required value={dose} onChange={(e) => setDose(e.target.value)} placeholder="قرص بعد الأكل" /></Field>
      <Field label="المواعيد (ساعة:دقيقة، مفصولة بفاصلة)" hint="مثال: 08:00، 20:00 — التذكير يشتغل وانت فاتح التطبيق"><Input required value={times} onChange={(e) => setTimes(e.target.value)} dir="ltr" placeholder="08:00, 20:00" /></Field>
      <Button type="submit">حفظ الدوا</Button>
      {"Notification" in window && Notification.permission === "default" && <Button type="button" variant="outline" onClick={() => void Notification.requestPermission()}>فعّل إشعارات التذكير</Button>}
    </form>
    <div className="list-stack">{items.length === 0 ? <EmptyState title="مفيش أدوية محفوظة" description="ضيف أول دوا ومواعيده وهيظهر هنا." /> : items.map((item) => <div key={item.id} className="surface p-4 flex items-center gap-3"><Pill className="text-primary" /><div className="flex-1"><strong>{item.name}</strong><p className="m-0 text-sm text-muted-foreground">{item.dose} • {item.times}</p></div><Button size="icon" variant="outline" aria-label="حذف" onClick={() => save(items.filter((x) => x.id !== item.id))}><Trash2 /></Button></div>)}</div>
  </div>;
}

function MedicalCardTool() {
  const [card, save] = useLocal("beshtail-medical-card", { name: "", blood: "", allergies: "", conditions: "", medicines: "", emergencyName: "", emergencyPhone: "" });
  const set = (key: keyof typeof card) => (e: { target: { value: string } }) => save({ ...card, [key]: e.target.value });
  return <div className="grid items-start gap-6 lg:grid-cols-2">
    <div className="surface surface-padded grid gap-4">
      <h2 className="m-0 text-lg">بيانات البطاقة الطبية الطارئة</h2>
      <div className="form-grid">
        <Field label="الاسم"><Input value={card.name} onChange={set("name")} /></Field>
        <Field label="فصيلة الدم"><Input value={card.blood} onChange={set("blood")} placeholder="O+" dir="ltr" /></Field>
        <Field label="حساسية"><Input value={card.allergies} onChange={set("allergies")} /></Field>
        <Field label="أمراض مزمنة"><Input value={card.conditions} onChange={set("conditions")} /></Field>
        <Field label="أدوية منتظمة"><Textarea value={card.medicines} onChange={set("medicines")} /></Field>
        <Field label="جهة اتصال طارئة"><Input value={card.emergencyName} onChange={set("emergencyName")} /></Field>
        <Field label="رقم الطوارئ"><Input value={card.emergencyPhone} onChange={set("emergencyPhone")} inputMode="tel" dir="ltr" /></Field>
      </div>
    </div>
    <div className="surface surface-padded grid gap-2">
      <h2 className="m-0 text-lg">بطاقتي الطبية</h2>
      <p className="m-0"><strong>{card.name || "—"}</strong> • فصيلة الدم: {card.blood || "—"}</p>
      <p className="m-0">حساسية: {card.allergies || "لا يوجد"}</p>
      <p className="m-0">أمراض مزمنة: {card.conditions || "لا يوجد"}</p>
      <p className="m-0">أدوية: {card.medicines || "لا يوجد"}</p>
      <p className="m-0">طوارئ: {card.emergencyName} {card.emergencyPhone && <a href={`tel:${card.emergencyPhone}`} dir="ltr">{card.emergencyPhone}</a>}</p>
      <Button variant="outline" onClick={() => window.print()}>اطبع أو احفظ PDF</Button>
    </div>
  </div>;
}

function PregnancyTool() {
  const [lmp, save] = useLocal("beshtail-pregnancy-lmp", "");
  let info: React.ReactNode = <EmptyState title="اكتبي تاريخ أول يوم في آخر دورة" description="هنحسب أسبوع الحمل وتاريخ الولادة المتوقع." />;
  if (lmp) {
    const start = new Date(lmp); const days = Math.floor((Date.now() - start.getTime()) / 86400000);
    if (days >= 0 && days <= 300) {
      const weeks = Math.floor(days / 7); const due = new Date(start.getTime() + 280 * 86400000);
      info = <div className="soft-panel p-4 grid gap-1"><strong className="text-xl">الأسبوع {weeks + 1} من الحمل</strong><span>عدّى {weeks} أسبوع و{days % 7} يوم</span><span>تاريخ الولادة المتوقع: {due.toLocaleDateString("ar-EG", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</span><span className="text-sm text-muted-foreground">حساب تقريبي — المتابعة مع الطبيب هي الأساس.</span></div>;
    }
  }
  return <div className="surface surface-padded grid max-w-xl gap-4">
    <Field label="أول يوم في آخر دورة شهرية"><Input type="date" value={lmp} onChange={(e) => save(e.target.value)} /></Field>
    {info}
  </div>;
}

function GiftsTool() {
  const [items, save] = useLocal<GiftEntry[]>("beshtail-gifts", []);
  const [name, setName] = useState(""); const [occasion, setOccasion] = useState(""); const [amount, setAmount] = useState(""); const [direction, setDirection] = useState<"gave" | "received">("gave");
  const gave = items.filter((i) => i.direction === "gave").reduce((s, i) => s + i.amount, 0);
  const received = items.filter((i) => i.direction === "received").reduce((s, i) => s + i.amount, 0);
  function add(event: FormEvent) { event.preventDefault(); save([...items, { id: crypto.randomUUID(), name, occasion, amount: Number(amount) || 0, direction }]); setName(""); setOccasion(""); setAmount(""); }
  return <div className="grid items-start gap-6 lg:grid-cols-2">
    <form onSubmit={add} className="surface surface-padded grid gap-4">
      <h2 className="m-0 text-lg">سجّل واجب أو هدية</h2>
      <Field label="الاسم"><Input required value={name} onChange={(e) => setName(e.target.value)} /></Field>
      <Field label="المناسبة"><Input required value={occasion} onChange={(e) => setOccasion(e.target.value)} placeholder="فرح، سبوع، عزاء…" /></Field>
      <Field label="المبلغ (جنيه)"><Input required type="number" min="0" value={amount} onChange={(e) => setAmount(e.target.value)} /></Field>
      <Field label="النوع"><select value={direction} onChange={(e) => setDirection(e.target.value as "gave" | "received")}><option value="gave">أنا اديت</option><option value="received">أنا استلمت</option></select></Field>
      <Button type="submit">حفظ</Button>
      <p className="m-0 text-sm">إجمالي اللي اديته: <strong>{gave} جنيه</strong> • إجمالي اللي استلمته: <strong>{received} جنيه</strong></p>
    </form>
    <div className="list-stack">{items.length === 0 ? <EmptyState title="الدفتر فاضي" description="سجّل أول واجب وهيظهر هنا." /> : [...items].reverse().map((item) => <div key={item.id} className="surface p-4 flex items-center gap-3"><Gift className="text-primary" /><div className="flex-1"><strong>{item.name}</strong><p className="m-0 text-sm text-muted-foreground">{item.occasion} • {item.direction === "gave" ? "اديت" : "استلمت"} {item.amount} جنيه</p></div><Button size="icon" variant="outline" aria-label="حذف" onClick={() => save(items.filter((x) => x.id !== item.id))}><Trash2 /></Button></div>)}</div>
  </div>;
}

function InheritanceTool() {
  const [estate, setEstate] = useState(""); const [spouse, setSpouse] = useState<"none" | "wife" | "husband">("none");
  const [sons, setSons] = useState(0); const [daughters, setDaughters] = useState(0);
  const [father, setFather] = useState(false); const [mother, setMother] = useState(false);
  const total = Number(estate) || 0; const hasChildren = sons + daughters > 0;
  const shares: { label: string; fraction: number }[] = [];
  let fixed = 0;
  if (spouse === "wife") { const f = hasChildren ? 1 / 8 : 1 / 4; shares.push({ label: "الزوجة", fraction: f }); fixed += f; }
  if (spouse === "husband") { const f = hasChildren ? 1 / 4 : 1 / 2; shares.push({ label: "الزوج", fraction: f }); fixed += f; }
  if (mother) { const f = hasChildren ? 1 / 6 : 1 / 3; shares.push({ label: "الأم", fraction: f }); fixed += f; }
  if (father && hasChildren) { shares.push({ label: "الأب (فرض)", fraction: 1 / 6 }); fixed += 1 / 6; }
  if (daughters > 0 && sons === 0) { const f = daughters === 1 ? 1 / 2 : 2 / 3; shares.push({ label: daughters === 1 ? "البنت" : `البنات (${daughters}) مجتمعين`, fraction: f }); fixed += f; }
  const residue = Math.max(0, 1 - fixed);
  if (sons > 0) {
    const parts = sons * 2 + daughters;
    shares.push({ label: `كل ابن (${sons})`, fraction: (residue * 2) / parts });
    if (daughters > 0) shares.push({ label: `كل بنت (${daughters})`, fraction: residue / parts });
  } else if (father && residue > 0) {
    shares.push({ label: hasChildren ? "الأب (باقي تعصيبًا)" : "الأب (باقي التركة)", fraction: residue });
  }
  const allocated = shares.reduce((s, x) => s + x.fraction * (x.label.startsWith("كل ابن") ? sons : x.label.startsWith("كل بنت") ? daughters : 1), 0);
  return <div className="grid items-start gap-6 lg:grid-cols-2">
    <div className="surface surface-padded grid gap-4">
      <h2 className="m-0 text-lg">حاسبة مواريث مبسطة</h2>
      <Field label="قيمة التركة (جنيه)"><Input type="number" min="0" value={estate} onChange={(e) => setEstate(e.target.value)} /></Field>
      <Field label="الزوج/الزوجة"><select value={spouse} onChange={(e) => setSpouse(e.target.value as typeof spouse)}><option value="none">لا يوجد</option><option value="wife">زوجة على قيد الحياة</option><option value="husband">زوج على قيد الحياة</option></select></Field>
      <div className="form-grid">
        <Field label="عدد الأبناء"><Input type="number" min="0" value={sons} onChange={(e) => setSons(Math.max(0, Number(e.target.value) || 0))} /></Field>
        <Field label="عدد البنات"><Input type="number" min="0" value={daughters} onChange={(e) => setDaughters(Math.max(0, Number(e.target.value) || 0))} /></Field>
      </div>
      <label className="flex items-center gap-2"><input type="checkbox" checked={father} onChange={(e) => setFather(e.target.checked)} /> الأب على قيد الحياة</label>
      <label className="flex items-center gap-2"><input type="checkbox" checked={mother} onChange={(e) => setMother(e.target.checked)} /> الأم على قيد الحياة</label>
      <p className="m-0 text-xs text-muted-foreground">للحالات الشائعة بس (زوج/زوجة وأبناء وبنات وأب وأم). الحالات الخاصة والعول والرد وإخوة ووصية وديون تحتاج مختص شرعي وقانوني.</p>
    </div>
    <div className="surface surface-padded grid gap-2">
      <h2 className="m-0 text-lg">التقسيم التقريبي</h2>
      {total <= 0 || shares.length === 0 ? <EmptyState title="اكتب قيمة التركة والورثة" description="النصيب لكل وارث هيظهر هنا." /> : <>
        {shares.map((share) => <p key={share.label} className="m-0 flex justify-between"><span>{share.label}</span><strong>{(share.fraction * total).toLocaleString("ar-EG", { maximumFractionDigits: 2 })} جنيه</strong></p>)}
        {allocated < 0.999 && <p className="m-0 text-sm text-muted-foreground">في باقي {(total * (1 - allocated)).toLocaleString("ar-EG", { maximumFractionDigits: 2 })} جنيه بيروح بالرد أو لعصبة أخرى حسب الحالة — اسأل مختص.</p>}
      </>}
    </div>
  </div>;
}

function PitchTool() {
  const [cost, setCost] = useState(""); const [players, setPlayers] = useState("");
  const per = (Number(cost) || 0) > 0 && (Number(players) || 0) > 0 ? (Number(cost) / Number(players)) : 0;
  return <div className="surface surface-padded grid max-w-xl gap-4">
    <h2 className="m-0 text-lg">تقسيم تكلفة الملعب</h2>
    <Field label="إجمالي تكلفة الحجز (جنيه)"><Input type="number" min="0" value={cost} onChange={(e) => setCost(e.target.value)} /></Field>
    <Field label="عدد اللاعبين"><Input type="number" min="1" value={players} onChange={(e) => setPlayers(e.target.value)} /></Field>
    {per > 0 && <div className="soft-panel p-4"><strong className="text-xl">كل لاعب يدفع {per.toLocaleString("ar-EG", { maximumFractionDigits: 2 })} جنيه</strong></div>}
  </div>;
}
