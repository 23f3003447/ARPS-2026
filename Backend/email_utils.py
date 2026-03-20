# email_utils.py

import os
from fastapi_mail import FastMail, MessageSchema, ConnectionConfig, MessageType
from dotenv import load_dotenv
from pydantic import EmailStr

load_dotenv()

# =========================
# 📧 EMAIL CONFIG (PORT 465)
# =========================
# Configuration Wrapper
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


# =========================
# 📩 REGISTRATION EMAIL
# =========================
async def send_registration_email(
    email_to: EmailStr,
    full_name: str,
    password: str
):
    html = f"""
    <html>
        <body style="font-family: Arial;">
            <div style="max-width:600px;margin:auto;padding:20px;border:1px solid #ddd;border-radius:10px;">
                
                <h2 style="color:#1e3a8a;">Welcome to ARPS Event 🎉</h2>

                <p>Namaste <b>{full_name}</b>,</p>

                <p>Your registration was successful.</p>

                <div style="background:#f3f4f6;padding:15px;border-radius:5px;margin:20px 0;">
                    <p><b>Login Credentials:</b></p>
                    <p>Email: {email_to}</p>
                    <p>Password: <b>{password}</b></p>
                </div>

                <p>Please keep this information safe.</p>

                <hr>
                <p style="font-size:12px;color:gray;">ARPS System</p>
            </div>
        </body>
    </html>
    """

    message = MessageSchema(
        subject="ARPS Registration Successful",
        recipients=[email_to],
        body=html,
        subtype=MessageType.html
    )

    fm = FastMail(conf)

    try:
        await fm.send_message(message)
        print(f"✅ Registration email sent to {email_to}")
    except Exception as e:
        print(f"❌ Registration email failed: {e}")


# =========================
# 🔐 RECOVERY EMAIL
# =========================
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
                <p style="font-size:12px;color:gray;">ARPS System - Automated Email</p>
            </div>
        </body>
    </html>
    """

    message = MessageSchema(
        subject="ARPS Password Reset",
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