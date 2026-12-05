import asyncio
import os
import csv
from datetime import datetime
from sqlalchemy.future import select
from sqlalchemy.orm import sessionmaker
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from dotenv import load_dotenv

# Import your existing models and crypto tools
from models import Registration
from crypto_utils import decrypt_data

# Load Database URL
load_dotenv()
DATABASE_URL = os.getenv("DATABASE_URL")
if not DATABASE_URL:
    raise ValueError("DATABASE_URL not set in .env")

# Setup DB Connection
engine = create_async_engine(DATABASE_URL, echo=False)
SessionLocal = sessionmaker(bind=engine, class_=AsyncSession, expire_on_commit=False)

async def export_to_csv():
    async with SessionLocal() as db:
        print("⏳ Fetching data from database...")
        result = await db.execute(select(Registration).order_by(Registration.id))
        users = result.scalars().all()

        if not users:
            print("❌ No users found to export.")
            return

        # Generate a filename with a timestamp (so you don't overwrite old backups)
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        filename = f"arps_registrations_{timestamp}.csv"

        print(f"🔓 Decrypting {len(users)} records and writing to file...")

        # Open the CSV file for writing
        with open(filename, mode='w', newline='', encoding='utf-8') as file:
            writer = csv.writer(file)

            # 1. Write the Header Row
            headers = [
                "ID", "Full Name", "DOB", "Gender", "Age", 
                "Email (Decrypted)", "Mobile (Decrypted)", "WhatsApp (Decrypted)", 
                "Passport Number (Decrypted)", 
                "Category", "Country", "Pranth", "Responsibility", 
                "Place of Issue", "Date of Issue", "Date of Expiry", "Visa Required"
            ]
            writer.writerow(headers)

            # 2. Loop through users and write data
            for user in users:
                # Decrypt sensitive fields
                # We use (or "") to handle cases where data might be missing/None
                dec_email = decrypt_data(user.email) or ""
                dec_mobile = decrypt_data(user.mobile_number) or ""
                dec_whatsapp = decrypt_data(user.whatsapp_number) or ""
                dec_passport = decrypt_data(user.passport_number) or ""

                # Format full phone numbers (Code + Number)
                full_mobile = f"{user.mobile_code} {dec_mobile}" if dec_mobile else ""
                full_whatsapp = f"{user.whatsapp_code} {dec_whatsapp}" if dec_whatsapp else ""

                # Create the row data
                row = [
                    user.id,
                    user.full_name,
                    user.dob,
                    user.gender,
                    user.age,
                    dec_email,
                    full_mobile,
                    full_whatsapp,
                    dec_passport,
                    user.sibirarthi_category,
                    user.selected_country,
                    user.selected_pranth,
                    user.current_responsibility,
                    user.place_of_issue,
                    user.date_of_issue,
                    user.date_of_expiry,
                    user.visa_required
                ]
                
                # Write the row to CSV
                writer.writerow(row)

        print(f"✅ Success! Data exported to: {filename}")

if __name__ == "__main__":
    try:
        asyncio.run(export_to_csv())
    except KeyboardInterrupt:
        print("\nExiting...")