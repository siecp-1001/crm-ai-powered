import { createContext, useContext, useEffect, useState } from "react";

const STRINGS = {
  en: {
    brand: "Recrova Talent",
    navDashboard: "Dashboard", navTasks: "Tasks", navCrm: "CRM",
    signOut: "Sign out", loading: "Loading…",
    switchLang: "العربية", switchLangLabel: "Switch to Arabic",

    signIn: "Sign in",
    loginLead: "Your tasks, customers and deals in one place.",
    username: "Username", password: "Password",
    signingIn: "Signing in…",
    wrongLogin: "Wrong username or password.",

    welcome: "Welcome back, {name}.",
    summary: "{pending} pending, {active} active, {finished} finished.",
    taskTitle: "Task title", description: "Description (optional)",
    dueDate: "Due date", priority: "Priority",
    priorityOption: "{label} priority",
    addTask: "Add task", searchTasks: "Search tasks",
    allStatuses: "All statuses", allPriorities: "All priorities",
    filterStatus: "Filter by status", filterPriority: "Filter by priority",
    loadingTasks: "Loading tasks…", noTasks: "No tasks found.",
    thTask: "Task", thStatus: "Status", thPriority: "Priority", thDue: "Due",
    overdue: "Overdue", delete: "Delete",
    statusOf: "Status of {title}", priorityOf: "Priority of {title}",
    status_pending: "Pending", status_active: "Active", status_finished: "Finished",
    priority_low: "Low", priority_medium: "Medium", priority_high: "High",

    crmTitle: "CRM", pipeline: "Pipeline", customers: "Customers",
    oppPlaceholder: "New opportunity, for example Website redesign",
    oppTitle: "Opportunity title", noCustomer: "No customer", customer: "Customer",
    expectedRevenue: "Expected revenue", addOpportunity: "Add opportunity",
    stageOf: "Stage of {title}", dropHere: "Drop a deal here",
    wonRevenue: "Won revenue", yourEarnings: "Your earnings ({rate}%)",
    earn: "Earn {amount}",
    stage_new: "New", stage_qualified: "Qualified", stage_proposal: "Proposal",
    stage_won: "Won", stage_lost: "Lost",
    name: "Name", company: "Company", email: "Email", phone: "Phone",
    addCustomer: "Add customer",
    noCustomers: "No customers yet. Add your first customer above.",

    close: "Close", activitiesFor: "Activities for {title}",
    kind_call: "Call", kind_meeting: "Meeting", kind_followup: "Follow-up", kind_note: "Note",
    type: "Type", summaryLabel: "Summary",
    whatNext: "What happened or what's next?", add: "Add",
    noActivities: "No activities yet.", due: "Due",
    markDone: 'Mark "{summary}" as done',

    dashboardTitle: "Dashboard", loadingDashboard: "Loading dashboard…",
    kpiTasks: "Tasks", kpiFinished: "Tasks finished", kpiOpenDeals: "Open deals",
    kpiPipeline: "In the pipeline", kpiWon: "Won so far", kpiWinRate: "Win rate",
    chartTasks: "Tasks by status", chartDeals: "Deal revenue by stage",
    chartMonthly: "Won revenue per month",
    nothingWon: "Nothing won yet. Move a deal to Won in the CRM pipeline and it shows up here.",
    seriesTasks: "Tasks", seriesRevenue: "Revenue",
  },

  ar: {
    brand: "Recrova Talent",
    navDashboard: "لوحة المعلومات", navTasks: "المهام", navCrm: "إدارة العملاء",
    signOut: "تسجيل الخروج", loading: "جارٍ التحميل…",
    switchLang: "English", switchLangLabel: "التبديل إلى الإنجليزية",

    signIn: "تسجيل الدخول",
    loginLead: "مهامك وعملاؤك وصفقاتك في مكان واحد.",
    username: "اسم المستخدم", password: "كلمة المرور",
    signingIn: "جارٍ تسجيل الدخول…",
    wrongLogin: "اسم المستخدم أو كلمة المرور غير صحيحة.",

    welcome: "أهلًا بعودتك يا {name}.",
    summary: "{pending} قيد الانتظار، {active} نشطة، {finished} منتهية.",
    taskTitle: "عنوان المهمة", description: "الوصف (اختياري)",
    dueDate: "تاريخ الاستحقاق", priority: "الأولوية",
    priorityOption: "أولوية {label}",
    addTask: "إضافة مهمة", searchTasks: "ابحث في المهام",
    allStatuses: "كل الحالات", allPriorities: "كل الأولويات",
    filterStatus: "تصفية حسب الحالة", filterPriority: "تصفية حسب الأولوية",
    loadingTasks: "جارٍ تحميل المهام…", noTasks: "لا توجد مهام.",
    thTask: "المهمة", thStatus: "الحالة", thPriority: "الأولوية", thDue: "الاستحقاق",
    overdue: "متأخرة", delete: "حذف",
    statusOf: "حالة {title}", priorityOf: "أولوية {title}",
    status_pending: "قيد الانتظار", status_active: "نشطة", status_finished: "منتهية",
    priority_low: "منخفضة", priority_medium: "متوسطة", priority_high: "عالية",

    crmTitle: "إدارة العملاء", pipeline: "مسار المبيعات", customers: "العملاء",
    oppPlaceholder: "فرصة جديدة، مثل: تصميم موقع",
    oppTitle: "عنوان الفرصة", noCustomer: "بدون عميل", customer: "العميل",
    expectedRevenue: "الإيراد المتوقع", addOpportunity: "إضافة فرصة",
    stageOf: "مرحلة {title}", dropHere: "اسحب صفقة إلى هنا",
    wonRevenue: "الإيراد المحقق", yourEarnings: "أرباحك ({rate}%)",
    earn: "ربحك {amount}",
    stage_new: "جديدة", stage_qualified: "مؤهلة", stage_proposal: "عرض سعر",
    stage_won: "رابحة", stage_lost: "خاسرة",
    name: "الاسم", company: "الشركة", email: "البريد الإلكتروني", phone: "الهاتف",
    addCustomer: "إضافة عميل",
    noCustomers: "لا يوجد عملاء بعد. أضف أول عميل من النموذج أعلاه.",

    close: "إغلاق", activitiesFor: "أنشطة {title}",
    kind_call: "مكالمة", kind_meeting: "اجتماع", kind_followup: "متابعة", kind_note: "ملاحظة",
    type: "النوع", summaryLabel: "الملخص",
    whatNext: "ماذا حدث أو ما الخطوة التالية؟", add: "إضافة",
    noActivities: "لا توجد أنشطة بعد.", due: "الاستحقاق",
    markDone: 'تحديد "{summary}" كمنجز',

    dashboardTitle: "لوحة المعلومات", loadingDashboard: "جارٍ تحميل لوحة المعلومات…",
    kpiTasks: "المهام", kpiFinished: "المهام المنتهية", kpiOpenDeals: "الصفقات المفتوحة",
    kpiPipeline: "في المسار", kpiWon: "المحقق حتى الآن", kpiWinRate: "نسبة الفوز",
    chartTasks: "المهام حسب الحالة", chartDeals: "إيراد الصفقات حسب المرحلة",
    chartMonthly: "الإيراد المحقق شهريًا",
    nothingWon: "لا توجد صفقات رابحة بعد. انقل صفقة إلى «رابحة» في مسار المبيعات لتظهر هنا.",
    seriesTasks: "المهام", seriesRevenue: "الإيراد",
  },
};

const I18nContext = createContext(null);

export function I18nProvider({ children }) {
  const [lang, setLang] = useState(() => {
    try {
        return localStorage.getItem("lang") === "en" ? "en" : "ar";
    } catch {
      return "en";
    }
  });

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    try {
      localStorage.setItem("lang", lang);
    } catch {
      /* storage can be unavailable; the choice just won't be remembered */
    }
  }, [lang]);

  const locale = lang === "ar" ? "ar-EG" : "en-US";

  const t = (key, vars) => {
    let s = STRINGS[lang][key] ?? STRINGS.en[key] ?? key;
    if (vars) {
      for (const k of Object.keys(vars)) s = s.replace(`{${k}}`, vars[k]);
    }
    return s;
  };

  const money = (n) =>
    new Intl.NumberFormat(locale, {
      style: "currency", currency: "USD", maximumFractionDigits: 0,
    }).format(Number(n) || 0);

  const money2 = (n) =>
    new Intl.NumberFormat(locale, {
      style: "currency", currency: "USD",
      minimumFractionDigits: 2, maximumFractionDigits: 2,
    }).format(Number(n) || 0);

  const formatDate = (iso) =>
    new Date(`${iso.slice(0, 10)}T00:00:00`).toLocaleDateString(locale);

  const value = {
    lang, t, locale, money, money2, formatDate,
    toggleLang: () => setLang(lang === "ar" ? "en" : "ar"),
  };

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export const useI18n = () => useContext(I18nContext);