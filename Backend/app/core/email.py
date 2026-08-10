import logging
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from app.config import settings

logger = logging.getLogger(__name__)

def send_otp_email(email: str, otp_code: str, purpose: str = "Verification") -> bool:
    """
    Sends an OTP verification email to the user.
    If SMTP parameters are configured, sends via smtplib.
    Otherwise, logs the OTP code clearly in console/logger.
    """
    subject = f"FleetFlow - Your Verification Code is {otp_code}"
    
    html_content = f"""
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <style>
        body {{ font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #0f172a; color: #f8fafc; margin: 0; padding: 40px 20px; }}
        .container {{ max-width: 500px; margin: 0 auto; background: #1e293b; border-radius: 16px; border: 1px solid #334155; padding: 32px; box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.5); }}
        .logo {{ display: flex; align-items: center; justify-content: center; font-size: 24px; font-weight: 800; color: #6366f1; margin-bottom: 24px; text-transform: uppercase; letter-spacing: 1px; }}
        .title {{ font-size: 20px; font-weight: 700; color: #ffffff; text-align: center; margin-bottom: 12px; }}
        .text {{ font-size: 14px; color: #94a3b8; text-align: center; margin-bottom: 24px; line-height: 1.6; }}
        .otp-box {{ background: linear-gradient(135deg, rgba(99, 102, 241, 0.15), rgba(6, 182, 212, 0.15)); border: 2px dashed #6366f1; border-radius: 12px; padding: 20px; text-align: center; margin-bottom: 24px; }}
        .otp-code {{ font-size: 36px; font-weight: 800; letter-spacing: 8px; color: #38bdf8; font-family: monospace; text-shadow: 0 0 10px rgba(56, 189, 248, 0.4); }}
        .footer {{ font-size: 12px; color: #64748b; text-align: center; border-top: 1px solid #334155; padding-top: 20px; margin-top: 20px; }}
      </style>
    </head>
    <body>
      <div class="container">
        <div class="logo">🚚 FleetFlow</div>
        <div class="title">Email Verification Code</div>
        <div class="text">Use the following 6-digit code to complete your {purpose.lower()} request for account <strong>{email}</strong>. This code will expire in {settings.OTP_EXPIRE_MINUTES} minutes.</div>
        <div class="otp-box">
          <div class="otp-code">{otp_code}</div>
        </div>
        <div class="text">If you did not request this code, please ignore this email.</div>
        <div class="footer">&copy; {settings.PROJECT_NAME}. Secure Access Control.</div>
      </div>
    </body>
    </html>
    """

    # Always log for development convenience
    print(f"\n=======================================================")
    print(f"[FleetFlow OTP MAIL SINK] Target: {email}")
    print(f"[FleetFlow OTP MAIL SINK] Purpose: {purpose}")
    print(f"[FleetFlow OTP MAIL SINK] OTP CODE: {otp_code}")
    print(f"=======================================================\n")
    logger.info(f"OTP Code for {email}: {otp_code}")

    if not settings.SMTP_SERVER or not settings.SMTP_USER:
        # SMTP not configured - development mode fallback succeeds automatically
        return True

    try:
        from_email = settings.EMAILS_FROM_EMAIL or settings.SMTP_USER or "noreply@fleetflow.com"
        msg = MIMEMultipart("alternative")
        msg["Subject"] = subject
        msg["From"] = from_email
        msg["To"] = email

        part = MIMEText(html_content, "html")
        msg.attach(part)

        if settings.SMTP_PORT == 465:
            with smtplib.SMTP_SSL(settings.SMTP_SERVER, settings.SMTP_PORT) as server:
                if settings.SMTP_USER and settings.SMTP_PASSWORD:
                    server.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
                server.sendmail(from_email, [email], msg.as_string())
        else:
            with smtplib.SMTP(settings.SMTP_SERVER, settings.SMTP_PORT) as server:
                if settings.SMTP_TLS:
                    server.starttls()
                if settings.SMTP_USER and settings.SMTP_PASSWORD:
                    server.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
                server.sendmail(from_email, [email], msg.as_string())
        return True

    except Exception as e:
        logger.error(f"Failed to send email to {email}: {str(e)}")
        print(f"SMTP Delivery Error: {str(e)}")
        return False


def send_role_approval_email(
    approver_email: str,
    approver_name: str,
    new_user_email: str,
    new_user_name: str,
    otp_code: str,
) -> bool:
    """
    Notify an Admin/FleetManager that a new user registered and needs a role.
    Includes a personal OTP the approver must submit with their approval.
    """
    subject = f"[FleetFlow] New User Pending Approval: {new_user_name}"

    html_content = f"""
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <style>
        body {{ font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background:#0f172a; color:#f8fafc; margin:0; padding:40px 20px; }}
        .c {{ max-width:520px; margin:0 auto; background:#1e293b; border-radius:16px; border:1px solid #334155; padding:32px; }}
        .logo {{ font-size:22px; font-weight:800; color:#6366f1; text-align:center; margin-bottom:20px; }}
        .badge {{ display:inline-block; background:rgba(99,102,241,0.15); border:1px solid rgba(99,102,241,0.3); color:#818cf8; padding:4px 14px; border-radius:20px; font-size:13px; font-weight:700; }}
        .user-box {{ background:rgba(6,182,212,0.08); border:1px solid rgba(6,182,212,0.3); border-radius:12px; padding:16px; margin:20px 0; }}
        .otp-box {{ background:linear-gradient(135deg,rgba(99,102,241,0.15),rgba(6,182,212,0.15)); border:2px dashed #6366f1; border-radius:12px; padding:18px; text-align:center; margin:20px 0; }}
        .otp-code {{ font-size:34px; font-weight:800; letter-spacing:8px; color:#38bdf8; font-family:monospace; }}
        .footer {{ font-size:12px; color:#64748b; text-align:center; border-top:1px solid #334155; padding-top:18px; margin-top:18px; }}
        p {{ font-size:14px; color:#94a3b8; line-height:1.6; margin:0 0 12px; }}
      </style>
    </head>
    <body>
      <div class="c">
        <div class="logo">🚚 FleetFlow</div>
        <p>Hi <strong style="color:#f1f5f9">{approver_name}</strong>,</p>
        <p>A new user has registered on FleetFlow and is awaiting role assignment:</p>
        <div class="user-box">
          <p style="margin:0"><strong>Name:</strong> {new_user_name}</p>
          <p style="margin:4px 0 0"><strong>Email:</strong> {new_user_email}</p>
        </div>
        <p>To approve and assign their role, use your <strong>personal approval OTP</strong> below in the Admin Panel → Pending Users section:</p>
        <div class="otp-box">
          <div style="font-size:12px;color:#94a3b8;margin-bottom:8px;text-transform:uppercase;letter-spacing:0.1em">Your Approval OTP</div>
          <div class="otp-code">{otp_code}</div>
          <div style="font-size:12px;color:#64748b;margin-top:8px">Valid for {settings.OTP_EXPIRE_MINUTES} minutes</div>
        </div>
        <p>If you did not expect this notification or the user is unrecognised, you may ignore this email.</p>
        <div class="footer">&copy; {settings.PROJECT_NAME} — Secure Role Management</div>
      </div>
    </body>
    </html>
    """

    print(f"\n=======================================================")
    print(f"[FleetFlow ROLE APPROVAL] New User: {new_user_name} ({new_user_email})")
    print(f"[FleetFlow ROLE APPROVAL] Notify Approver: {approver_email}")
    print(f"[FleetFlow ROLE APPROVAL] Approver OTP: {otp_code}")
    print(f"=======================================================\n")
    logger.info(f"Role approval OTP for {approver_email} (new user={new_user_email}): {otp_code}")

    if not settings.SMTP_SERVER or not settings.SMTP_USER:
        return True

    try:
        from_email = settings.EMAILS_FROM_EMAIL or settings.SMTP_USER or "noreply@fleetflow.com"
        msg = MIMEMultipart("alternative")
        msg["Subject"] = subject
        msg["From"] = from_email
        msg["To"] = approver_email

        msg.attach(MIMEText(html_content, "html"))

        if settings.SMTP_PORT == 465:
            with smtplib.SMTP_SSL(settings.SMTP_SERVER, settings.SMTP_PORT) as server:
                if settings.SMTP_USER and settings.SMTP_PASSWORD:
                    server.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
                server.sendmail(from_email, [approver_email], msg.as_string())
        else:
            with smtplib.SMTP(settings.SMTP_SERVER, settings.SMTP_PORT) as server:
                if settings.SMTP_TLS:
                    server.starttls()
                if settings.SMTP_USER and settings.SMTP_PASSWORD:
                    server.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
                server.sendmail(from_email, [approver_email], msg.as_string())
        return True
    except Exception as e:
        logger.error(f"Failed to send role approval email to {approver_email}: {str(e)}")
        return False
