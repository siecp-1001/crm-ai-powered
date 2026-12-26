import { useI18n } from "./i18n.jsx";
import { useS } from "./socialText.js";

const EXTRA = {
  en: {
    home: "Home", jobs: "Jobs", postJob: "Post a job", network: "Network",
    search: "Search", messages: "Messages", alerts: "Alerts", menu: "Menu", back: "Back",
    myProfile: "My profile", myNetwork: "My network", jobsLink: "Jobs",
    latestJobs: "Latest jobs", noJobs: "No jobs yet.", viewAllJobs: "View all jobs",
    viewProfile: "View profile", profile: "Profile", settings: "Settings",
    savedItems: "Saved posts", otherLang: "العربية", otherLangCode: "AR",
    logout: "Log out", tools: "Workdesk tools",
    soonTitle: "Coming soon", soonText: "This part isn't ready yet. It will appear here soon.",
    postOptions: "Post options", copyText: "Copy text", copied: "Copied.",
    likedBy1: "Liked by {a}", likedBy2: "Liked by {a} and {b}",
    likedByN: "Liked by {a}, {b} and {n} others", likesOnly: "{n} likes",
    commentsN: "{n} comments",
    setComplete: "Complete your profile setup", setAccount: "Account",
    setSecurity: "Login & security", setPrivacy: "Privacy & visibility",
    setAppearance: "Appearance", setBlocked: "Blocked accounts",
    setContact: "Contact us", setHelp: "Help center",
    themeLight: "Light", themeDark: "Dark", themeSystem: "System (follow device)",
    themeNote: "Saved on this device.",
    accountEmail: "Email", accountType: "Account type",
    curPass: "Current password", newPass: "New password", confirmPass: "Confirm password",
    changePass: "Change password", passMismatch: "The two passwords don't match.",
    passChanged: "Password changed.", passMin: "Use at least 8 characters.",
    passNote: "Changing it signs you out of your other devices.",
  },
  ar: {
    home: "الرئيسية", jobs: "الوظائف", postJob: "نشر وظيفة", network: "الشبكة",
    search: "بحث", messages: "الرسائل", alerts: "التنبيهات", menu: "القائمة", back: "رجوع",
    myProfile: "ملفي الشخصي", myNetwork: "شبكتي", jobsLink: "الوظائف",
    latestJobs: "أحدث الوظائف", noJobs: "لا توجد وظائف بعد.", viewAllJobs: "عرض كل الوظائف",
    viewProfile: "عرض الملف الشخصي", profile: "الملف الشخصي", settings: "الإعدادات",
    savedItems: "المحفوظات", otherLang: "English", otherLangCode: "EN",
    logout: "تسجيل الخروج", tools: "أدوات Workdesk",
    soonTitle: "قريبًا", soonText: "هذا القسم غير جاهز بعد وسيظهر هنا قريبًا.",
    postOptions: "خيارات المنشور", copyText: "نسخ النص", copied: "تم النسخ.",
    likedBy1: "أعجب بـ {a}", likedBy2: "أعجب بـ {a} و{b}",
    likedByN: "أعجب بـ {a} و{b} و{n} آخرين", likesOnly: "{n} إعجاب",
    commentsN: "{n} تعليق",
    setComplete: "أكمل إعداد بروفايلك", setAccount: "الحساب",
    setSecurity: "تسجيل الدخول والأمان", setPrivacy: "الخصوصية والظهور",
    setAppearance: "المظهر", setBlocked: "الحسابات المحظورة",
    setContact: "تواصل معنا", setHelp: "مركز المساعدة",
    themeLight: "فاتح", themeDark: "داكن", themeSystem: "حسب الجهاز",
    themeNote: "يُحفظ على هذا الجهاز.",
    accountEmail: "البريد الإلكتروني", accountType: "نوع الحساب",
    curPass: "كلمة المرور الحالية", newPass: "كلمة المرور الجديدة", confirmPass: "تأكيد كلمة المرور",
    changePass: "تغيير كلمة المرور", passMismatch: "كلمتا المرور غير متطابقتين.",
    passChanged: "تم تغيير كلمة المرور.", passMin: "استخدم 8 أحرف على الأقل.",
    passNote: "تغيير كلمة المرور يسجّل خروجك من أجهزتك الأخرى.",
  },
};

export function useX() {
  const { lang } = useI18n();
  const base = useS();
  return { ...base, ...(EXTRA[lang] || EXTRA.en) };
}