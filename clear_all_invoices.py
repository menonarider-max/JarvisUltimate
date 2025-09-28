#!/usr/bin/env python3
"""
Clear all invoices directly from the database
"""
import sqlite3
import pandas as pd

def clear_all_invoices():
    """Clear all invoices from the database"""
    try:
        conn = sqlite3.connect('jarvis_erp.db')

        # Get count before deletion
        before_count = pd.read_sql_query("SELECT COUNT(*) as count FROM invoices", conn).iloc[0]['count']
        print(f"📋 Found {before_count} invoices to delete")

        # Delete all invoices and related data
        cursor = conn.cursor()

        # Delete from invoices table (this should cascade to related tables if properly set up)
        cursor.execute("DELETE FROM invoices")
        invoices_deleted = cursor.rowcount

        conn.commit()
        conn.close()

        print(f"✅ Successfully deleted {invoices_deleted} invoices")
        print(f"🎉 All invoices cleared from the database")
        return True

    except Exception as e:
        print(f"❌ Error clearing invoices: {str(e)}")
        return False

if __name__ == "__main__":
    clear_all_invoices()