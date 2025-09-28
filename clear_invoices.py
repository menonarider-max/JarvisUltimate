#!/usr/bin/env python3
"""
Clear all invoices from the database
"""
import sqlite3

def clear_all_invoices():
    """Clear all invoices and invoice items from the database"""
    try:
        conn = sqlite3.connect('jarvis_ultimate.db')
        cursor = conn.cursor()

        # Delete invoice items first (foreign key constraint)
        cursor.execute("DELETE FROM invoice_items")
        items_deleted = cursor.rowcount

        # Delete invoices
        cursor.execute("DELETE FROM invoices")
        invoices_deleted = cursor.rowcount

        conn.commit()
        conn.close()

        print(f"✅ Successfully deleted {invoices_deleted} invoices and {items_deleted} invoice items")
        return True

    except Exception as e:
        print(f"❌ Error clearing invoices: {str(e)}")
        return False

if __name__ == "__main__":
    clear_all_invoices()