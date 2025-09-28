#!/usr/bin/env python3
"""
Check database schema
"""
import sqlite3

def check_schema():
    """Check database schema"""
    try:
        conn = sqlite3.connect('jarvis_ultimate.db')
        cursor = conn.cursor()

        # Get all table names
        cursor.execute("SELECT name FROM sqlite_master WHERE type='table'")
        tables = cursor.fetchall()

        print("📋 Database Tables:")
        for table in tables:
            table_name = table[0]
            print(f"  - {table_name}")

            # Get schema for each table
            cursor.execute(f"PRAGMA table_info({table_name})")
            columns = cursor.fetchall()
            for col in columns:
                print(f"    {col[1]} ({col[2]})")

        conn.close()

    except Exception as e:
        print(f"❌ Error checking schema: {str(e)}")

if __name__ == "__main__":
    check_schema()