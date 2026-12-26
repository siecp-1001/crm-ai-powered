import { useI18n } from "./i18n.jsx";
import { useX } from "./shellText.js";

export const JOB_TYPES = ["full_time", "part_time", "contract", "internship"];
export const WORK_MODES = ["onsite", "hybrid", "remote"];
export const CURRENCIES = ["EGP", "USD", "EUR", "GBP", "SAR", "AED"];

const MORE = {
  en: {
    messagesTitle: "Messages", searchChats: "Search conversations",
    noChats: "No conversations yet. Open someone's profile and press Message.",
    pickChat: "Choose a conversation to start chatting.", convos: "Conversations",
    writeMessage: "Write a message…", attachFile: "Attach a file", removeFile: "Remove file",
    seen: "Seen", sent: "Sent", deleteMsg: "Delete", confirmDeleteMsg: "Delete this message?",
    photoMsg: "Photo", fileMsg: "File", youPrefix: "You: ", messageBtn: "Message",
    blockPerson: "Block", unblockPerson: "Unblock",
    confirmBlock: "Block this person? You won't be able to message each other.",
    blockedByYou: "You blocked this person. Unblock them to send messages.",
    blockedMe: "You can't message this person.",
    fileTooBig: "The file must be 10 MB or smaller.",
    fileType: "Allowed files: photos (JPG, PNG, WebP), PDF, Word and Excel.",
    noBlocked: "You haven't blocked anyone.",
    jobsTitle: "Jobs", searchJobs: "Search jobs", allTypes: "All types", allModes: "All work types",
    myJobs: "My jobs", allJobs: "All jobs",
    type_full_time: "Full-time", type_part_time: "Part-time", type_contract: "Contract",
    type_internship: "Internship", mode_onsite: "On-site", mode_hybrid: "Hybrid", mode_remote: "Remote",
    apply: "Apply", applied: "Applied ✓", applyExternal: "Apply ↗", jobClosed: "No longer accepting applications",
    closeJob: "Close", reopenJob: "Reopen", editJob: "Edit", deleteJob: "Delete",
    applicantsN: "{n} applicants", applicantsTitle: "Applicants", noApplicants: "No applicants yet.",
    noJobsFound: "No jobs found.", seeMore: "See more", seeLess: "See less", postedBy: "Posted by",
    confirmDeleteJob: "Delete this job?", postJobTitle: "Post a job", editJobTitle: "Edit job",
    fJobTitle: "Job title", fCompany: "Company", fLocation: "Location", fWorkMode: "Work type",
    fNotSpecified: "Not specified", fType: "Type", fSalary: "Salary range (optional)",
    from: "From", to: "To", perMonth: "per month", perYear: "per year", fCurrency: "Currency",
    fPeriod: "Period", fDescription: "Description", fApply: "How to apply",
    fApplyHint: "Type platform to receive applications here, or paste an https link or an email address.",
    publish: "Publish", salaryInvalid: "Enter valid salary numbers.",
    alertApply: "{name} applied to your job.",
  },
  ar: {
    messagesTitle: "الرسائل", searchChats: "ابحث في المحادثات",
    noChats: "لا توجد محادثات بعد. افتح ملف شخص واضغط «راسل».",
    pickChat: "اختر محادثة لتبدأ.", convos: "المحادثات",
    writeMessage: "اكتب رسالة…", attachFile: "إرفاق ملف", removeFile: "إزالة الملف",
    seen: "تمت المشاهدة", sent: "تم الإرسال", deleteMsg: "حذف", confirmDeleteMsg: "هل تريد حذف هذه الرسالة؟",
    photoMsg: "صورة", fileMsg: "ملف", youPrefix: "أنت: ", messageBtn: "راسل",
    blockPerson: "حظر", unblockPerson: "إلغاء الحظر",
    confirmBlock: "هل تريد حظر هذا الشخص؟ لن تتمكنا من المراسلة.",
    blockedByYou: "لقد حظرت هذا الشخص. ألغِ الحظر لترسل رسائل.",
    blockedMe: "لا يمكنك مراسلة هذا الشخص.",
    fileTooBig: "يجب ألا يزيد حجم الملف عن 10 ميجابايت.",
    fileType: "الملفات المسموحة: صور (JPG وPNG وWebP) وPDF وWord وExcel.",
    noBlocked: "لم تحظر أحدًا.",
    jobsTitle: "الوظائف", searchJobs: "ابحث عن وظيفة", allTypes: "كل الأنواع", allModes: "كل أنواع العمل",
    myJobs: "وظائفي", allJobs: "كل الوظائف",
    type_full_time: "دوام كامل", type_part_time: "دوام جزئي", type_contract: "عقد",
    type_internship: "تدريب", mode_onsite: "من المقر", mode_hybrid: "هجين", mode_remote: "عن بُعد",
    apply: "تقديم", applied: "تم التقديم ✓", applyExternal: "تقديم ↗", jobClosed: "لم تعد تقبل الطلبات",
    closeJob: "إغلاق", reopenJob: "إعادة فتح", editJob: "تعديل", deleteJob: "حذف",
    applicantsN: "{n} متقدم", applicantsTitle: "المتقدمون", noApplicants: "لا يوجد متقدمون بعد.",
    noJobsFound: "لا توجد وظائف.", seeMore: "عرض المزيد", seeLess: "عرض أقل", postedBy: "نشرها",
    confirmDeleteJob: "هل تريد حذف هذه الوظيفة؟", postJobTitle: "نشر وظيفة", editJobTitle: "تعديل الوظيفة",
    fJobTitle: "المسمى الوظيفي", fCompany: "الشركة", fLocation: "الموقع", fWorkMode: "نوع العمل",
    fNotSpecified: "غير محدد", fType: "النوع", fSalary: "الراتب (اختياري)",
    from: "من", to: "إلى", perMonth: "شهريًا", perYear: "سنويًا", fCurrency: "العملة",
    fPeriod: "الفترة", fDescription: "الوصف", fApply: "طريقة التقديم",
    fApplyHint: "اكتب platform لاستقبال الطلبات هنا، أو الصق رابط https أو بريدًا إلكترونيًا.",
    publish: "نشر", salaryInvalid: "أدخل أرقام راتب صحيحة.",
    alertApply: "قدّم {name} على وظيفتك.",
  },
};

export function useM() {
  const { lang } = useI18n();
  const base = useX();
  return { ...base, ...(MORE[lang] || MORE.en) };
}