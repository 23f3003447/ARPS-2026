import os
from fastapi_mail import FastMail, MessageSchema, ConnectionConfig, MessageType
from dotenv import load_dotenv
from pydantic import EmailStr
import logging
from html import escape
from utils.security import decrypt_data

load_dotenv()

def str_to_bool(value):
    return str(value).lower() in ["true", "1", "yes"]

conf = ConnectionConfig(
    MAIL_USERNAME=os.getenv("MAIL_USERNAME"),
    MAIL_PASSWORD=os.getenv("MAIL_PASSWORD"),
    MAIL_FROM=os.getenv("MAIL_FROM"),
    MAIL_PORT=int(os.getenv("MAIL_PORT", 465)),
    MAIL_SERVER=os.getenv("MAIL_SERVER"),

    MAIL_STARTTLS=str_to_bool(os.getenv("MAIL_STARTTLS")),
    MAIL_SSL_TLS=str_to_bool(os.getenv("MAIL_SSL_TLS")),

    USE_CREDENTIALS=True,
    VALIDATE_CERTS=False
)

async def send_p_registration_email(
    email_to: EmailStr,
    full_name: str,
    password: str
):
    html = f"""
    <html>
        <body style="font-family: Arial;">
            <div style="max-width:600px;margin:auto;padding:20px;border:1px solid #ddd;border-radius:10px;">
                
                <h2 style="color:#1e3a8a;">Welcome to AR System 🙏</h2>

                <p>Namaste <b>{full_name}</b>,</p>

                <p>Your registration has been <b>successfully submitted</b>.</p>

                <div style="background:#fef9c3;padding:15px;border-radius:5px;margin:20px 0;">
                    <p><b>Status:</b> ⏳ Approval Pending</p>
                    <p>Your application is currently under review by the admin team.</p>
                </div>

                <div style="background:#f3f4f6;padding:15px;border-radius:5px;margin:20px 0;">
                    <p><b>Login Credentials:</b></p>
                    <p>Email: {email_to}</p>
                    <p>Password: <b>{password}</b></p>
                </div>

                <p>You will receive another email once your application is approved or rejected.</p>

                <p>Thank you for your patience 🙏</p>

                <hr>
                <p style="font-size:12px;color:gray;">AR System</p>
            </div>
        </body>
    </html>
    """

    message = MessageSchema(
        subject="AR Registration Received ⏳",
        recipients=[email_to],
        body=html,
        subtype=MessageType.html
    )

    fm = FastMail(conf)

    try:
        await fm.send_message(message)
        print(f"✅ Registration (pending) email sent to {email_to}")
    except Exception as e:
        print(f"❌ Registration email failed: {e}")

async def send_recovery_email(
    email_to: EmailStr,
    full_name: str,
    reset_link: str
):
    html = f"""
    <html>
        <body style="font-family: Arial;">
            <div style="max-width:600px;margin:auto;padding:20px;border:1px solid #ddd;border-radius:10px;">
                
                <h2 style="color:#1e3a8a;">Password Reset Request</h2>

                <p>Namaste <b>{full_name}</b>,</p>

                <p>We received a request to reset your password.</p>

                <div style="text-align:center;margin:30px 0;">
                    <a href="{reset_link}" 
                       style="padding:12px 20px;background:#1e3a8a;color:white;text-decoration:none;border-radius:5px;">
                       Reset Password
                    </a>
                </div>

                <p>This link will expire in <b>15 minutes</b>.</p>

                <p>If you did not request this, please ignore this email.</p>

                <hr>
                <p style="font-size:12px;color:gray;">AR System - Automated Email</p>
            </div>
        </body>
    </html>
    """

    message = MessageSchema(
        subject="AR Password Reset",
        recipients=[email_to],
        body=html,
        subtype=MessageType.html
    )

    fm = FastMail(conf)

    try:
        await fm.send_message(message)
        print(f"✅ Recovery email sent to {email_to}")
    except Exception as e:
        print(f"❌ Recovery email failed: {e}")

async def send_v_registration_email(
    email_to: EmailStr,
    full_name: str
):
    html = f"""
    <html>
        <body style="font-family: Arial;">
            <div style="max-width:600px;margin:auto;padding:20px;border:1px solid #ddd;border-radius:10px;">
                
                <h2 style="color:#1e3a8a;">ARPS Volunteer Registration 🎉</h2>

                <p>Namaste <b>{full_name}</b>,</p>

                <p>Your volunteer registration was successful.</p>

                <div style="background:#fef3c7;padding:15px;border-radius:5px;margin:20px 0;">
                    <p><b>Status:</b> ⏳ Pending Admin Approval</p>
                </div>

                <p>Our team will review your application shortly.</p>

                <p>You will be notified once your account is approved.</p>

                <hr>
                <p style="font-size:12px;color:gray;">AR System</p>
            </div>
        </body>
    </html>
    """

    message = MessageSchema(
        subject="ARPS Volunteer Registration - Pending Approval",
        recipients=[email_to],
        body=html,
        subtype=MessageType.html
    )

    fm = FastMail(conf)

    try:
        await fm.send_message(message)
        print(f"✅ Pending approval email sent to {email_to}")
    except Exception as e:
        print(f"❌ Email failed: {e}")

async def send_approval_email(
    email_to: EmailStr,
    full_name: str,
    role: str = "Volunteer"
):
    html = f"""
    <html>
        <body style="font-family: Arial;">
            <div style="max-width:600px;margin:auto;padding:20px;border:1px solid #ddd;border-radius:10px;">
                
                <h2 style="color:#16a34a;">🎉 Application Approved</h2>

                <p>Namaste <b>{full_name}</b>,</p>

                <p>Congratulations! Your {role.lower()} registration has been <b style="color:green;">approved</b>.</p>

                <div style="background:#dcfce7;padding:15px;border-radius:5px;margin:20px 0;">
                    <p><b>Status:</b> ✅ Approved</p>
                </div>

                <p>You can now log in and access the system.</p>

                <p>We look forward to your contribution 🙏</p>

                <hr>
                <p style="font-size:12px;color:gray;">AR System</p>
            </div>
        </body>
    </html>
    """

    message = MessageSchema(
        subject="AR Registration Approved ✅",
        recipients=[email_to],
        body=html,
        subtype=MessageType.html
    )

    fm = FastMail(conf)

    try:
        await fm.send_message(message)
        print(f"✅ Approval email sent to {email_to}")
    except Exception as e:
        print(f"❌ Approval email failed: {e}")

async def send_rejection_email(
    email_to: EmailStr,
    full_name: str,
    role: str = "Volunteer",
    reason: str = None
):
    reason_block = f"""
        <div style="background:#fee2e2;padding:10px;border-radius:5px;margin-top:10px;">
            <p><b>Reason:</b> {reason}</p>
        </div>
    """ if reason else ""

    html = f"""
    <html>
        <body style="font-family: Arial;">
            <div style="max-width:600px;margin:auto;padding:20px;border:1px solid #ddd;border-radius:10px;">
                
                <h2 style="color:#dc2626;">Application Update</h2>

                <p>Namaste <b>{full_name}</b>,</p>

                <p>Thank you for your interest in joining as a {role.lower()}.</p>

                <p>We regret to inform you that your application has <b style="color:red;">not been approved</b> at this time.</p>

                {reason_block}

                <p>You may contact the admin for further clarification.</p>

                <hr>
                <p style="font-size:12px;color:gray;">AR System</p>
            </div>
        </body>
    </html>
    """

    message = MessageSchema(
        subject="AR Registration Update",
        recipients=[email_to],
        body=html,
        subtype=MessageType.html
    )

    fm = FastMail(conf)

    try:
        await fm.send_message(message)
        print(f"❌ Rejection email sent to {email_to}")
    except Exception as e:
        print(f"❌ Rejection email failed: {e}")

async def send_bulk_email(
    recipient_email: str,
    recipient_name: str,
    subject: str,
    message: str
):
    try:

        html_content = f"""
        <html>
        <body style="margin:0;padding:0;background:#f8fafc;font-family:Arial,sans-serif;">

        <table width="100%" cellpadding="0" cellspacing="0">
        <tr>
        <td align="center" style="padding:40px 20px;">

        <table width="600" cellpadding="0" cellspacing="0"
        style="
        background:#ffffff;
        border-radius:12px;
        border:1px solid #e2e8f0;
        padding:40px;
        ">

        <tr>
        <td>

        <h2 style="
        margin:0 0 20px;
        font-size:24px;
        color:#0f172a;
        ">
        AR 2027
        </h2>

        <p style="
        font-size:15px;
        line-height:1.7;
        color:#334155;
        margin-bottom:20px;
        ">
        Dear {recipient_name},
        </p>

        <p style="
        font-size:15px;
        line-height:1.8;
        color:#475569;
        margin-bottom:30px;
        white-space:pre-line;
        ">
        {message}
        </p>

        <hr style="
        border:none;
        border-top:1px solid #e2e8f0;
        margin:30px 0;
        ">

        <p style="
        font-size:13px;
        color:#94a3b8;
        line-height:1.6;
        ">
        AR 2027 Coordination Team
        </p>

        </td>
        </tr>

        </table>

        </td>
        </tr>
        </table>

        </body>
        </html>
        """

        fm = FastMail(conf)

        message = MessageSchema(
            subject=subject,
            recipients=[recipient_email],
            body=html_content,
            subtype="html"
        )

        await fm.send_message(message)

        print(f"MAIL SENT TO: {recipient_email}")

    except Exception as e:
        print("BULK MAIL ERROR:", str(e))


async def send_visa_notification_email(
    encrypted_email: str,
    full_name: str,
    applicant_name: str,
    is_accompanying: bool = False,
    is_updated: bool = False
):
    try:
        email_to = decrypt_data(encrypted_email)

        if not email_to:
            return

        action = "updated" if is_updated else "uploaded"

        subject = (
            "ARPS 2027 - Visa Updated"
            if is_updated
            else "ARPS 2027 - Visa Uploaded"
        )

        if is_accompanying:
            description = (
                f"The visa document for your accompanying person "
                f"<b>{escape(applicant_name)}</b> has been "
                f"successfully {action}."
            )
            navigation = "Accompanying People"
        else:
            description = (
                f"Your visa document has been "
                f"successfully {action}."
            )
            navigation = "Visa Status"

        html = f"""
        <html>
            <body style="font-family: Arial, sans-serif;">
                <div style="
                    max-width:600px;
                    margin:auto;
                    padding:25px;
                    border:1px solid #ddd;
                    border-radius:12px;
                ">
                    <h2 style="color:#1d4ed8;">
                        ARPS 2027 - Visa Notification
                    </h2>

                    <p>Namaste <b>{escape(full_name)}</b>,</p>

                    <p>{description}</p>

                    <div style="
                        background:#dcfce7;
                        padding:15px;
                        border-radius:8px;
                        margin:20px 0;
                    ">
                        <p><b>Applicant:</b>
                            {escape(applicant_name)}
                        </p>

                        <p><b>Visa Status:</b> Approved</p>

                        <p><b>Document:</b>
                            {action.capitalize()}
                        </p>
                    </div>

                    <p>
                        Please log in to the AR Portal
                        and navigate to
                        <b>Dashboard &rarr; {navigation}</b>
                        to view or download the visa document.
                    </p>

                    <p>
                        Please verify the details mentioned
                        in the visa document.
                    </p>

                    <p>
                        Regards,<br>
                        ARPS 2027 Visa Team
                    </p>

                    <hr>

                    <p style="font-size:12px;color:gray;">
                        This is an automated email.
                        Please do not reply.
                    </p>
                </div>
            </body>
        </html>
        """

        message = MessageSchema(
            subject=subject,
            recipients=[email_to],
            body=html,
            subtype=MessageType.html
        )

        fm = FastMail(conf)

        await fm.send_message(message)

    except Exception:
        logging.getLogger(__name__).exception(
            "Unable to send visa notification email"
        )

async def send_visa_issue_email(
    encrypted_email: str,
    participant_name: str,
    applicant_name: str,
    issue_id: int,
    subject: str,
    message: str
):
    try:
        email_to = decrypt_data(encrypted_email)

        if not email_to:
            return

        safe_message = escape(message).replace(
            "\n", "<br>"
        )

        html = f"""
        <html>
        <body style="font-family:Arial,sans-serif;">
            <div style="
                max-width:600px;
                margin:auto;
                padding:25px;
                border:1px solid #ddd;
                border-radius:12px;
            ">
                <h2 style="color:#dc2626;">
                    ARPS 2027 - Visa Issue
                </h2>

                <p>
                    Namaste
                    <b>{escape(participant_name)}</b>,
                </p>

                <p>
                    The Visa Team has identified an issue
                    with a visa application.
                </p>

                <div style="
                    background:#fef2f2;
                    padding:15px;
                    border-radius:8px;
                ">
                    <p>
                        <b>Issue ID:</b> #{issue_id}
                    </p>

                    <p>
                        <b>Applicant:</b>
                        {escape(applicant_name)}
                    </p>

                    <p>
                        <b>Subject:</b> {escape(subject)}
                    </p>

                    <p><b>Issue Details:</b></p>

                    <p>{safe_message}</p>
                </div>

                <p>
                    Please log in to the AR Portal and
                    navigate to <b>Visa Issues</b> on your
                    participant dashboard.
                </p>

                <p>
                    You can reupload the required documents
                    from the issue notification.
                </p>

                <p>
                    Regards,<br>
                    ARPS 2027 Visa Team
                </p>
            </div>
        </body>
        </html>
        """

        mail = MessageSchema(
            subject=f"ARPS 2027 - Visa Issue: {subject}",
            recipients=[email_to],
            body=html,
            subtype=MessageType.html
        )

        await FastMail(conf).send_message(mail)

    except Exception:
        logging.getLogger(__name__).exception(
            "Unable to send visa issue email"
        )