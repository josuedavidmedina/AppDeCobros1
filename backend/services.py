"""
CrediControl Financial & System Services (Python 3.10)
"""
from typing import Dict, Any, Optional, List
from datetime import datetime
import time

from backend.database import load_db, save_db, log_audit, get_initial_data

def get_now_iso() -> str:
    return datetime.utcnow().strftime('%Y-%m-%dT%H:%M:%S.%f')[:-3] + 'Z'

# 1. Reset
def reset_database() -> Dict[str, Any]:
    initial = get_initial_data()
    save_db(initial)
    return {"success": True, "message": "Base de datos restaurada al estado inicial en Python."}

# 2. Auth Login
def auth_login(email: str) -> tuple[int, Dict[str, Any]]:
    db = load_db()
    users = db.get('users', [])
    user = next((u for u in users if u.get('email', '').lower() == (email or '').lower()), None)
    
    if not user:
        return 401, {"error": "Usuario no encontrado."}
    
    if user.get('status') == 'inactivo':
        return 403, {"error": "Este usuario se encuentra inactivo."}
    
    log_audit(user['id'], 'LOGIN', 'usuarios', user['id'], 'Inicio de sesión exitoso en el motor Python.')
    return 200, {"user": user}

# 3. Clients
def get_clients() -> List[Dict[str, Any]]:
    db = load_db()
    return db.get('clients', [])

def create_client(name: str, phone: str, address: str, created_by: str) -> tuple[int, Dict[str, Any]]:
    if not name or not phone or not address or not created_by:
        return 400, {"error": "Faltan campos obligatorios para registrar cliente."}
    
    db = load_db()
    new_client = {
        "id": f"cli-{int(time.time()*1000)}",
        "name": name,
        "phone": phone,
        "address": address,
        "status": "activo",
        "createdBy": created_by,
        "createdAt": get_now_iso()
    }
    
    db['clients'].append(new_client)
    save_db(db)
    
    creator = next((u for u in db.get('users', []) if u['id'] == created_by), None)
    creator_name = f"{creator['name']} ({creator['role'].upper()})" if creator else "Usuario Desconocido"
    log_audit(created_by, 'CREAR', 'clientes', new_client['id'], f"El usuario {creator_name} registró al cliente '{name}' con teléfono {phone} y dirección '{address}'.")
    
    return 201, new_client

def update_client(client_id: str, name: str, phone: str, address: str, updated_by: str) -> tuple[int, Dict[str, Any]]:
    if not name or not phone or not address or not updated_by:
        return 400, {"error": "Faltan campos obligatorios para actualizar cliente."}
    
    db = load_db()
    clients = db.get('clients', [])
    idx = next((i for i, c in enumerate(clients) if c['id'] == client_id), -1)
    
    if idx == -1:
        return 404, {"error": "Cliente no encontrado."}
    
    old_client = clients[idx]
    old_name = old_client['name']
    
    updated_client = {
        **old_client,
        "name": name,
        "phone": phone,
        "address": address
    }
    clients[idx] = updated_client
    save_db(db)
    
    editor = next((u for u in db.get('users', []) if u['id'] == updated_by), None)
    editor_name = f"{editor['name']} ({editor['role'].upper()})" if editor else "Usuario Desconocido"
    log_audit(updated_by, 'EDITAR', 'clientes', client_id, f"El usuario {editor_name} actualizó datos del cliente '{old_name}' (ID: {client_id}).")
    
    return 200, updated_client

def toggle_client_status(client_id: str, user_id: str) -> tuple[int, Dict[str, Any]]:
    if not user_id:
        return 400, {"error": "Identificador del usuario operador requerido."}
    
    db = load_db()
    client = next((c for c in db.get('clients', []) if c['id'] == client_id), None)
    if not client:
        return 404, {"error": "Cliente no encontrado."}
    
    user = next((u for u in db.get('users', []) if u['id'] == user_id), None)
    if not user or user.get('role') not in ['administrador', 'secretaria']:
        return 403, {"error": "No tienes permisos para inactivar/activar clientes."}
    
    new_status = 'inactivo' if client.get('status') == 'activo' else 'activo'
    client['status'] = new_status
    save_db(db)
    
    user_name = f"{user['name']} ({user['role'].upper()})"
    action = 'ACTIVAR' if new_status == 'activo' else 'INACTIVAR'
    log_audit(user_id, action, 'clientes', client_id, f"El usuario {user_name} cambió el estado del cliente '{client['name']}' a {new_status.upper()}.")
    
    return 200, client

def delete_client(client_id: str, user_id: str) -> tuple[int, Dict[str, Any]]:
    if not user_id:
        return 400, {"error": "Identificador del administrador requerido."}
    
    db = load_db()
    user = next((u for u in db.get('users', []) if u['id'] == user_id), None)
    if not user or user.get('role') != 'administrador':
        return 403, {"error": "Permiso denegado. Solo el administrador puede eliminar registros permanentemente."}
    
    client = next((c for c in db.get('clients', []) if c['id'] == client_id), None)
    if not client:
        return 404, {"error": "Cliente no encontrado."}
    
    db['clients'] = [c for c in db.get('clients', []) if c['id'] != client_id]
    save_db(db)
    
    log_audit(user_id, 'ELIMINAR', 'clientes', client_id, f"Eliminación permanente del cliente: {client['name']}.")
    return 200, {"success": True, "message": "Cliente eliminado permanentemente."}

# 4. Loans
def get_loans() -> List[Dict[str, Any]]:
    db = load_db()
    return db.get('loans', [])

def approve_loan(client_id: str, approved_by: str, amount: float, interest_rate: float, frequency: str, collector_id: Optional[str]) -> tuple[int, Dict[str, Any]]:
    if not client_id or not approved_by or amount is None or interest_rate is None or not frequency:
        return 400, {"error": "Faltan campos obligatorios para aprobar préstamo."}
    
    db = load_db()
    client = next((c for c in db.get('clients', []) if c['id'] == client_id), None)
    if not client:
        return 404, {"error": "Cliente no encontrado."}
    
    user = next((u for u in db.get('users', []) if u['id'] == approved_by), None)
    if not user or user.get('role') not in ['administrador', 'secretaria']:
        return 403, {"error": "No tienes permisos para aprobar préstamos."}
    
    total_payable = round(float(amount) * (1 + float(interest_rate) / 100))
    new_loan = {
        "id": f"loan-{int(time.time()*1000)}",
        "clientId": client_id,
        "approvedBy": approved_by,
        "amount": float(amount),
        "interestRate": float(interest_rate),
        "frequency": frequency,
        "totalPayable": total_payable,
        "balance": total_payable,
        "status": "activo",
        "createdAt": get_now_iso(),
        "collectorId": collector_id if collector_id else None
    }
    
    db['loans'].append(new_loan)
    save_db(db)
    
    approver_name = f"{user['name']} ({user['role'].upper()})"
    msg = f"El usuario {approver_name} aprobó un préstamo de ${int(amount):,} COP al cliente '{client['name']}' con interés {interest_rate}% ({frequency}). Total: ${total_payable:,} COP."
    if collector_id:
        coll = next((u for u in db.get('users', []) if u['id'] == collector_id), None)
        if coll:
            msg += f" Cobrador asignado: {coll['name']}."
    
    log_audit(approved_by, 'APROBAR_PRESTAMO', 'prestamos', new_loan['id'], msg)
    return 201, new_loan

def toggle_loan_status(loan_id: str, user_id: str, status: str) -> tuple[int, Dict[str, Any]]:
    if not user_id or not status:
        return 400, {"error": "Faltan campos obligatorios."}
    
    db = load_db()
    loan = next((l for l in db.get('loans', []) if l['id'] == loan_id), None)
    if not loan:
        return 404, {"error": "Préstamo no encontrado."}
    
    user = next((u for u in db.get('users', []) if u['id'] == user_id), None)
    if not user or user.get('role') not in ['administrador', 'secretaria']:
        return 403, {"error": "Permisos insuficientes."}
    
    old_status = loan['status']
    loan['status'] = status
    save_db(db)
    
    user_name = f"{user['name']} ({user['role'].upper()})"
    client = next((c for c in db.get('clients', []) if c['id'] == loan['clientId']), None)
    client_name = client['name'] if client else "Desconocido"
    
    log_audit(user_id, 'EDITAR', 'prestamos', loan_id, f"El usuario {user_name} cambió el estado del préstamo de '{client_name}' de {old_status.upper()} a {status.upper()}.")
    return 200, loan

def update_loan_collector(loan_id: str, user_id: str, collector_id: Optional[str]) -> tuple[int, Dict[str, Any]]:
    if not user_id:
        return 400, {"error": "Faltan campos obligatorios."}
    
    db = load_db()
    loan = next((l for l in db.get('loans', []) if l['id'] == loan_id), None)
    if not loan:
        return 404, {"error": "Préstamo no encontrado."}
    
    user = next((u for u in db.get('users', []) if u['id'] == user_id), None)
    if not user or user.get('role') not in ['administrador', 'secretaria']:
        return 403, {"error": "Permisos insuficientes."}
    
    loan['collectorId'] = collector_id if collector_id else None
    save_db(db)
    
    user_name = f"{user['name']} ({user['role'].upper()})"
    client = next((c for c in db.get('clients', []) if c['id'] == loan['clientId']), None)
    client_name = client['name'] if client else "Desconocido"
    
    if collector_id:
        coll = next((u for u in db.get('users', []) if u['id'] == collector_id), None)
        coll_name = coll['name'] if coll else "Desconocido"
        msg = f"El usuario {user_name} asignó al cobrador {coll_name} para la tarjeta de '{client_name}'."
    else:
        msg = f"El usuario {user_name} desasignó el cobrador para la tarjeta de '{client_name}'."
        
    log_audit(user_id, 'EDITAR', 'prestamos', loan_id, msg)
    return 200, loan

def delete_loan(loan_id: str, user_id: str) -> tuple[int, Dict[str, Any]]:
    if not user_id:
        return 400, {"error": "Identificador del administrador requerido."}
    
    db = load_db()
    user = next((u for u in db.get('users', []) if u['id'] == user_id), None)
    if not user or user.get('role') != 'administrador':
        return 403, {"error": "Solo el administrador puede eliminar préstamos permanentemente."}
    
    loan = next((l for l in db.get('loans', []) if l['id'] == loan_id), None)
    if not loan:
        return 404, {"error": "Préstamo no encontrado."}
    
    db['loans'] = [l for l in db.get('loans', []) if l['id'] != loan_id]
    db['payments'] = [p for p in db.get('payments', []) if p['loanId'] != loan_id]
    save_db(db)
    
    log_audit(user_id, 'ELIMINAR', 'prestamos', loan_id, f"Préstamo {loan_id} eliminado permanentemente junto con sus pagos.")
    return 200, {"success": True, "message": "Préstamo y sus pagos eliminados permanentemente."}

# 5. Payments
def get_payments() -> List[Dict[str, Any]]:
    db = load_db()
    return db.get('payments', [])

def register_payment(loan_id: str, user_id: str, amount_paid: float, notes: Optional[str]) -> tuple[int, Dict[str, Any]]:
    if not loan_id or not user_id or amount_paid is None:
        return 400, {"error": "Faltan campos obligatorios para registrar pago."}
    
    amount = float(amount_paid)
    if amount <= 0:
        return 400, {"error": "El monto del pago debe ser mayor a cero."}
    
    db = load_db()
    loan = next((l for l in db.get('loans', []) if l['id'] == loan_id), None)
    if not loan:
        return 404, {"error": "Préstamo no encontrado o inactivo."}
    
    user = next((u for u in db.get('users', []) if u['id'] == user_id), None)
    if not user:
        return 403, {"error": "Usuario no autorizado para registrar pagos."}
    
    if user.get('role') == 'cobrador' and user.get('status') != 'activo':
        return 403, {"error": "El cobrador se encuentra inactivo."}
    
    prev_balance = float(loan['balance'])
    new_balance = max(0.0, prev_balance - amount)
    loan['balance'] = new_balance
    if new_balance == 0:
        loan['status'] = 'pagado'
        
    new_payment = {
        "id": f"pay-{int(time.time()*1000)}",
        "loanId": loan_id,
        "userId": user_id,
        "amountPaid": amount,
        "paymentDate": get_now_iso(),
        "notes": notes or "Recaudo ordinario Python"
    }
    
    db['payments'].append(new_payment)
    save_db(db)
    
    client = next((c for c in db.get('clients', []) if c['id'] == loan['clientId']), None)
    client_name = client['name'] if client else "Desconocido"
    coll_name = f"{user['name']} ({user['role'].upper()})"
    
    log_audit(
        user_id,
        'REGISTRAR_PAGO',
        'pagos',
        new_payment['id'],
        f"El cobrador {coll_name} recaudó un abono de ${int(amount):,} COP para el cliente '{client_name}'. Saldo anterior: ${int(prev_balance):,} -> Nuevo saldo: ${int(new_balance):,} COP."
    )
    
    return 201, {"payment": new_payment, "loan": loan}

# 6. Users
def get_users() -> List[Dict[str, Any]]:
    db = load_db()
    return db.get('users', [])

def create_user(name: str, email: str, role: str, phone: Optional[str], admin_id: str) -> tuple[int, Dict[str, Any]]:
    if not name or not email or not role or not admin_id:
        return 400, {"error": "Faltan campos obligatorios para crear usuario."}
    
    db = load_db()
    admin = next((u for u in db.get('users', []) if u['id'] == admin_id), None)
    if not admin or admin.get('role') != 'administrador':
        return 403, {"error": "Operación denegada. Solo administradores pueden gestionar usuarios."}
    
    if any(u.get('email', '').lower() == email.lower() for u in db.get('users', [])):
        return 400, {"error": "El correo electrónico ya está registrado."}
    
    new_user = {
        "id": f"usr-{int(time.time()*1000)}",
        "name": name,
        "email": email,
        "role": role,
        "status": "activo",
        "phone": phone or "",
        "createdAt": get_now_iso()
    }
    
    db['users'].append(new_user)
    save_db(db)
    
    log_audit(admin_id, 'CREAR', 'usuarios', new_user['id'], f"Usuario creado: {name} con rol {role.upper()}. Correo: {email}.")
    return 201, new_user

def toggle_user_status(user_id: str, admin_id: str) -> tuple[int, Dict[str, Any]]:
    if not admin_id:
        return 400, {"error": "ID de administrador requerido."}
    
    db = load_db()
    admin = next((u for u in db.get('users', []) if u['id'] == admin_id), None)
    if not admin or admin.get('role') != 'administrador':
        return 403, {"error": "Solo administradores pueden activar/inactivar usuarios."}
    
    if user_id == admin_id:
        return 400, {"error": "No puedes desactivarte a ti mismo."}
    
    user = next((u for u in db.get('users', []) if u['id'] == user_id), None)
    if not user:
        return 404, {"error": "Usuario no encontrado."}
    
    new_status = 'inactivo' if user.get('status') == 'activo' else 'activo'
    user['status'] = new_status
    save_db(db)
    
    log_audit(admin_id, 'INACTIVAR' if new_status == 'inactivo' else 'ACTIVAR', 'usuarios', user_id, f"Estado del usuario {user['name']} cambiado a: {new_status.upper()}.")
    return 200, user

# 7. Audits
def get_audits(user_id: str) -> tuple[int, Dict[str, Any]]:
    if not user_id:
        return 400, {"error": "ID de usuario operador requerido."}
    
    db = load_db()
    user = next((u for u in db.get('users', []) if u['id'] == user_id), None)
    if not user or user.get('role') != 'administrador':
        return 403, {"error": "Acceso denegado. Solo el administrador puede visualizar la auditoría completa."}
    
    return 200, db.get('audits', [])

# 8. Reports Summary
def get_reports_summary(user_id: str) -> tuple[int, Dict[str, Any]]:
    if not user_id:
        return 400, {"error": "ID de usuario operador requerido."}
    
    db = load_db()
    user = next((u for u in db.get('users', []) if u['id'] == user_id), None)
    if not user or user.get('role') != 'administrador':
        return 403, {"error": "Acceso denegado. Solo el administrador puede ver la caja y capital consolidado."}
    
    total_capital = sum(float(l.get('amount', 0)) for l in db.get('loans', []))
    total_retornado = sum(float(p.get('amountPaid', 0)) for p in db.get('payments', []))
    total_saldo = sum(float(l.get('balance', 0)) for l in db.get('loans', []))
    total_intereses = sum((float(l.get('totalPayable', 0)) - float(l.get('amount', 0))) for l in db.get('loans', []))
    
    active_loans = len([l for l in db.get('loans', []) if l.get('status') == 'activo'])
    overdue_loans = len([l for l in db.get('loans', []) if l.get('status') == 'mora'])
    paid_loans = len([l for l in db.get('loans', []) if l.get('status') == 'pagado'])
    active_cobradores = len([u for u in db.get('users', []) if u.get('role') == 'cobrador' and u.get('status') == 'activo'])
    
    return 200, {
        "totalCapitalPrestado": total_capital,
        "totalRetornado": total_retornado,
        "totalSaldoPendiente": total_saldo,
        "totalInteresesEsperados": total_intereses,
        "activeLoansCount": active_loans,
        "overdueLoansCount": overdue_loans,
        "paidLoansCount": paid_loans,
        "cobradoresCount": active_cobradores,
        "pythonEngine": "Python 3.10 Active"
    }
