/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  AuditLog,
  Client,
  DBState,
  Loan,
  Payment,
  PaymentFrequency,
  User,
  UserRole,
} from '../types.ts';

const STORAGE_KEY = 'credicontrol_db_v1';

let memoryFallback: DBState | null = null;

export interface ReportsSummary {
  totalCapitalPrestado: number;
  totalRetornado: number;
  totalSaldoPendiente: number;
  totalInteresesEsperados: number;
  activeLoansCount: number;
  overdueLoansCount: number;
  paidLoansCount: number;
  cobradoresCount: number;
}

function getNowIso(): string {
  return new Date().toISOString();
}

function createId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

export function getInitialData(): DBState {
  const users: User[] = [
    {
      id: 'usr-admin-1',
      name: 'Andrés Mendoza',
      email: 'admin@cobros.com',
      role: 'administrador',
      status: 'activo',
      phone: '+57 300 555 1122',
      createdAt: '2026-06-01T00:00:00.000Z',
    },
    {
      id: 'usr-secre-1',
      name: 'Lucía Gómez',
      email: 'secre@cobros.com',
      role: 'secretaria',
      status: 'activo',
      phone: '+57 311 555 3344',
      createdAt: '2026-06-02T00:00:00.000Z',
    },
    {
      id: 'usr-carlos-1',
      name: 'Carlos Ruiz (Cobrador Sur)',
      email: 'carlos@cobros.com',
      role: 'cobrador',
      status: 'activo',
      phone: '+57 320 555 7788',
      createdAt: '2026-06-03T00:00:00.000Z',
    },
    {
      id: 'usr-maria-1',
      name: 'María López (Cobrador Norte)',
      email: 'maria@cobros.com',
      role: 'cobrador',
      status: 'activo',
      phone: '+57 315 555 9900',
      createdAt: '2026-06-04T00:00:00.000Z',
    },
  ];

  const clients: Client[] = [
    {
      id: 'cli-1',
      name: 'Juan Carlos Pérez',
      phone: '3001234567',
      address: 'Calle 45 # 12-34, Barrio El Centro',
      status: 'activo',
      createdBy: 'usr-admin-1',
      createdAt: '2026-06-05T00:00:00.000Z',
    },
    {
      id: 'cli-2',
      name: 'Martha Lucía Ortiz',
      phone: '3119876543',
      address: 'Carrera 8 # 54-21, Barrio San José',
      status: 'activo',
      createdBy: 'usr-admin-1',
      createdAt: '2026-06-06T00:00:00.000Z',
    },
    {
      id: 'cli-3',
      name: 'Pedro Nel Gómez',
      phone: '3204567890',
      address: 'Calle 10 # 5-67, Barrio Las Palmas',
      status: 'activo',
      createdBy: 'usr-secre-1',
      createdAt: '2026-06-07T00:00:00.000Z',
    },
    {
      id: 'cli-4',
      name: 'Sofía Vergara Martínez',
      phone: '3151112233',
      address: 'Diagonal 4 # 88-12, Barrio Alcalá',
      status: 'activo',
      createdBy: 'usr-admin-1',
      createdAt: '2026-06-08T00:00:00.000Z',
    },
    {
      id: 'cli-5',
      name: 'Diana Carolina Ríos',
      phone: '3184445566',
      address: 'Av. Principal # 23-45, Barrio Bosques',
      status: 'activo',
      createdBy: 'usr-secre-1',
      createdAt: '2026-06-09T00:00:00.000Z',
    },
  ];

  const loans: Loan[] = [
    {
      id: 'loan-1',
      clientId: 'cli-1',
      approvedBy: 'usr-admin-1',
      amount: 1000000,
      interestRate: 20,
      frequency: 'diario',
      totalPayable: 1200000,
      balance: 400000,
      status: 'activo',
      createdAt: '2026-06-10T00:00:00.000Z',
      collectorId: 'usr-carlos-1',
    },
    {
      id: 'loan-2',
      clientId: 'cli-2',
      approvedBy: 'usr-admin-1',
      amount: 500000,
      interestRate: 20,
      frequency: 'semanal',
      totalPayable: 600000,
      balance: 150000,
      status: 'activo',
      createdAt: '2026-06-12T00:00:00.000Z',
      collectorId: 'usr-maria-1',
    },
    {
      id: 'loan-3',
      clientId: 'cli-3',
      approvedBy: 'usr-secre-1',
      amount: 300000,
      interestRate: 15,
      frequency: 'diario',
      totalPayable: 345000,
      balance: 345000,
      status: 'activo',
      createdAt: '2026-06-15T00:00:00.000Z',
      collectorId: 'usr-carlos-1',
    },
    {
      id: 'loan-4',
      clientId: 'cli-4',
      approvedBy: 'usr-admin-1',
      amount: 800000,
      interestRate: 20,
      frequency: 'quincenal',
      totalPayable: 960000,
      balance: 0,
      status: 'pagado',
      createdAt: '2026-06-05T00:00:00.000Z',
      collectorId: 'usr-carlos-1',
    },
    {
      id: 'loan-5',
      clientId: 'cli-5',
      approvedBy: 'usr-secre-1',
      amount: 1500000,
      interestRate: 25,
      frequency: 'semanal',
      totalPayable: 1875000,
      balance: 1875000,
      status: 'mora',
      createdAt: '2026-06-01T00:00:00.000Z',
      collectorId: 'usr-maria-1',
    },
  ];

  const payments: Payment[] = [
    {
      id: 'pay-1',
      loanId: 'loan-1',
      userId: 'usr-carlos-1',
      amountPaid: 200000,
      paymentDate: '2026-06-11T00:00:00.000Z',
      notes: 'Pago ordinario Carlos Ruiz',
    },
    {
      id: 'pay-2',
      loanId: 'loan-1',
      userId: 'usr-carlos-1',
      amountPaid: 200000,
      paymentDate: '2026-06-12T00:00:00.000Z',
      notes: 'Pago ordinario Carlos Ruiz',
    },
    {
      id: 'pay-3',
      loanId: 'loan-1',
      userId: 'usr-carlos-1',
      amountPaid: 200000,
      paymentDate: '2026-06-13T00:00:00.000Z',
      notes: 'Pago al día',
    },
    {
      id: 'pay-4',
      loanId: 'loan-1',
      userId: 'usr-carlos-1',
      amountPaid: 200000,
      paymentDate: '2026-06-14T00:00:00.000Z',
      notes: 'Pago al día',
    },
    {
      id: 'pay-5',
      loanId: 'loan-2',
      userId: 'usr-maria-1',
      amountPaid: 150000,
      paymentDate: '2026-06-19T00:00:00.000Z',
      notes: 'Cuota semanal',
    },
    {
      id: 'pay-6',
      loanId: 'loan-2',
      userId: 'usr-maria-1',
      amountPaid: 150000,
      paymentDate: '2026-06-26T00:00:00.000Z',
      notes: 'Cuota semanal',
    },
    {
      id: 'pay-7',
      loanId: 'loan-2',
      userId: 'usr-maria-1',
      amountPaid: 150000,
      paymentDate: '2026-07-03T00:00:00.000Z',
      notes: 'Cuota semanal',
    },
    {
      id: 'pay-8',
      loanId: 'loan-4',
      userId: 'usr-carlos-1',
      amountPaid: 240000,
      paymentDate: '2026-06-20T00:00:00.000Z',
      notes: 'Cuota 1 quincenal',
    },
    {
      id: 'pay-9',
      loanId: 'loan-4',
      userId: 'usr-carlos-1',
      amountPaid: 240000,
      paymentDate: '2026-07-05T00:00:00.000Z',
      notes: 'Cuota 2 quincenal',
    },
    {
      id: 'pay-10',
      loanId: 'loan-4',
      userId: 'usr-carlos-1',
      amountPaid: 240000,
      paymentDate: '2026-07-20T00:00:00.000Z',
      notes: 'Cuota 3 quincenal',
    },
    {
      id: 'pay-11',
      loanId: 'loan-4',
      userId: 'usr-carlos-1',
      amountPaid: 240000,
      paymentDate: '2026-08-05T00:00:00.000Z',
      notes: 'Cuota final - Cancelación total',
    },
  ];

  const audits: AuditLog[] = [
    {
      id: 'aud-1',
      userId: 'usr-admin-1',
      userName: 'Andrés Mendoza',
      role: 'administrador',
      action: 'CREAR',
      targetTable: 'usuarios',
      targetId: 'usr-secre-1',
      details: 'Creación de usuario Lucía Gómez con rol secretaria.',
      timestamp: '2026-06-02T00:00:00.000Z',
    },
    {
      id: 'aud-2',
      userId: 'usr-admin-1',
      userName: 'Andrés Mendoza',
      role: 'administrador',
      action: 'CREAR',
      targetTable: 'usuarios',
      targetId: 'usr-carlos-1',
      details: 'Creación de cobrador Carlos Ruiz.',
      timestamp: '2026-06-03T00:00:00.000Z',
    },
    {
      id: 'aud-3',
      userId: 'usr-admin-1',
      userName: 'Andrés Mendoza',
      role: 'administrador',
      action: 'CREAR',
      targetTable: 'usuarios',
      targetId: 'usr-maria-1',
      details: 'Creación de cobradora María López.',
      timestamp: '2026-06-04T00:00:00.000Z',
    },
    {
      id: 'aud-4',
      userId: 'usr-admin-1',
      userName: 'Andrés Mendoza',
      role: 'administrador',
      action: 'CREAR',
      targetTable: 'clientes',
      targetId: 'cli-1',
      details: 'Registro de cliente Juan Carlos Pérez.',
      timestamp: '2026-06-05T00:00:00.000Z',
    },
    {
      id: 'aud-5',
      userId: 'usr-admin-1',
      userName: 'Andrés Mendoza',
      role: 'administrador',
      action: 'APROBAR_PRESTAMO',
      targetTable: 'prestamos',
      targetId: 'loan-1',
      details: 'Aprobación de préstamo de 1,000,000 COP con 20% interés diario.',
      timestamp: '2026-06-10T00:00:00.000Z',
    },
    {
      id: 'aud-6',
      userId: 'usr-secre-1',
      userName: 'Lucía Gómez',
      role: 'secretaria',
      action: 'CREAR',
      targetTable: 'clientes',
      targetId: 'cli-3',
      details: 'Registro de cliente Pedro Nel Gómez.',
      timestamp: '2026-06-07T00:00:00.000Z',
    },
    {
      id: 'aud-7',
      userId: 'usr-secre-1',
      userName: 'Lucía Gómez',
      role: 'secretaria',
      action: 'APROBAR_PRESTAMO',
      targetTable: 'prestamos',
      targetId: 'loan-3',
      details: 'Aprobación de préstamo de 300,000 COP con 15% interés diario.',
      timestamp: '2026-06-15T00:00:00.000Z',
    },
    {
      id: 'aud-8',
      userId: 'usr-carlos-1',
      userName: 'Carlos Ruiz (Cobrador Sur)',
      role: 'cobrador',
      action: 'REGISTRAR_PAGO',
      targetTable: 'pagos',
      targetId: 'pay-4',
      details: 'Registro de pago #4 de 200,000 COP para Juan Carlos Pérez.',
      timestamp: '2026-06-14T00:00:00.000Z',
    },
  ];

  return { users, clients, loans, payments, audits };
}

function loadDB(): DBState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial = getInitialData();
      saveDB(initial);
      return initial;
    }
    const parsed = JSON.parse(raw) as Partial<DBState>;
    if (
      !Array.isArray(parsed.users) ||
      !Array.isArray(parsed.clients) ||
      !Array.isArray(parsed.loans) ||
      !Array.isArray(parsed.payments) ||
      !Array.isArray(parsed.audits)
    ) {
      const initial = getInitialData();
      saveDB(initial);
      return initial;
    }
    return parsed as DBState;
  } catch {
    if (!memoryFallback) {
      memoryFallback = getInitialData();
    }
    return memoryFallback;
  }
}

function saveDB(data: DBState): void {
  memoryFallback = data;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Keep memoryFallback when storage quota is unavailable
  }
}

function appendAudit(
  db: DBState,
  userId: string,
  action: string,
  targetTable: string,
  targetId: string,
  details: string
): void {
  const user = db.users.find((u) => u.id === userId);
  const audit: AuditLog = {
    id: createId('aud'),
    userId,
    userName: user ? user.name : 'Desconocido',
    role: user ? user.role : 'cobrador',
    action,
    targetTable,
    targetId,
    details,
    timestamp: getNowIso(),
  };
  db.audits.unshift(audit);
}

export function resetDatabase(): void {
  saveDB(getInitialData());
}

export function getUsers(): User[] {
  return loadDB().users;
}

export function getClients(): Client[] {
  return loadDB().clients;
}

export function getLoans(): Loan[] {
  return loadDB().loans;
}

export function getPayments(): Payment[] {
  return loadDB().payments;
}

export function getAudits(userId: string): AuditLog[] {
  const db = loadDB();
  const user = db.users.find((u) => u.id === userId);
  if (!user || user.role !== 'administrador') {
    throw new Error('Acceso denegado. Solo el administrador puede visualizar la auditoría completa.');
  }
  return db.audits;
}

export function getReportsSummary(userId: string): ReportsSummary {
  const db = loadDB();
  const user = db.users.find((u) => u.id === userId);
  if (!user || user.role !== 'administrador') {
    throw new Error('Acceso denegado. Solo el administrador puede ver la caja y capital consolidado.');
  }

  const totalCapitalPrestado = db.loans.reduce((sum, l) => sum + Number(l.amount || 0), 0);
  const totalRetornado = db.payments.reduce((sum, p) => sum + Number(p.amountPaid || 0), 0);
  const totalSaldoPendiente = db.loans.reduce((sum, l) => sum + Number(l.balance || 0), 0);
  const totalInteresesEsperados = db.loans.reduce(
    (sum, l) => sum + (Number(l.totalPayable || 0) - Number(l.amount || 0)),
    0
  );

  return {
    totalCapitalPrestado,
    totalRetornado,
    totalSaldoPendiente,
    totalInteresesEsperados,
    activeLoansCount: db.loans.filter((l) => l.status === 'activo').length,
    overdueLoansCount: db.loans.filter((l) => l.status === 'mora').length,
    paidLoansCount: db.loans.filter((l) => l.status === 'pagado').length,
    cobradoresCount: db.users.filter((u) => u.role === 'cobrador' && u.status === 'activo').length,
  };
}

export function createClient(input: {
  name: string;
  phone: string;
  address: string;
  createdBy: string;
}): Client {
  const { name, phone, address, createdBy } = input;
  if (!name || !phone || !address || !createdBy) {
    throw new Error('Faltan campos obligatorios para registrar cliente.');
  }

  const db = loadDB();
  const newClient: Client = {
    id: createId('cli'),
    name,
    phone,
    address,
    status: 'activo',
    createdBy,
    createdAt: getNowIso(),
  };

  db.clients.push(newClient);
  const creator = db.users.find((u) => u.id === createdBy);
  const creatorName = creator
    ? `${creator.name} (${creator.role.toUpperCase()})`
    : 'Usuario Desconocido';

  appendAudit(
    db,
    createdBy,
    'CREAR',
    'clientes',
    newClient.id,
    `El usuario ${creatorName} registró al cliente '${name}' con teléfono ${phone} y dirección '${address}'.`
  );
  saveDB(db);
  return newClient;
}

export function updateClient(
  clientId: string,
  input: { name: string; phone: string; address: string; updatedBy: string }
): Client {
  const { name, phone, address, updatedBy } = input;
  if (!name || !phone || !address || !updatedBy) {
    throw new Error('Faltan campos obligatorios para actualizar cliente.');
  }

  const db = loadDB();
  const idx = db.clients.findIndex((c) => c.id === clientId);
  if (idx === -1) {
    throw new Error('Cliente no encontrado.');
  }

  const oldName = db.clients[idx].name;
  const updatedClient: Client = {
    ...db.clients[idx],
    name,
    phone,
    address,
  };
  db.clients[idx] = updatedClient;

  const editor = db.users.find((u) => u.id === updatedBy);
  const editorName = editor
    ? `${editor.name} (${editor.role.toUpperCase()})`
    : 'Usuario Desconocido';
  appendAudit(
    db,
    updatedBy,
    'EDITAR',
    'clientes',
    clientId,
    `El usuario ${editorName} actualizó datos del cliente '${oldName}' (ID: ${clientId}).`
  );
  saveDB(db);
  return updatedClient;
}

export function toggleClientStatus(clientId: string, userId: string): Client {
  if (!userId) {
    throw new Error('Identificador del usuario operador requerido.');
  }

  const db = loadDB();
  const client = db.clients.find((c) => c.id === clientId);
  if (!client) {
    throw new Error('Cliente no encontrado.');
  }

  const user = db.users.find((u) => u.id === userId);
  if (!user || !['administrador', 'secretaria'].includes(user.role)) {
    throw new Error('No tienes permisos para inactivar/activar clientes.');
  }

  const newStatus = client.status === 'activo' ? 'inactivo' : 'activo';
  client.status = newStatus;

  const userName = `${user.name} (${user.role.toUpperCase()})`;
  const action = newStatus === 'activo' ? 'ACTIVAR' : 'INACTIVAR';
  appendAudit(
    db,
    userId,
    action,
    'clientes',
    clientId,
    `El usuario ${userName} cambió el estado del cliente '${client.name}' a ${newStatus.toUpperCase()}.`
  );
  saveDB(db);
  return client;
}

export function deleteClient(clientId: string, userId: string): void {
  if (!userId) {
    throw new Error('Identificador del administrador requerido.');
  }

  const db = loadDB();
  const user = db.users.find((u) => u.id === userId);
  if (!user || user.role !== 'administrador') {
    throw new Error('Permiso denegado. Solo el administrador puede eliminar registros permanentemente.');
  }

  const client = db.clients.find((c) => c.id === clientId);
  if (!client) {
    throw new Error('Cliente no encontrado.');
  }

  db.clients = db.clients.filter((c) => c.id !== clientId);
  appendAudit(
    db,
    userId,
    'ELIMINAR',
    'clientes',
    clientId,
    `Eliminación permanente del cliente: ${client.name}.`
  );
  saveDB(db);
}

export function approveLoan(input: {
  clientId: string;
  approvedBy: string;
  amount: number;
  interestRate: number;
  frequency: PaymentFrequency;
  collectorId?: string | null;
}): Loan {
  const { clientId, approvedBy, amount, interestRate, frequency, collectorId } = input;
  if (!clientId || !approvedBy || amount == null || interestRate == null || !frequency) {
    throw new Error('Faltan campos obligatorios para aprobar préstamo.');
  }

  const db = loadDB();
  const client = db.clients.find((c) => c.id === clientId);
  if (!client) {
    throw new Error('Cliente no encontrado.');
  }

  const user = db.users.find((u) => u.id === approvedBy);
  if (!user || !['administrador', 'secretaria'].includes(user.role)) {
    throw new Error('No tienes permisos para aprobar préstamos.');
  }

  const totalPayable = Math.round(Number(amount) * (1 + Number(interestRate) / 100));
  const newLoan: Loan = {
    id: createId('loan'),
    clientId,
    approvedBy,
    amount: Number(amount),
    interestRate: Number(interestRate),
    frequency,
    totalPayable,
    balance: totalPayable,
    status: 'activo',
    createdAt: getNowIso(),
    collectorId: collectorId || undefined,
  };

  db.loans.push(newLoan);
  const approverName = `${user.name} (${user.role.toUpperCase()})`;
  let msg = `El usuario ${approverName} aprobó un préstamo de $${Math.round(amount).toLocaleString('es-CO')} COP al cliente '${client.name}' con interés ${interestRate}% (${frequency}). Total: $${totalPayable.toLocaleString('es-CO')} COP.`;
  if (collectorId) {
    const coll = db.users.find((u) => u.id === collectorId);
    if (coll) {
      msg += ` Cobrador asignado: ${coll.name}.`;
    }
  }

  appendAudit(db, approvedBy, 'APROBAR_PRESTAMO', 'prestamos', newLoan.id, msg);
  saveDB(db);
  return newLoan;
}

export function toggleLoanStatus(
  loanId: string,
  userId: string,
  status: 'activo' | 'mora' | 'pagado'
): Loan {
  if (!userId || !status) {
    throw new Error('Faltan campos obligatorios.');
  }

  const db = loadDB();
  const loan = db.loans.find((l) => l.id === loanId);
  if (!loan) {
    throw new Error('Préstamo no encontrado.');
  }

  const user = db.users.find((u) => u.id === userId);
  if (!user || !['administrador', 'secretaria'].includes(user.role)) {
    throw new Error('Permisos insuficientes.');
  }

  const oldStatus = loan.status;
  loan.status = status;

  const userName = `${user.name} (${user.role.toUpperCase()})`;
  const client = db.clients.find((c) => c.id === loan.clientId);
  const clientName = client ? client.name : 'Desconocido';
  appendAudit(
    db,
    userId,
    'EDITAR',
    'prestamos',
    loanId,
    `El usuario ${userName} cambió el estado del préstamo de '${clientName}' de ${oldStatus.toUpperCase()} a ${status.toUpperCase()}.`
  );
  saveDB(db);
  return loan;
}

export function updateLoanCollector(
  loanId: string,
  userId: string,
  collectorId: string | null
): Loan {
  if (!userId) {
    throw new Error('Faltan campos obligatorios.');
  }

  const db = loadDB();
  const loan = db.loans.find((l) => l.id === loanId);
  if (!loan) {
    throw new Error('Préstamo no encontrado.');
  }

  const user = db.users.find((u) => u.id === userId);
  if (!user || !['administrador', 'secretaria'].includes(user.role)) {
    throw new Error('Permisos insuficientes.');
  }

  loan.collectorId = collectorId || undefined;

  const userName = `${user.name} (${user.role.toUpperCase()})`;
  const client = db.clients.find((c) => c.id === loan.clientId);
  const clientName = client ? client.name : 'Desconocido';

  let msg = '';
  if (collectorId) {
    const coll = db.users.find((u) => u.id === collectorId);
    const collName = coll ? coll.name : 'Desconocido';
    msg = `El usuario ${userName} asignó al cobrador ${collName} para la tarjeta de '${clientName}'.`;
  } else {
    msg = `El usuario ${userName} desasignó el cobrador para la tarjeta de '${clientName}'.`;
  }

  appendAudit(db, userId, 'EDITAR', 'prestamos', loanId, msg);
  saveDB(db);
  return loan;
}

export function deleteLoan(loanId: string, userId: string): void {
  if (!userId) {
    throw new Error('Identificador del administrador requerido.');
  }

  const db = loadDB();
  const user = db.users.find((u) => u.id === userId);
  if (!user || user.role !== 'administrador') {
    throw new Error('Solo el administrador puede eliminar préstamos permanentemente.');
  }

  const loan = db.loans.find((l) => l.id === loanId);
  if (!loan) {
    throw new Error('Préstamo no encontrado.');
  }

  db.loans = db.loans.filter((l) => l.id !== loanId);
  db.payments = db.payments.filter((p) => p.loanId !== loanId);
  appendAudit(
    db,
    userId,
    'ELIMINAR',
    'prestamos',
    loanId,
    `Préstamo ${loanId} eliminado permanentemente junto con sus pagos.`
  );
  saveDB(db);
}

export function registerPayment(input: {
  loanId: string;
  userId: string;
  amountPaid: number;
  notes?: string;
}): { payment: Payment; loan: Loan } {
  const { loanId, userId, amountPaid, notes } = input;
  if (!loanId || !userId || amountPaid == null) {
    throw new Error('Faltan campos obligatorios para registrar pago.');
  }

  const amount = Number(amountPaid);
  if (Number.isNaN(amount) || amount <= 0) {
    throw new Error('El monto del pago debe ser mayor a cero.');
  }

  const db = loadDB();
  const loan = db.loans.find((l) => l.id === loanId);
  if (!loan) {
    throw new Error('Préstamo no encontrado o inactivo.');
  }

  const user = db.users.find((u) => u.id === userId);
  if (!user) {
    throw new Error('Usuario no autorizado para registrar pagos.');
  }

  if (user.role === 'cobrador' && user.status !== 'activo') {
    throw new Error('El cobrador se encuentra inactivo.');
  }

  const prevBalance = Number(loan.balance);
  const newBalance = Math.max(0, prevBalance - amount);
  loan.balance = newBalance;
  if (newBalance === 0) {
    loan.status = 'pagado';
  }

  const newPayment: Payment = {
    id: createId('pay'),
    loanId,
    userId,
    amountPaid: amount,
    paymentDate: getNowIso(),
    notes: notes || 'Recaudo ordinario',
  };

  db.payments.push(newPayment);

  const client = db.clients.find((c) => c.id === loan.clientId);
  const clientName = client ? client.name : 'Desconocido';
  const collName = `${user.name} (${user.role.toUpperCase()})`;
  appendAudit(
    db,
    userId,
    'REGISTRAR_PAGO',
    'pagos',
    newPayment.id,
    `El cobrador ${collName} recaudó un abono de $${Math.round(amount).toLocaleString('es-CO')} COP para el cliente '${clientName}'. Saldo anterior: $${Math.round(prevBalance).toLocaleString('es-CO')} -> Nuevo saldo: $${Math.round(newBalance).toLocaleString('es-CO')} COP.`
  );
  saveDB(db);

  return { payment: newPayment, loan };
}

export function createUser(input: {
  name: string;
  email: string;
  role: UserRole;
  phone?: string;
  adminId: string;
}): User {
  const { name, email, role, phone, adminId } = input;
  if (!name || !email || !role || !adminId) {
    throw new Error('Faltan campos obligatorios para crear usuario.');
  }

  const db = loadDB();
  const admin = db.users.find((u) => u.id === adminId);
  if (!admin || admin.role !== 'administrador') {
    throw new Error('Operación denegada. Solo administradores pueden gestionar usuarios.');
  }

  if (db.users.some((u) => u.email.toLowerCase() === email.toLowerCase())) {
    throw new Error('El correo electrónico ya está registrado.');
  }

  const newUser: User = {
    id: createId('usr'),
    name,
    email,
    role,
    status: 'activo',
    phone: phone || '',
    createdAt: getNowIso(),
  };

  db.users.push(newUser);
  appendAudit(
    db,
    adminId,
    'CREAR',
    'usuarios',
    newUser.id,
    `Usuario creado: ${name} con rol ${role.toUpperCase()}. Correo: ${email}.`
  );
  saveDB(db);
  return newUser;
}

export function toggleUserStatus(userId: string, adminId: string): User {
  if (!adminId) {
    throw new Error('ID de administrador requerido.');
  }

  const db = loadDB();
  const admin = db.users.find((u) => u.id === adminId);
  if (!admin || admin.role !== 'administrador') {
    throw new Error('Solo administradores pueden activar/inactivar usuarios.');
  }

  if (userId === adminId) {
    throw new Error('No puedes desactivarte a ti mismo.');
  }

  const user = db.users.find((u) => u.id === userId);
  if (!user) {
    throw new Error('Usuario no encontrado.');
  }

  const newStatus = user.status === 'activo' ? 'inactivo' : 'activo';
  user.status = newStatus;

  appendAudit(
    db,
    adminId,
    newStatus === 'inactivo' ? 'INACTIVAR' : 'ACTIVAR',
    'usuarios',
    userId,
    `Estado del usuario ${user.name} cambiado a: ${newStatus.toUpperCase()}.`
  );
  saveDB(db);
  return user;
}
