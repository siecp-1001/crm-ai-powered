import { useI18n } from "./i18n.jsx";

const TEXT = {
  en: {
    sharePlaceholder: "Share an update…", post: "Post", posting: "Posting…",
    photo: "Photo", removePhoto: "Remove photo",
    imageTooBig: "The photo must be 3 MB or smaller.", imageType: "Use a JPG, PNG or WebP photo.",
    noPosts: "No posts yet. Be the first to post.", noSaved: "You haven't saved any posts yet.",
    loadMore: "Load more", loading: "Loading…", tabAll: "All", tabSaved: "Saved",
    like: "Like", comment: "Comment", repost: "Repost", save: "Save", saved: "Saved",
    deleteLabel: "Delete", confirmDeletePost: "Delete this post?",
    confirmDeleteComment: "Delete this comment?",
    writeComment: "Write a comment…", send: "Send", noComments: "No comments yet.",
    searchPlaceholder: "Search people and companies", tabPeople: "People", tabCompanies: "Companies",
    follow: "Follow", followingBtn: "Following", followBack: "Follow back", noResults: "No results.",
    person: "Person", company: "Company", verified: "Verified",
    editProfile: "Edit profile", name: "Name", headline: "Headline", about: "About",
    location: "Location", openToWork: "Open to work", changePhoto: "Change photo",
    removeAvatar: "Remove photo", saveBtn: "Save", cancel: "Cancel",
    followers: "followers", followingLabel: "following", postsTitle: "Posts",
    notFound: "This profile was not found.", noPostsProfile: "No posts yet.",
    alertLike: "{name} liked your post.", alertComment: "{name} commented on your post.",
    alertRepost: "{name} reposted your post.", alertFollow: "{name} started following you.",
    noAlerts: "No notifications yet.",
  },
  ar: {
    sharePlaceholder: "شارك تحديثًا…", post: "نشر", posting: "جارٍ النشر…",
    photo: "صورة", removePhoto: "حذف الصورة",
    imageTooBig: "يجب ألا يزيد حجم الصورة عن 3 ميجابايت.", imageType: "استخدم صورة بصيغة JPG أو PNG أو WebP.",
    noPosts: "لا توجد منشورات بعد. كن أول من ينشر.", noSaved: "لم تحفظ أي منشور بعد.",
    loadMore: "عرض المزيد", loading: "جارٍ التحميل…", tabAll: "الكل", tabSaved: "المحفوظات",
    like: "إعجاب", comment: "تعليق", repost: "إعادة نشر", save: "حفظ", saved: "محفوظ",
    deleteLabel: "حذف", confirmDeletePost: "هل تريد حذف هذا المنشور؟",
    confirmDeleteComment: "هل تريد حذف هذا التعليق؟",
    writeComment: "اكتب تعليقًا…", send: "إرسال", noComments: "لا توجد تعليقات بعد.",
    searchPlaceholder: "ابحث عن أشخاص وشركات", tabPeople: "أشخاص", tabCompanies: "شركات",
    follow: "متابعة", followingBtn: "تتابعه", followBack: "متابعة بالمثل", noResults: "لا توجد نتائج.",
    person: "شخص", company: "شركة", verified: "موثّق",
    editProfile: "تعديل الملف", name: "الاسم", headline: "العنوان المهني", about: "نبذة",
    location: "الموقع", openToWork: "أبحث عن عمل", changePhoto: "تغيير الصورة",
    removeAvatar: "حذف الصورة", saveBtn: "حفظ", cancel: "إلغاء",
    followers: "متابع", followingLabel: "يتابع", postsTitle: "المنشورات",
    notFound: "لم يتم العثور على هذا الملف.", noPostsProfile: "لا توجد منشورات بعد.",
    alertLike: "أعجب {name} بمنشورك.", alertComment: "علّق {name} على منشورك.",
    alertRepost: "أعاد {name} نشر منشورك.", alertFollow: "بدأ {name} متابعتك.",
    noAlerts: "لا توجد إشعارات بعد.",
  },
};

export function useS() {
  const { lang } = useI18n();
  return TEXT[lang] || TEXT.en;
}

export function timeAgo(iso, locale) {
  const secs = Math.round((new Date(iso).getTime() - Date.now()) / 1000);
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
  const units = [["year", 31536000], ["month", 2592000], ["day", 86400], ["hour", 3600], ["minute", 60]];
  for (const [unit, size] of units) {
    if (Math.abs(secs) >= size) return rtf.format(Math.round(secs / size), unit);
  }
  return rtf.format(0, "second");
}