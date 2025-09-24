#!/usr/bin/env python3
"""
JARVIS Database Setup - Phase 0
Creates the basic database schema for JARVIS development
"""

import os
import sys
import psycopg2
from psycopg2.extensions import ISOLATION_LEVEL_AUTOCOMMIT
from sqlalchemy import create_engine, text
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

def create_database():
    """Create the JARVIS database if it doesn't exist"""
    print("🗃️ Setting up JARVIS database...")

    try:
        # Connect to PostgreSQL server
        conn = psycopg2.connect(
            host="localhost",
            user="postgres",
            password="",  # Will prompt for password if needed
            database="postgres"
        )
        conn.set_isolation_level(ISOLATION_LEVEL_AUTOCOMMIT)
        cursor = conn.cursor()

        # Create database if it doesn't exist
        cursor.execute("SELECT 1 FROM pg_database WHERE datname = 'jarvis_dev'")
        if not cursor.fetchone():
            cursor.execute('CREATE DATABASE jarvis_dev')
            print("✅ Created jarvis_dev database")
        else:
            print("✅ Database jarvis_dev already exists")

        cursor.close()
        conn.close()

        # Create user and set permissions (optional)
        try:
            conn = psycopg2.connect(
                host="localhost",
                user="postgres",
                database="postgres"
            )
            conn.set_isolation_level(ISOLATION_LEVEL_AUTOCOMMIT)
            cursor = conn.cursor()

            # Create jarvis user if doesn't exist
            cursor.execute("SELECT 1 FROM pg_user WHERE usename = 'jarvis_user'")
            if not cursor.fetchone():
                cursor.execute("CREATE USER jarvis_user WITH PASSWORD 'jarvis_dev_password'")
                cursor.execute("GRANT ALL PRIVILEGES ON DATABASE jarvis_dev TO jarvis_user")
                print("✅ Created jarvis_user with permissions")

            cursor.close()
            conn.close()
        except Exception as e:
            print(f"⚠️ Could not create user (may need manual setup): {e}")

    except Exception as e:
        print(f"❌ Database setup error: {e}")
        print("💡 Try running: sudo systemctl start postgresql")
        return False

    return True

def create_basic_schema():
    """Create basic tables for JARVIS Phase 0"""
    print("🏗️ Creating basic database schema...")

    # Use simplified connection for development
    try:
        engine = create_engine('postgresql://postgres@localhost/jarvis_dev')

        schema_sql = """
        -- Basic customers table
        CREATE TABLE IF NOT EXISTS customers (
            id SERIAL PRIMARY KEY,
            name VARCHAR(255) NOT NULL,
            business_name VARCHAR(255),
            phone VARCHAR(20),
            email VARCHAR(255),
            address TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );

        -- Basic products table
        CREATE TABLE IF NOT EXISTS products (
            id SERIAL PRIMARY KEY,
            name VARCHAR(255) NOT NULL,
            sku VARCHAR(100) UNIQUE,
            unit VARCHAR(50) DEFAULT 'CASE',
            price DECIMAL(10,2) DEFAULT 0.00,
            inventory_quantity DECIMAL(10,3) DEFAULT 0.0,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );

        -- Basic invoices table
        CREATE TABLE IF NOT EXISTS invoices (
            id SERIAL PRIMARY KEY,
            customer_id INTEGER REFERENCES customers(id),
            invoice_number VARCHAR(100) UNIQUE,
            subtotal DECIMAL(10,2) DEFAULT 0.00,
            tax_amount DECIMAL(10,2) DEFAULT 0.00,
            total_amount DECIMAL(10,2) DEFAULT 0.00,
            status VARCHAR(50) DEFAULT 'DRAFT',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );

        -- Basic invoice items table
        CREATE TABLE IF NOT EXISTS invoice_items (
            id SERIAL PRIMARY KEY,
            invoice_id INTEGER REFERENCES invoices(id),
            product_id INTEGER REFERENCES products(id),
            quantity DECIMAL(10,3) NOT NULL,
            unit_price DECIMAL(10,2) NOT NULL,
            line_total DECIMAL(10,2) NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );

        -- AI conversation log table
        CREATE TABLE IF NOT EXISTS ai_conversations (
            id SERIAL PRIMARY KEY,
            user_input TEXT NOT NULL,
            ai_response TEXT NOT NULL,
            action_taken VARCHAR(255),
            success BOOLEAN DEFAULT TRUE,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
        """

        with engine.connect() as conn:
            conn.execute(text(schema_sql))
            conn.commit()

        print("✅ Basic database schema created successfully")
        return True

    except Exception as e:
        print(f"❌ Schema creation error: {e}")
        return False

def insert_sample_data():
    """Insert some sample data for testing"""
    print("📝 Inserting sample data...")

    try:
        engine = create_engine('postgresql://postgres@localhost/jarvis_dev')

        sample_data_sql = """
        -- Sample customers
        INSERT INTO customers (name, business_name, phone) VALUES
        ('El Patron Restaurant', 'El Patron Restaurant', '555-0101'),
        ('Garcia Market', 'Garcia Market', '555-0102'),
        ('Rodriguez Grocery', 'Rodriguez Grocery', '555-0103')
        ON CONFLICT DO NOTHING;

        -- Sample products
        INSERT INTO products (name, sku, unit, price, inventory_quantity) VALUES
        ('Cucumber Case', 'CUCUMBER-CASE', 'CASE', 32.00, 18.0),
        ('Carrots 25lb Case', 'CARROTS-25LB', 'CASE', 24.00, 12.0),
        ('Red Bell Pepper Case', 'BELL-RED-CASE', 'CASE', 36.00, 8.0),
        ('Pineapple Count', 'PINEAPPLE-COUNT', 'EACH', 6.00, 24.0),
        ('Avocado 48ct Case', 'AVOCADO-48CT', 'CASE', 40.00, 15.0)
        ON CONFLICT DO NOTHING;
        """

        with engine.connect() as conn:
            conn.execute(text(sample_data_sql))
            conn.commit()

        print("✅ Sample data inserted successfully")
        return True

    except Exception as e:
        print(f"❌ Sample data error: {e}")
        return False

def main():
    """Main setup function"""
    print("🚀 JARVIS Phase 0 Database Setup")
    print("=" * 40)

    # Step 1: Create database
    if not create_database():
        print("❌ Database creation failed")
        sys.exit(1)

    # Step 2: Create schema
    if not create_basic_schema():
        print("❌ Schema creation failed")
        sys.exit(1)

    # Step 3: Insert sample data
    if not insert_sample_data():
        print("⚠️ Sample data insertion failed (non-critical)")

    print("\n🎉 JARVIS database setup complete!")
    print("\n🎯 Next steps:")
    print("1. Get your API keys:")
    print("   - Anthropic: https://console.anthropic.com/")
    print("   - OpenAI: https://platform.openai.com/api-keys")
    print("2. Update .env file with your API keys")
    print("3. Test: python src/ai/test_voice_command.py")

if __name__ == "__main__":
    main()