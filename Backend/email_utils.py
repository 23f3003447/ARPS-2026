import os
from fastapi_mail import FastMail, MessageSchema, ConnectionConfig, MessageType
from dotenv import load_dotenv
from pydantic import EmailStr

load_dotenv()

# Configuration Wrapper
conf = ConnectionConfig(
    MAIL_USERNAME=os.getenv("MAIL_USERNAME"),
    MAIL_PASSWORD=os.getenv("MAIL_PASSWORD"),
    MAIL_FROM=os.getenv("MAIL_FROM"),
    MAIL_PORT=int(os.getenv("MAIL_PORT", 465)),
    MAIL_SERVER=os.getenv("MAIL_SERVER"),
    
    # SSL/TLS Logic for Port 465
    MAIL_STARTTLS=os.getenv("MAIL_STARTTLS") == "True", # Should be False
    MAIL_SSL_TLS=os.getenv("MAIL_SSL_TLS") == "True",   # Should be True
    
    USE_CREDENTIALS=True,
    VALIDATE_CERTS=False # Keep this False if you are testing locally to avoid SSL errors
)

async def send_registration_email(email_to: EmailStr, full_name: str, password: str):
    """
    Sends a welcome email with credentials in the background.
    """
    
    html = f"""
    <h3>Welcome to ARPS Event, {full_name}!</h3>
    <p>Your registration was successful.</p>
    <br>
    <p><strong>Your Login Credentials:</strong></p>
    <ul>
        <li><strong>Username:</strong> {email_to}</li>
        <li><strong>Password:</strong> {password}</li>
    </ul>
    <br>
    <p>Please keep this information safe.</p>
    <p>Regards,<br>ARPS Team</p>
    """

    message = MessageSchema(
        subject="ARPS Registration Successful - Your Credentials",
        recipients=[email_to],
        body=html,
        subtype=MessageType.html
    )

    fm = FastMail(conf)
    
    try:
        await fm.send_message(message)
        print(f"Email sent successfully to {email_to}")
    except Exception as e:
        print(f"Failed to send email: {e}")

async def send_recovery_email(email_to: str, full_name: str, recovered_password: str):
    """
    Sends an email to the user reminding them that their password is their Passport Number.
    """
    subject = "ARPS Account Password Recovery"
    
    html_content = f"""
    <html>
        <body style="font-family: Arial, sans-serif; color: #333;">
            <div style="max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #ddd; border-radius: 10px;">
                <h2 style="color: #1e3a8a;">Password Recovery Request</h2>
                <p>Namaste <strong>{full_name}</strong>,</p>
                
                <p>We received a request to recover the password for your ARPS account.</p>
                
                <div style="background-color: #f3f4f6; padding: 15px; border-radius: 5px; margin: 20px 0;">
                    <p style="margin:0; font-size: 14px; color: #555;">Your Login Password is your Passport Number:</p>
                    <p style="margin:5px 0 0 0; font-size: 20px; font-weight: bold; color: #1e3a8a;">{recovered_password}</p>
                </div>

                <p>Please use this passport number to log in.</p>
                <p>If you did not request this, please ignore this email.</p>
                
                <hr style="border: 0; border-top: 1px solid #eee; margin: 20px 0;">
                <p style="font-size: 12px; color: #888;">ARPS Organization - Automated Message</p>
            </div>
        </body>
    </html>
    """

    message = MessageSchema(
        subject=subject,
        recipients=[email_to],
        body=html_content,
        subtype="html"
    )

    fm = FastMail(conf)
    try:
        await fm.send_message(message)
        print(f"Recovery email sent to {email_to}")
    except Exception as e:
        print(f"Failed to send recovery email: {e}")