import json
import os
import threading
import time
from typing import Dict, Any, List
from datetime import datetime

DB_DIR = os.path.join(os.getcwd(), 'data')
DB_PATH = os.path.join(DB_DIR, 'db.json')

_db_lock = threading.Lock()

def ensure_db_dir():
    if not os.path.exists(DB_DIR):
        os.makedirs(DB_DIR, exist_ok=True)

def get_initial_data() -> Dict[str, Any]:
    users = [
        {
            "id": "usr-admin-1",
            "name": "Andrés Mendoza",
            "email": "admin@cobros.com",
            "role": "administrador",
            "status": "activo",
            "phone": "+57 300 555 1122",
            "createdAt": "2026-06-01T00:00:00.000Z"
        },
        {
            "id": "usr-secre-1",
            "name": "Lucía Gómez",
            "email": "secre@cobros.com",
            "role": "secretaria",
            "status": "activo",
            "phone": "+57 311 555 3344",
            "createdAt": "2026-06-02T00:00:00.000Z"
        },
        {
            "id": "usr-carlos-1",
            "name": "Carlos Ruiz (Cobrador Sur)",
            "email": "carlos@cobros.com",
            "role": "cobrador",
            "status": "activo",
            "phone": "+57 320 555 7788",
            "createdAt": "2026-06-03T00:00:00.000Z"
        },
        {
            "id": "usr-maria-1",
            "name": "María López (Cobrador Norte)",
            "email": "maria@cobros.com",
            "role": "cobrador",
            "status": "activo",
            "phone": "+57 315 555 9900",
            "createdAt": "2026-06-04T00:00:00.000Z"
        }
    ]

    clients = [
        {
            "id": "cli-1",
            "name": "Juan Carlos Pérez",
            "phone": "3001234567",
            "address": "Calle 45 # 12-34, Barrio El Centro",
            "status": "activo",
            "createdBy": "usr-admin-1",
            "createdAt": "2026-06-05T00:00:00.000Z"
        },
        {
            "id": "cli-2",
            "name": "Martha Lucía Ortiz",
            "phone": "3119876543",
            "address": "Carrera 8 # 54-21, Barrio San José",
            "status": "activo",
            "createdBy": "usr-admin-1",
            "createdAt": "2026-06-06T00:00:00.000Z"
        },
        {
            "id": "cli-3",
            "name": "Pedro Nel Gómez",
            "phone": "3204567890",
            "address": "Calle 10 # 5-67, Barrio Las Palmas",
            "status": "activo",
            "createdBy": "usr-secre-1",
            "createdAt": "2026-06-07T00:00:00.000Z"
        },
        {
            "id": "cli-4",
            "name": "Sofía Vergara Martínez",
            "phone": "3151112233",
            "address": "Diagonal 4 # 88-12, Barrio Alcalá",
            "status": "activo",
            "createdBy": "usr-admin-1",
            "createdAt": "2026-06-08T00:00:00.000Z"
        },
        {
            "id": "cli-5",
            "name": "Diana Carolina Ríos",
            "phone": "3184445566",
            "address": "Av. Principal # 23-45, Barrio Bosques",
            "status": "activo",
            "createdBy": "usr-secre-1",
            "createdAt": "2026-06-09T00:00:00.000Z"
        }
    ]

    loans = [
        {
            "id": "loan-1",
            "clientId": "cli-1",
            "approvedBy": "usr-admin-1",
            "amount": 1000000,
            "interestRate": 20,
            "frequency": "diario",
            "totalPayable": 1200000,
            "balance": 400000,
            "status": "activo",
            "createdAt": "2026-06-10T00:00:00.000Z",
            "collectorId": "usr-carlos-1"
        },
        {
            "id": "loan-2",
            "clientId": "cli-2",
            "approvedBy": "usr-admin-1",
            "amount": 500000,
            "interestRate": 20,
            "frequency": "semanal",
            "totalPayable": 600000,
            "balance": 150000,
            "status": "activo",
            "createdAt": "2026-06-12T00:00:00.000Z",
            "collectorId": "usr-maria-1"
        },
        {
            "id": "loan-3",
            "clientId": "cli-3",
            "approvedBy": "usr-secre-1",
            "amount": 300000,
            "interestRate": 15,
            "frequency": "diario",
            "totalPayable": 345000,
            "balance": 345000,
            "status": "activo",
            "createdAt": "2026-06-15T00:00:00.000Z",
            "collectorId": "usr-carlos-1"
        },
        {
            "id": "loan-4",
            "clientId": "cli-4",
            "approvedBy": "usr-admin-1",
            "amount": 800000,
            "interestRate": 20,
            "frequency": "quincenal",
            "totalPayable": 960000,
            "balance": 0,
            "status": "pagado",
            "createdAt": "2026-06-05T00:00:00.000Z",
            "collectorId": "usr-carlos-1"
        },
        {
            "id": "loan-5",
            "clientId": "cli-5",
            "approvedBy": "usr-secre-1",
            "amount": 1500000,
            "interestRate": 25,
            "frequency": "semanal",
            "totalPayable": 1875000,
            "balance": 1875000,
            "status": "mora",
            "createdAt": "2026-06-01T00:00:00.000Z",
            "collectorId": "usr-maria-1"
        }
    ]

    payments = [
        {"id": "pay-1", "loanId": "loan-1", "userId": "usr-carlos-1", "amountPaid": 200000, "paymentDate": "2026-06-11T00:00:00.000Z", "notes": "Pago ordinario Carlos Ruiz"},
        {"id": "pay-2", "loanId": "loan-1", "userId": "usr-carlos-1", "amountPaid": 200000, "paymentDate": "2026-06-12T00:00:00.000Z", "notes": "Pago ordinario Carlos Ruiz"},
        {"id": "pay-3", "loanId": "loan-1", "userId": "usr-carlos-1", "amountPaid": 200000, "paymentDate": "2026-06-13T00:00:00.000Z", "notes": "Pago al día"},
        {"id": "pay-4", "loanId": "loan-1", "userId": "usr-carlos-1", "amountPaid": 200000, "paymentDate": "2026-06-14T00:00:00.000Z", "notes": "Pago al día"},
        {"id": "pay-5", "loanId": "loan-2", "userId": "usr-maria-1", "amountPaid": 150000, "paymentDate": "2026-06-19T00:00:00.000Z", "notes": "Cuota semanal"},
        {"id": "pay-6", "loanId": "loan-2", "userId": "usr-maria-1", "amountPaid": 150000, "paymentDate": "2026-06-26T00:00:00.000Z", "notes": "Cuota semanal"},
        {"id": "pay-7", "loanId": "loan-2", "userId": "usr-maria-1", "amountPaid": 150000, "paymentDate": "2026-07-03T00:00:00.000Z", "notes": "Cuota semanal"},
        {"id": "pay-8", "loanId": "loan-4", "userId": "usr-carlos-1", "amountPaid": 240000, "paymentDate": "2026-06-20T00:00:00.000Z", "notes": "Cuota 1 quincenal"},
        {"id": "pay-9", "loanId": "loan-4", "userId": "usr-carlos-1", "amountPaid": 240000, "paymentDate": "2026-07-05T00:00:00.000Z", "notes": "Cuota 2 quincenal"},
        {"id": "pay-10", "loanId": "loan-4", "userId": "usr-carlos-1", "amountPaid": 240000, "paymentDate": "2026-07-20T00:00:00.000Z", "notes": "Cuota 3 quincenal"},
        {"id": "pay-11", "loanId": "loan-4", "userId": "usr-carlos-1", "amountPaid": 240000, "paymentDate": "2026-08-05T00:00:00.000Z", "notes": "Cuota final - Cancelación total"}
    ]

    audits = [
        {"id": "aud-1", "userId": "usr-admin-1", "userName": "Andrés Mendoza", "role": "administrador", "action": "CREAR", "targetTable": "usuarios", "targetId": "usr-secre-1", "details": "Creación de usuario Lucía Gómez con rol secretaria.", "timestamp": "2026-06-02T00:00:00.000Z"},
        {"id": "aud-2", "userId": "usr-admin-1", "userName": "Andrés Mendoza", "role": "administrador", "action": "CREAR", "targetTable": "usuarios", "targetId": "usr-carlos-1", "details": "Creación de cobrador Carlos Ruiz.", "timestamp": "2026-06-03T00:00:00.000Z"},
        {"id": "aud-3", "userId": "usr-admin-1", "userName": "Andrés Mendoza", "role": "administrador", "action": "CREAR", "targetTable": "usuarios", "targetId": "usr-maria-1", "details": "Creación de cobradora María López.", "timestamp": "2026-06-04T00:00:00.000Z"},
        {"id": "aud-4", "userId": "usr-admin-1", "userName": "Andrés Mendoza", "role": "administrador", "action": "CREAR", "targetTable": "clientes", "targetId": "cli-1", "details": "Registro de cliente Juan Carlos Pérez.", "timestamp": "2026-06-05T00:00:00.000Z"},
        {"id": "aud-5", "userId": "usr-admin-1", "userName": "Andrés Mendoza", "role": "administrador", "action": "APROBAR_PRESTAMO", "targetTable": "prestamos", "targetId": "loan-1", "details": "Aprobación de préstamo de 1,000,000 COP con 20% interés diario.", "timestamp": "2026-06-10T00:00:00.000Z"},
        {"id": "aud-6", "userId": "usr-secre-1", "userName": "Lucía Gómez", "role": "secretaria", "action": "CREAR", "targetTable": "clientes", "targetId": "cli-3", "details": "Registro de cliente Pedro Nel Gómez.", "timestamp": "2026-06-07T00:00:00.000Z"},
        {"id": "aud-7", "userId": "usr-secre-1", "userName": "Lucía Gómez", "role": "secretaria", "action": "APROBAR_PRESTAMO", "targetTable": "prestamos", "targetId": "loan-3", "details": "Aprobación de préstamo de 300,000 COP con 15% interés diario.", "timestamp": "2026-06-15T00:00:00.000Z"},
        {"id": "aud-8", "userId": "usr-carlos-1", "userName": "Carlos Ruiz (Cobrador Sur)", "role": "cobrador", "action": "REGISTRAR_PAGO", "targetTable": "pagos", "targetId": "pay-4", "details": "Registro de pago #4 de 200,000 COP para Juan Carlos Pérez.", "timestamp": "2026-06-14T00:00:00.000Z"}
    ]

    return {
        "users": users,
        "clients": clients,
        "loans": loans,
        "payments": payments,
        "audits": audits
    }

def load_db() -> Dict[str, Any]:
    ensure_db_dir()
    with _db_lock:
        if not os.path.exists(DB_PATH):
            data = get_initial_data()
            with open(DB_PATH, 'w', encoding='utf-8') as f:
                json.dump(data, f, indent=2, ensure_ascii=False)
            return data
        try:
            with open(DB_PATH, 'r', encoding='utf-8') as f:
                return json.load(f)
        except Exception as e:
            print("[Python DB] Error reading DB file, restoring initial data:", e)
            data = get_initial_data()
            with open(DB_PATH, 'w', encoding='utf-8') as f:
                json.dump(data, f, indent=2, ensure_ascii=False)
            return data

def save_db(data: Dict[str, Any]):
    ensure_db_dir()
    with _db_lock:
        with open(DB_PATH, 'w', encoding='utf-8') as f:
            json.dump(data, f, indent=2, ensure_ascii=False)

def log_audit(user_id: str, action: str, target_table: str, target_id: str, details: str):
    db = load_db()
    user = next((u for u in db.get('users', []) if u['id'] == user_id), None)
    now_iso = datetime.utcnow().strftime('%Y-%m-%dT%H:%M:%S.%f')[:-3] + 'Z'
    audit = {
        "id": f"aud-{int(time.time()*1000)}",
        "userId": user_id,
        "userName": user['name'] if user else "Desconocido",
        "role": user['role'] if user else "cobrador",
        "action": action,
        "targetTable": target_table,
        "targetId": target_id,
        "details": details,
        "timestamp": now_iso
    }
    if 'audits' not in db:
        db['audits'] = []
    db['audits'].insert(0, audit)
    save_db(db)
