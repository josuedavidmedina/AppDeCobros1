/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type UserRole = 'administrador' | 'secretaria' | 'cobrador';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  status: 'activo' | 'inactivo';
  phone?: string;
  createdAt: string;
}

export interface Client {
  id: string;
  name: string;
  phone: string;
  address: string;
  status: 'activo' | 'inactivo';
  createdBy: string; // User.id
  createdAt: string;
}

export type PaymentFrequency = 'diario' | 'semanal' | 'quincenal' | 'mensual';

export interface Loan {
  id: string;
  clientId: string;
  approvedBy: string; // User.id
  amount: number;       // Capital prestado
  interestRate: number; // Porcentaje de interés (e.g. 20 para 20%)
  frequency: PaymentFrequency;
  balance: number;      // Saldo pendiente actual
  totalPayable: number; // Monto + intereses calculados inicialmente (amount * (1 + interestRate/100))
  status: 'activo' | 'pagado' | 'mora';
  createdAt: string;
  collectorId?: string; // Cobrador asignado
}

export interface Payment {
  id: string;
  loanId: string;
  userId: string; // User.id (cobrador, secretaria, admin)
  amountPaid: number;
  paymentDate: string;
  notes?: string;
}

export interface AuditLog {
  id: string;
  userId: string;
  userName: string;
  role: UserRole;
  action: string;      // 'CREAR', 'EDITAR', 'INACTIVAR', 'ELIMINAR', 'APROBAR_PRESTAMO', 'REGISTRAR_PAGO'
  targetTable: string; // 'usuarios', 'clientes', 'prestamos', 'pagos'
  targetId: string;
  details: string;     // JSON or text description
  timestamp: string;
}

export interface DBState {
  users: User[];
  clients: Client[];
  loans: Loan[];
  payments: Payment[];
  audits: AuditLog[];
}
