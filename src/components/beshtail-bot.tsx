import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { Bot, Mic, Send, Volume2, X } from "lucide-react";
import { Button } from "@/components/ui/button";

type Message = { from: "bot" | "user"; text: string; to?: string; action?: string };
type RecognitionResult = { results: { 0: { 0: { transcript: string } } } };
type Recognition = { lang: string; interimResults: boolean; start: () => void; onresult: ((event: RecognitionResult) => void) | null; onerror: (() => void) | null };
type RecognitionWindow = Window & { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };

function answerFor(input: string): Message {
  const rules = [
    { words: ["توك", "مواصلات", "عربية", "موتوسيكل", "تروسيكل", "مشوار"], to: "/transport", action: "افتح المواصلات", text: "تمام، تقدر تطلب عربية أو توك توك وتحدد مكان الركوب والوجهة." },
    { words: ["دكتور", "طبيب", "عيادة", "صيدلية", "حجز"], to: "/services", action: "افتح القسم الطبي", text: "هتلاقي الأطباء والعيادات والصيدليات المعتمدة في القسم الطبي وتختار موعدك." },
    { words: ["مدرس", "درس", "قرآن", "كورس", "تعليم"], to: "/services", action: "افتح التعليم", text: "قسم التعليم فيه الدروس وتحفيظ القرآن والكورسات، وتقدر تبعت طلب حجز." },
    { words: ["أكل", "اكل", "محل", "تسوق", "منتج", "توصيل"], to: "/shopping", action: "افتح التسوق", text: "من التسوق المحلي تختار المنتجات للسلة وتبعت العنوان ورقمك، والدفع نقدًا عند الاستلام." },
    { words: ["بلاعة", "حفرة", "مطب", "قمامة", "ماسورة", "نور", "طريق"], to: "/reports", action: "افتح بلاغات المنطقة", text: "من بلاغات المنطقة حدد مكان المشكلة على الخريطة، وتقدر كمان تفعّل التحذير وأنت ماشي." },
    { words: ["نجدة", "خطر", "طوارئ", "مساعدة"], to: "/emergency", action: "افتح نجدة", text: "لو في خطر فوري اتصل بالطوارئ المختصة أولًا. تقدر تسجل بلاغ نجدة لمراجعته واعتماده." },
    { words: ["مفقود", "ضايع", "لقيت", "موجود"], to: "/community", action: "افتح المفقودات", text: "سجّل ما فقدته أو وجدته في صفحة مجتمعنا مع وصف واضح ووسيلة تواصل." },
    { words: ["أجرة", "اجره", "حساب", "تمن المشوار"], to: "/fare", action: "افتح حاسبة الأجرة", text: "حاسبة التوك توك تحسب المسافة والوقت بالفعل من GPS، مع معامل الطلب والإضافات والتقريب لأقرب ٥." },
    { words: ["طقس", "صلاة", "الفجر", "المغرب"], to: "/weather", action: "اعرض الطقس والمواقيت", text: "صفحة الطقس والمواقيت بتجيب بيانات حقيقية حسب منطقتك عند توفر الإنترنت." },
    { words: ["شغل", "وظيفة", "فني", "سباك", "كهربائي", "نجار"], to: "/services", action: "افتح دليل الخدمات", text: "اختار القسم المناسب من الدليل، أو سجّل خدمتك لو أنت مقدم خدمة." },
  ];
  const match = rules.find((rule) => rule.words.some((word) => input.includes(word)));
  return match ? { from: "bot", text: match.text, to: match.to, action: match.action } : { from: "bot", text: "ممكن تقولي «عايز توك توك»، «عايز دكتور»، «فيه بلاعة»، «احسب الأجرة» أو «حجز مدرس» وأنا أوصلك للمكان الصح." };
}

export function BeshtailBot() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [listening, setListening] = useState(false);
  const [messages, setMessages] = useState<Message[]>([{ from: "bot", text: "أهلًا! أنا بوت بشتيل. قولّي محتاج إيه بالعامية وأنا أدلك على القسم المناسب." }]);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => { endRef.current?.scrollIntoView({ block: "nearest" }); }, [messages, open]);

  function send(text: string) {
    const clean = text.trim();
    if (!clean) return;
    setMessages((current) => [...current, { from: "user", text: clean }, answerFor(clean)]);
    setInput("");
  }

  function submit(event: FormEvent) { event.preventDefault(); send(input); }
  function speak(text: string) {
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "ar-EG";
    window.speechSynthesis.speak(utterance);
  }
  function listen() {
    const speechWindow = window as RecognitionWindow;
    const Constructor = speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition;
    if (!Constructor) { setMessages((current) => [...current, { from: "bot", text: "الإدخال الصوتي غير مدعوم في المتصفح ده، اكتب طلبك بدلًا منه." }]); return; }
    const recognition = new Constructor();
    recognition.lang = "ar-EG";
    recognition.interimResults = false;
    recognition.onresult = (event) => { send(event.results[0][0].transcript); setListening(false); };
    recognition.onerror = () => { setListening(false); setMessages((current) => [...current, { from: "bot", text: "مسمعتش كويس. جرّب تاني أو اكتب طلبك." }]); };
    setListening(true);
    recognition.start();
  }

  return (
    <>
      {open && <section className="bot-panel surface" aria-label="بوت بشتيل">
        <div className="flex items-center gap-2 border-b p-3"><Bot className="text-primary" /><strong className="flex-1">بوت بشتيل</strong><button className="icon-button" onClick={() => setOpen(false)} aria-label="إغلاق"><X /></button></div>
        <div className="bot-messages" aria-live="polite">
          {messages.map((message, index) => <div key={index} className={`bot-message ${message.from}`}><p className="m-0">{message.text}</p>{message.to && <Button asChild size="sm" variant="secondary" className="mt-2"><Link to={message.to}>{message.action}</Link></Button>}{message.from === "bot" && <button className="mt-2 block text-xs text-muted-foreground" onClick={() => speak(message.text)}><Volume2 className="inline size-3" /> اسمع الرد</button>}</div>)}
          <div ref={endRef} />
        </div>
        <form className="bot-input" onSubmit={submit}><input value={input} onChange={(event) => setInput(event.target.value)} placeholder="اكتب طلبك بالعامية…" aria-label="رسالة لبوت بشتيل" /><Button type="button" variant="secondary" size="icon" onClick={listen} aria-label="تحدث"><Mic className={listening ? "animate-pulse" : ""} /></Button><Button type="submit" size="icon" aria-label="إرسال"><Send /></Button></form>
      </section>}
      <Button className="bot-fab" variant="nile" onClick={() => setOpen(!open)}><Bot />{open ? "إغلاق" : "بوت بشتيل"}</Button>
    </>
  );
}
