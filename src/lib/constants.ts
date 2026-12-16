import {
  Ambulance,
  BookOpenText,
  BriefcaseBusiness,
  Building2,
  CarFront,
  Dumbbell,
  GraduationCap,
  HandHeart,
  Landmark,
  Scissors,
  ShoppingBasket,
  Sparkles,
  Stethoscope,
  UtensilsCrossed,
  Wrench,
  type LucideIcon,
} from "lucide-react";

export const AREAS = ["بشتيل", "أوسيم", "الوراق", "المهندسين"] as const;
export type Area = (typeof AREAS)[number];

export const AREA_COORDS: Record<Area, { lat: number; lng: number }> = {
  بشتيل: { lat: 30.0787, lng: 31.1967 },
  أوسيم: { lat: 30.1125, lng: 31.1984 },
  الوراق: { lat: 30.1026, lng: 31.2086 },
  المهندسين: { lat: 30.0545, lng: 31.2007 },
};

export type Category = {
  id: string;
  title: string;
  short: string;
  description: string;
  icon: LucideIcon;
  action: string;
};

export const CATEGORIES: Category[] = [
  { id: "transport", title: "مواصلات", short: "مواصلات", description: "توك توك، تروسيكل، موتوسيكل، عربية ونصف نقل", icon: CarFront, action: "اطلب رحلة" },
  { id: "medical", title: "طبي وصيدليات", short: "طبي", description: "عيادات وأطباء وصيدليات وحجز دور أو موعد", icon: Stethoscope, action: "احجز موعد" },
  { id: "education", title: "تعليم وقرآن وكورسات", short: "تعليم", description: "دروس ومراجعة وتحفيظ قرآن وكورسات", icon: GraduationCap, action: "احجز درسًا" },
  { id: "shopping", title: "تسوق محلي", short: "تسوق", description: "منتجات محلات منطقتك وتوصيل حتى الباب", icon: ShoppingBasket, action: "اطلب توصيل" },
  { id: "crafts", title: "حرف وخدمات", short: "صنايعي", description: "كهرباء وسباكة ونجارة وصيانة وخدمات منزلية", icon: Wrench, action: "اطلب صنايعي" },
  { id: "sports", title: "رياضة وملاعب", short: "ملاعب", description: "ملاعب وتدريب وحجز حصص رياضية", icon: Dumbbell, action: "احجز ملعبًا" },
  { id: "entertainment", title: "ترفيه ومطاعم وقاعات", short: "مطاعم", description: "مطاعم وقاعات مناسبات وأماكن خروج", icon: UtensilsCrossed, action: "احجز الآن" },
  { id: "beauty", title: "جمال وعناية", short: "تجميل", description: "حلاقة وتجميل وعناية شخصية", icon: Scissors, action: "احجز موعد" },
  { id: "jobs", title: "وظائف", short: "وظائف", description: "فرص عمل وإعلانات وطلبات توظيف محلية", icon: BriefcaseBusiness, action: "قدّم اهتمامك" },
  { id: "government", title: "خدمات حكومية وأوراق", short: "أوراق", description: "استخراج أوراق وتراخيص ومتابعة مصالح", icon: Landmark, action: "اطلب خدمة" },
  { id: "youth", title: "مراكز شباب ومصورون", short: "شباب", description: "أنشطة مراكز الشباب وتصوير المناسبات", icon: Building2, action: "احجز أو اسأل" },
  { id: "volunteer", title: "جمعيات وتطوع", short: "تطوع", description: "مبادرات وجمعيات وفرص مساعدة وتطوع", icon: HandHeart, action: "أرسل طلبًا" },
];

export const CATEGORY_MAP = Object.fromEntries(CATEGORIES.map((category) => [category.id, category])) as Record<string, Category>;

export const STATUS_LABELS: Record<string, string> = {
  pending: "قيد المراجعة",
  approved: "معتمد",
  rejected: "مرفوض",
  accepted: "مقبول",
  completed: "تم",
  cancelled: "ملغي",
  active: "لسه موجودة",
  fixed: "اتصلحت",
  resolved: "تم الحل",
  open: "مفتوح",
  in_review: "جارٍ المراجعة",
};

export const ROLE_LABELS: Record<string, string> = {
  admin: "مشرف",
  user: "مستخدم",
  driver: "سائق",
  doctor: "طبيب",
  teacher: "مدرس",
  craftsman: "صنايعي",
  shop_owner: "صاحب محل",
  delivery: "مندوب توصيل",
};

export const REPORT_TYPES = ["بلاعة مفتوحة", "ماسورة مكسورة", "حفرة", "مطب خطر", "إضاءة طافية", "قمامة", "طريق مقفول", "أخرى"];
export const VEHICLE_TYPES = ["توك توك", "تروسيكل", "موتوسيكل", "عربية", "نصف نقل"];
export const CASH_NOTE = "الدفع نقدًا لمقدم الخدمة فقط — لا يوجد دفع إلكتروني.";

export function statusLabel(status: string) {
  return STATUS_LABELS[status] ?? status;
}
