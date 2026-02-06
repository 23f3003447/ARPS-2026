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