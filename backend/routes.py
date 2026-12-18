"""
CrediControl HTTP Router & Dispatcher (Python 3.10)
"""
import json
from urllib.parse import parse_qs, urlparse
from typing import Dict, Any, Tuple
import sys
import os

from backend import services

def handle_request(method: str, path: str, body_bytes: bytes) -> Tuple[int, Dict[str, str], Any]:
    headers = {"Content-Type": "application/json; charset=utf-8", "Access-Control-Allow-Origin": "*"}
    
    # Parse query params
    parsed_url = urlparse(path)
    clean_path = parsed_url.path
    query_params = parse_qs(parsed_url.query)
    
    # Parse JSON body if present
    body = {}
    if body_bytes:
        try:
            body = json.loads(body_bytes.decode('utf-8'))
        except Exception:
            body = {}
            
    # System Info Endpoint
    if method == "GET" and clean_path == "/api/python-info":
        return 200, headers, {
            "status": "online",
            "language": "Python",
            "version": sys.version,
            "engine": "Python 3.10 REST Engine",
            "active": True
        }
        
    # 1. Reset
    if method == "POST" and clean_path == "/api/reset":
        res = services.reset_database()
        return 200, headers, res

    # 2. Auth Login
    if method == "POST" and clean_path == "/api/auth/login":
        status, res = services.auth_login(body.get('email', ''))
        return status, headers, res

    # 3. Clients
    if method == "GET" and clean_path == "/api/clients":
        res = services.get_clients()
        return 200, headers, res

    if method == "POST" and clean_path == "/api/clients":
        status, res = services.create_client(
            body.get('name', ''),
            body.get('phone', ''),
            body.get('address', ''),
            body.get('createdBy', '')
        )
        return status, headers, res

    if method == "PUT" and clean_path.startswith("/api/clients/"):
        client_id = clean_path.replace("/api/clients/", "")
        status, res = services.update_client(
            client_id,
            body.get('name', ''),
            body.get('phone', ''),
            body.get('address', ''),
            body.get('updatedBy', '')
        )
        return status, headers, res

    if method == "POST" and clean_path.startswith("/api/clients/") and clean_path.endswith("/toggle"):
        client_id = clean_path.replace("/api/clients/", "").replace("/toggle", "")
        status, res = services.toggle_client_status(client_id, body.get('userId', ''))
        return status, headers, res

    if method == "DELETE" and clean_path.startswith("/api/clients/"):
        client_id = clean_path.replace("/api/clients/", "")
        status, res = services.delete_client(client_id, body.get('userId', ''))
        return status, headers, res

    # 4. Loans
    if method == "GET" and clean_path == "/api/loans":
        res = services.get_loans()
        return 200, headers, res

    if method == "POST" and clean_path == "/api/loans":
        status, res = services.approve_loan(
            body.get('clientId', ''),
            body.get('approvedBy', ''),
            body.get('amount'),
            body.get('interestRate'),
            body.get('frequency', ''),
            body.get('collectorId')
        )
        return status, headers, res

    if method == "POST" and clean_path.startswith("/api/loans/") and clean_path.endswith("/toggle"):
        loan_id = clean_path.replace("/api/loans/", "").replace("/toggle", "")
        status, res = services.toggle_loan_status(loan_id, body.get('userId', ''), body.get('status', ''))
        return status, headers, res

    if method == "POST" and clean_path.startswith("/api/loans/") and clean_path.endswith("/collector"):
        loan_id = clean_path.replace("/api/loans/", "").replace("/collector", "")
        status, res = services.update_loan_collector(loan_id, body.get('userId', ''), body.get('collectorId'))
        return status, headers, res

    if method == "DELETE" and clean_path.startswith("/api/loans/"):
        loan_id = clean_path.replace("/api/loans/", "")
        status, res = services.delete_loan(loan_id, body.get('userId', ''))
        return status, headers, res

    # 5. Payments
    if method == "GET" and clean_path == "/api/payments":
        res = services.get_payments()
        return 200, headers, res

    if method == "POST" and clean_path == "/api/payments":
        status, res = services.register_payment(
            body.get('loanId', ''),
            body.get('userId', ''),
            body.get('amountPaid'),
            body.get('notes')
        )
        return status, headers, res

    # 6. Users
    if method == "GET" and clean_path == "/api/users":
        res = services.get_users()
        return 200, headers, res

    if method == "POST" and clean_path == "/api/users":
        status, res = services.create_user(
            body.get('name', ''),
            body.get('email', ''),
            body.get('role', ''),
            body.get('phone'),
            body.get('adminId', '')
        )
        return status, headers, res

    if method == "POST" and clean_path.startswith("/api/users/") and clean_path.endswith("/toggle"):
        user_id = clean_path.replace("/api/users/", "").replace("/toggle", "")
        status, res = services.toggle_user_status(user_id, body.get('adminId', ''))
        return status, headers, res

    # 7. Audits
    if method == "GET" and clean_path == "/api/audits":
        user_id = query_params.get('userId', [''])[0]
        status, res = services.get_audits(user_id)
        return status, headers, res

    # 8. Reports Summary
    if method == "GET" and clean_path == "/api/reports/summary":
        user_id = query_params.get('userId', [''])[0]
        status, res = services.get_reports_summary(user_id)
        return status, headers, res

    # Route Not Found
    return 404, headers, {"error": f"Ruta Python no encontrada: {method} {clean_path}"}
