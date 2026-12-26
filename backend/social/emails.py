import logging
import threading

from django.conf import settings
from django.core.mail import EmailMultiAlternatives
from django.utils.html import escape

log = logging.getLogger(__name__)


def _send(to, name, kind):
    site = settings.SITE_URL.rstrip("/")
    name = " ".join(str(name).split())[:120]
    company = kind == "company"
    what_en = ("post your jobs and find the right people" if company
               else "build your profile, grow your network and find your next job")
    what_ar = ("انشر وظائفك وابحث عن الكفاءات المناسبة" if company
               else "أنشئ ملفك المهني ووسّع شبكتك وابحث عن وظيفتك القادمة")
    subject = "Welcome to Recrova Talent | أهلاً بك في Recrova Talent"

    text = (
        f"Hello {name},\n\nYour Recrova Talent account is ready. "
        f"You can now {what_en}.\n\nOpen the app: {site}\n\n"
        "If you didn't create this account, you can ignore this email.\n\n---\n\n"
        f"أهلاً {name}،\n\nتم إنشاء حسابك في Recrova Talent. يمكنك الآن أن {what_ar}.\n\n"
        f"افتح التطبيق: {site}\n\nإذا لم تنشئ هذا الحساب فتجاهل هذه الرسالة.\n"
    )
    n = escape(name)
    html = f"""
<div style="font-family:Segoe UI,Tahoma,Arial,sans-serif;max-width:520px;margin:auto;color:#12104f">
  <div style="background:linear-gradient(110deg,#0f0b4a,#21136a);color:#fff;padding:22px;border-radius:14px 14px 0 0">
    <b style="font-size:20px">Recrova <span style="font-weight:400;color:#c9b2ff">Talent</span></b>
  </div>
  <div style="border:1px solid #e7e3f0;border-top:0;padding:22px;border-radius:0 0 14px 14px">
    <p>Hello <b>{n}</b>,</p>
    <p>Your account is ready. You can now {escape(what_en)}.</p>
    <p><a href="{escape(site)}" style="background:#5b2de8;color:#fff;padding:11px 22px;border-radius:999px;text-decoration:none;font-weight:600;display:inline-block">Open Recrova Talent</a></p>
    <hr style="border:0;border-top:1px solid #e7e3f0;margin:22px 0">
    <div dir="rtl" style="text-align:right">
      <p>أهلاً <b>{n}</b>،</p>
      <p>تم إنشاء حسابك. يمكنك الآن أن {escape(what_ar)}.</p>
      <p><a href="{escape(site)}" style="background:#5b2de8;color:#fff;padding:11px 22px;border-radius:999px;text-decoration:none;font-weight:600;display:inline-block">افتح Recrova Talent</a></p>
    </div>
    <p style="color:#6d658b;font-size:12px;margin-top:18px">If you didn't create this account, you can ignore this email. · إذا لم تنشئ هذا الحساب فتجاهل هذه الرسالة.</p>
  </div>
</div>"""
    msg = EmailMultiAlternatives(subject, text, settings.DEFAULT_FROM_EMAIL, [to])
    msg.attach_alternative(html, "text/html")
    msg.send()


def send_welcome(email, name, kind):
    """Runs in the background, so a slow mail server never delays sign-up."""
    def run():
        try:
            _send(email, name, kind)
        except Exception:
            log.exception("Could not send the welcome email to %s", email)

    threading.Thread(target=run, daemon=True).start()