/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { User, Client, Loan, Payment, AuditLog, PaymentFrequency } from '../types.js';
import { 
  Users, DollarSign, Activity, FileText, CheckCircle, AlertTriangle, 
  Trash2, UserPlus, FilePlus, CreditCard, Search, ArrowUpRight, 
  ToggleLeft, ToggleRight, Edit, AlertCircle, TrendingUp, Calendar, MapPin, Phone,
  Check, ChevronDown, ChevronUp, BookOpen, Printer
} from 'lucide-react';

interface AdminPanelProps {
  currentUser: User;
  clients: Client[];
  loans: Loan[];
  payments: Payment[];
  audits: AuditLog[];
  systemUsers: User[];
  onRefresh: () => void;
}

export default function AdminPanel({
  currentUser,
  clients,
  loans,
  payments,
  audits,
  systemUsers,
  onRefresh
}: AdminPanelProps) {
  const isAdmin = currentUser.role === 'administrador';
  const isSecretary = currentUser.role === 'secretaria';

  // State
  const [activeTab, setActiveTab] = useState<'resumen' | 'recolecta' | 'clientes' | 'prestamos' | 'pagos' | 'usuarios' | 'auditoria'>('recolecta');
  
  // Recolecta Semanal States
  const [recolectaSearch, setRecolectaSearch] = useState('');
  const [recolectaStatusFilter, setRecolectaStatusFilter] = useState<'activos' | 'todos' | 'pagados'>('activos');
  const [recolectaCollectorFilter, setRecolectaCollectorFilter] = useState<string>('todos');
  const [recolectaSortBy, setRecolectaSortBy] = useState<string>('estado-pendientes');
  const [expandingLoanId, setExpandingLoanId] = useState<string | null>(null);
  const [recolectaAmount, setRecolectaAmount] = useState<string>('');
  const [recolectaNotes, setRecolectaNotes] = useState<string>('Recolecta semanal de tarjeta física');
  const [successNotification, setSuccessNotification] = useState<string | null>(null);
  const [printingPayment, setPrintingPayment] = useState<Payment | null>(null);

  // Tab-specific filters & form states
  const [clientSearch, setClientSearch] = useState('');
  const [auditSearch, setAuditSearch] = useState('');
  
  // Form modal/expanded toggles
  const [showClientForm, setShowClientForm] = useState(false);
  const [showLoanForm, setShowLoanForm] = useState(false);
  const [showPaymentForm, setShowPaymentForm] = useState(false);
  const [showUserForm, setShowUserForm] = useState(false);

  // Client form states
  const [clientName, setClientName] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [clientAddress, setClientAddress] = useState('');
  const [editingClient, setEditingClient] = useState<Client | null>(null);

  // Loan form states
  const [loanClientId, setLoanClientId] = useState('');
  const [loanAmount, setLoanAmount] = useState('');
  const [loanInterestRate, setLoanInterestRate] = useState('20');
  const [loanFrequency, setLoanFrequency] = useState<PaymentFrequency>('diario');

  // Payment form states
  const [payLoanId, setPayLoanId] = useState('');
  const [payAmount, setPayAmount] = useState('');
  const [payNotes, setPayNotes] = useState('');

  // User form states
  const [userName, setUserName] = useState('');
  const [userEmail, setUserEmail] = useState('');
  const [userPhone, setUserPhone] = useState('');
  const [userRole, setUserRole] = useState<'administrador' | 'secretaria' | 'cobrador'>('secretaria');

  // Summary Metrics State (Only for Admin)
  const [summary, setSummary] = useState({
    totalCapitalPrestado: 0,
    totalRetornado: 0,
    totalSaldoPendiente: 0,
    totalInteresesEsperados: 0,
    activeLoansCount: 0,
    overdueLoansCount: 0,
    paidLoansCount: 0,
    cobradoresCount: 0
  });

  // Helper for computing physical cards
  const getLoanDetails = (loan: Loan) => {
    let slotsCount = 24;
    if (loan.frequency === 'diario') slotsCount = 24;
    else if (loan.frequency === 'semanal') slotsCount = 10;
    else if (loan.frequency === 'quincenal') slotsCount = 6;
    else if (loan.frequency === 'mensual') slotsCount = 3;
    
    // Installment amount
    const installmentAmount = Math.ceil(loan.totalPayable / slotsCount);
    
    // Total paid so far
    const totalPaid = loan.totalPayable - loan.balance;
    
    // How many slots paid
    const paidSlotsCount = Math.min(slotsCount, Math.round(totalPaid / installmentAmount));
    
    return { slotsCount, installmentAmount, paidSlotsCount };
  };

  // Submit payment from Recolecta Semanal card
  const handleRecolectaSubmit = async (loanId: string, amount: number, notes: string) => {
    if (!loanId || amount <= 0) {
      alert('Por favor ingrese un monto válido de abono mayor a cero.');
      return;
    }

    try {
      const res = await fetch('/api/payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          loanId,
          userId: currentUser.id,
          amountPaid: amount,
          notes: notes || 'Recolecta semanal de tarjeta física'
        })
      });

      if (res.ok) {
        setExpandingLoanId(null);
        setRecolectaAmount('');
        setRecolectaNotes('Recolecta semanal de tarjeta física');
        setSuccessNotification('¡Abono registrado con éxito en la tarjeta!');
        setTimeout(() => setSuccessNotification(null), 4000);
        onRefresh();
      } else {
        const err = await res.json();
        alert(err.error || 'Error al registrar el cobro en la tarjeta.');
      }
    } catch (e) {
      console.error(e);
      alert('Ocurrió un error de red al intentar registrar el cobro.');
    }
  };

  // Assign or change collector for a loan
  const handleAssignCollector = async (loanId: string, collectorId: string) => {
    try {
      const res = await fetch(`/api/loans/${loanId}/collector`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: currentUser.id,
          collectorId: collectorId || null
        })
      });
      if (res.ok) {
        setSuccessNotification('¡Cobrador asignado exitosamente a la tarjeta!');
        setTimeout(() => setSuccessNotification(null), 3000);
        onRefresh();
      } else {
        const err = await res.json();
        alert(err.error || 'Error al asignar cobrador.');
      }
    } catch (e) {
      console.error(e);
      alert('Error de red al intentar asignar cobrador.');
    }
  };

  // Load summary reports if admin
  useEffect(() => {
    if (isAdmin) {
      fetch(`/api/reports/summary?userId=${currentUser.id}`)
        .then(res => res.json())
        .then(data => {
          if (!data.error) {
            setSummary(data);
          }
        })
        .catch(err => console.error('Error fetching summary:', err));
    }
  }, [isAdmin, currentUser.id, loans, payments]);

  // Adjust starting tab for secretary since summary is admin-only
  useEffect(() => {
    if (isSecretary && activeTab === 'resumen') {
      setActiveTab('recolecta');
    }
  }, [isSecretary, activeTab]);

  // Submit Client
  const handleClientSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientName || !clientPhone || !clientAddress) {
      alert('Por favor complete todos los campos obligatorios.');
      return;
    }

    try {
      let url = '/api/clients';
      let method = 'POST';
      let body: any = {
        name: clientName,
        phone: clientPhone,
        address: clientAddress,
        createdBy: currentUser.id
      };

      if (editingClient) {
        url = `/api/clients/${editingClient.id}`;
        method = 'PUT';
        body = {
          name: clientName,
          phone: clientPhone,
          address: clientAddress,
          updatedBy: currentUser.id
        };
      }

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });

      if (res.ok) {
        setClientName('');
        setClientPhone('');
        setClientAddress('');
        setEditingClient(null);
        setShowClientForm(false);
        onRefresh();
      } else {
        const err = await res.json();
        alert(err.error || 'Error al guardar cliente.');
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Toggle Client Active Status
  const handleClientToggle = async (clientId: string) => {
    try {
      const res = await fetch(`/api/clients/${clientId}/toggle`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: currentUser.id })
      });
      if (res.ok) {
        onRefresh();
      } else {
        const err = await res.json();
        alert(err.error);
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Permanent Delete Client (Admin only)
  const handleClientDelete = async (clientId: string) => {
    if (!window.confirm('¿Está seguro de eliminar permanentemente a este cliente? Esta acción borrará su historial de préstamos y no se puede deshacer.')) {
      return;
    }
    try {
      const res = await fetch(`/api/clients/${clientId}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: currentUser.id })
      });
      if (res.ok) {
        onRefresh();
      } else {
        const err = await res.json();
        alert(err.error);
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Submit Loan
  const handleLoanSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loanClientId || !loanAmount || !loanInterestRate || !loanFrequency) {
      alert('Por favor complete todos los campos.');
      return;
    }

    try {
      const res = await fetch('/api/loans', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clientId: loanClientId,
          approvedBy: currentUser.id,
          amount: Number(loanAmount),
          interestRate: Number(loanInterestRate),
          frequency: loanFrequency
        })
      });

      if (res.ok) {
        setLoanClientId('');
        setLoanAmount('');
        setLoanInterestRate('20');
        setShowLoanForm(false);
        onRefresh();
      } else {
        const err = await res.json();
        alert(err.error);
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Delete Loan permanently (Admin only)
  const handleLoanDelete = async (loanId: string) => {
    if (!window.confirm('¿Está seguro de eliminar este préstamo de forma permanente? Se eliminarán también todos los pagos registrados contra él.')) {
      return;
    }
    try {
      const res = await fetch(`/api/loans/${loanId}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: currentUser.id })
      });
      if (res.ok) {
        onRefresh();
      } else {
        const err = await res.json();
        alert(err.error);
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Change loan status (e.g., Active vs Overdue/Mora)
  const handleLoanStatusChange = async (loanId: string, status: 'activo' | 'mora' | 'pagado') => {
    try {
      const res = await fetch(`/api/loans/${loanId}/toggle`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: currentUser.id, status })
      });
      if (res.ok) {
        onRefresh();
      } else {
        const err = await res.json();
        alert(err.error);
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Submit Payment
  const handlePaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payLoanId || !payAmount) {
      alert('Por favor complete todos los campos obligatorios.');
      return;
    }

    try {
      const res = await fetch('/api/payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          loanId: payLoanId,
          userId: currentUser.id,
          amountPaid: Number(payAmount),
          notes: payNotes
        })
      });

      if (res.ok) {
        setPayLoanId('');
        setPayAmount('');
        setPayNotes('');
        setShowPaymentForm(false);
        onRefresh();
      } else {
        const err = await res.json();
        alert(err.error);
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Submit User (Admin only)
  const handleUserSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userName || !userEmail || !userRole) {
      alert('Por favor complete todos los campos obligatorios.');
      return;
    }

    try {
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: userName,
          email: userEmail,
          role: userRole,
          phone: userPhone,
          adminId: currentUser.id
        })
      });

      if (res.ok) {
        setUserName('');
        setUserEmail('');
        setUserPhone('');
        setShowUserForm(false);
        onRefresh();
      } else {
        const err = await res.json();
        alert(err.error);
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Toggle User Active Status (Admin only)
  const handleUserToggle = async (targetUserId: string) => {
    try {
      const res = await fetch(`/api/users/${targetUserId}/toggle`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ adminId: currentUser.id })
      });
      if (res.ok) {
        onRefresh();
      } else {
        const err = await res.json();
        alert(err.error);
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Helper getters
  const getClientNameById = (id: string) => {
    const c = clients.find(cl => cl.id === id);
    return c ? c.name : 'Cliente Inactivo/Eliminado';
  };

  const getUserNameById = (id: string) => {
    const u = systemUsers.find(us => us.id === id);
    return u ? u.name : 'Cobrador/Servidor';
  };

  // Filter clients based on search
  const filteredClients = clients.filter(c => 
    c.name.toLowerCase().includes(clientSearch.toLowerCase()) ||
    c.phone.includes(clientSearch) ||
    c.address.toLowerCase().includes(clientSearch.toLowerCase())
  );

  // Filter audit logs based on search
  const filteredAudits = audits.filter(a =>
    a.userName.toLowerCase().includes(auditSearch.toLowerCase()) ||
    a.action.toLowerCase().includes(auditSearch.toLowerCase()) ||
    a.details.toLowerCase().includes(auditSearch.toLowerCase())
  );

  return (
    <div className="flex-1 bg-gray-50 min-h-[calc(100vh-80px)] p-6">
      
      {/* Tab Navigation Menu */}
      <div className="mb-6 bg-white border border-gray-100 rounded-2xl p-2 flex flex-wrap gap-1.5 shadow-sm">
        {isAdmin && (
          <button
            id="tab-resumen"
            onClick={() => setActiveTab('resumen')}
            className={`px-4 py-2.5 rounded-xl text-xs font-semibold tracking-tight transition-all flex items-center gap-2 ${
              activeTab === 'resumen' 
                ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/10' 
                : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
            }`}
          >
            <TrendingUp className="w-4 h-4" /> Resumen General
          </button>
        )}
        <button
          id="tab-recolecta"
          onClick={() => setActiveTab('recolecta')}
          className={`px-4 py-2.5 rounded-xl text-xs font-semibold tracking-tight transition-all flex items-center gap-2 ${
            activeTab === 'recolecta' 
              ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/10' 
              : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
          }`}
        >
          <CreditCard className="w-4 h-4" /> Recolecta Semanal (Tarjetas)
        </button>
        <button
          id="tab-clientes"
          onClick={() => setActiveTab('clientes')}
          className={`px-4 py-2.5 rounded-xl text-xs font-semibold tracking-tight transition-all flex items-center gap-2 ${
            activeTab === 'clientes' 
              ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/10' 
              : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
          }`}
        >
          <Users className="w-4 h-4" /> Clientes ({clients.length})
        </button>
        <button
          id="tab-prestamos"
          onClick={() => setActiveTab('prestamos')}
          className={`px-4 py-2.5 rounded-xl text-xs font-semibold tracking-tight transition-all flex items-center gap-2 ${
            activeTab === 'prestamos' 
              ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/10' 
              : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
          }`}
        >
          <FileText className="w-4 h-4" /> Préstamos ({loans.length})
        </button>
        <button
          id="tab-pagos"
          onClick={() => setActiveTab('pagos')}
          className={`px-4 py-2.5 rounded-xl text-xs font-semibold tracking-tight transition-all flex items-center gap-2 ${
            activeTab === 'pagos' 
              ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/10' 
              : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
          }`}
        >
          <DollarSign className="w-4 h-4" /> Historial de Pagos ({payments.length})
        </button>
        {isAdmin && (
          <>
            <button
              id="tab-usuarios"
              onClick={() => setActiveTab('usuarios')}
              className={`px-4 py-2.5 rounded-xl text-xs font-semibold tracking-tight transition-all flex items-center gap-2 ${
                activeTab === 'usuarios' 
                  ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/10' 
                  : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
              }`}
            >
              <UserPlus className="w-4 h-4" /> Personal de Oficina
            </button>
            <button
              id="tab-auditoria"
              onClick={() => setActiveTab('auditoria')}
              className={`px-4 py-2.5 rounded-xl text-xs font-semibold tracking-tight transition-all flex items-center gap-2 ${
                activeTab === 'auditoria' 
                  ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/10' 
                  : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
              }`}
            >
              <Activity className="w-4 h-4" /> Auditoría Completa
            </button>
          </>
        )}
      </div>

      {/* 1. RESUMEN TAB */}
      {isAdmin && activeTab === 'resumen' && (
        <div className="space-y-6 animate-fade-in font-sans">
          
          {/* Welcome and General status */}
          <div className="bg-white border border-gray-100 rounded-3xl p-6 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div className="space-y-1">
              <span className="text-[10px] font-extrabold text-emerald-700 bg-emerald-50 border border-emerald-100 uppercase px-3 py-1 rounded-full tracking-wider">
                Consola del Administrador
              </span>
              <h2 className="text-xl font-black text-gray-900 tracking-tight pt-1">Resumen del Estado Financiero</h2>
              <p className="text-xs text-gray-400">Monitoreo de capital colocado, cobranza en calle y efectividad de recaudo.</p>
            </div>
            <div className="bg-emerald-50 px-4 py-3 rounded-2xl border border-emerald-100 flex items-center gap-3">
              <span className="relative flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
              </span>
              <div>
                <p className="text-[10px] font-bold text-emerald-800 uppercase leading-none">Servidor Central</p>
                <p className="text-[11px] font-bold text-emerald-950 font-mono pt-0.5">Sincronizado &bull; En línea</p>
              </div>
            </div>
          </div>

          {/* Bento Grid Stats */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            
            <div 
              onClick={() => setActiveTab('prestamos')}
              className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm relative overflow-hidden cursor-pointer hover:border-emerald-200 hover:shadow-md transition-all duration-200 group"
              title="Haga clic para ver Préstamos"
            >
              <div className="absolute right-4 top-4 bg-emerald-50 p-2.5 rounded-xl text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white transition-all duration-200">
                <TrendingUp className="w-5 h-5" />
              </div>
              <p className="text-xs font-semibold text-gray-400 font-mono uppercase tracking-wider">Capital Colocado</p>
              <h3 className="text-2xl font-black text-gray-900 mt-2 font-mono">
                ${summary.totalCapitalPrestado.toLocaleString('es-CO')}
              </h3>
              <p className="text-[10px] text-gray-400 mt-1 flex items-center gap-1">
                <span>Capital total entregado a clientes</span>
                <span className="text-emerald-600 font-bold group-hover:translate-x-1 transition-transform">&rarr;</span>
              </p>
            </div>

            <div 
              onClick={() => setActiveTab('pagos')}
              className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm relative overflow-hidden cursor-pointer hover:border-blue-200 hover:shadow-md transition-all duration-200 group"
              title="Haga clic para ver Pagos"
            >
              <div className="absolute right-4 top-4 bg-blue-50 p-2.5 rounded-xl text-blue-600 group-hover:bg-blue-600 group-hover:text-white transition-all duration-200">
                <CheckCircle className="w-5 h-5" />
              </div>
              <p className="text-xs font-semibold text-gray-400 font-mono uppercase tracking-wider">Recaudo Retornado</p>
              <h3 className="text-2xl font-black text-blue-700 mt-2 font-mono">
                ${summary.totalRetornado.toLocaleString('es-CO')}
              </h3>
              <div className="flex items-center gap-1.5 mt-1">
                <span className="text-[10px] font-bold bg-blue-50 text-blue-700 px-1.5 py-0.5 rounded-md font-mono">
                  {summary.totalCapitalPrestado > 0 
                    ? `${Math.round((summary.totalRetornado / (summary.totalCapitalPrestado + summary.totalInteresesEsperados)) * 100)}%` 
                    : '0%'}
                </span>
                <span className="text-[10px] text-gray-400 flex items-center gap-1">
                  <span>del total proyectado</span>
                  <span className="text-blue-600 font-bold group-hover:translate-x-1 transition-transform">&rarr;</span>
                </span>
              </div>
            </div>

            <div 
              onClick={() => {
                setActiveTab('recolecta');
                setRecolectaStatusFilter('activos');
              }}
              className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm relative overflow-hidden cursor-pointer hover:border-rose-200 hover:shadow-md transition-all duration-200 group"
              title="Haga clic para ver Planilla de Recolección"
            >
              <div className="absolute right-4 top-4 bg-rose-50 p-2.5 rounded-xl text-rose-600 group-hover:bg-rose-600 group-hover:text-white transition-all duration-200">
                <DollarSign className="w-5 h-5" />
              </div>
              <p className="text-xs font-semibold text-gray-400 font-mono uppercase tracking-wider">Capital en Calle</p>
              <h3 className="text-2xl font-black text-rose-700 mt-2 font-mono">
                ${summary.totalSaldoPendiente.toLocaleString('es-CO')}
              </h3>
              <p className="text-[10px] text-gray-400 mt-1 flex items-center gap-1">
                <span>Saldos pendientes de cobrar</span>
                <span className="text-rose-600 font-bold group-hover:translate-x-1 transition-transform">&rarr;</span>
              </p>
            </div>

            <div 
              onClick={() => setActiveTab('prestamos')}
              className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm relative overflow-hidden cursor-pointer hover:border-indigo-200 hover:shadow-md transition-all duration-200 group"
              title="Haga clic para ver Préstamos y Utilidad"
            >
              <div className="absolute right-4 top-4 bg-indigo-50 p-2.5 rounded-xl text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white transition-all duration-200">
                <Activity className="w-5 h-5" />
              </div>
              <p className="text-xs font-semibold text-gray-400 font-mono uppercase tracking-wider">Intereses Estimados</p>
              <h3 className="text-2xl font-black text-indigo-700 mt-2 font-mono">
                +${summary.totalInteresesEsperados.toLocaleString('es-CO')}
              </h3>
              <p className="text-[10px] text-gray-400 mt-1 flex items-center gap-1">
                <span>Margen total de utilidad pactada</span>
                <span className="text-indigo-600 font-bold group-hover:translate-x-1 transition-transform">&rarr;</span>
              </p>
            </div>

          </div>

          {/* Operational metrics & Workload division */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* Quick Loan status indicators & Frequency Breakdown */}
            <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm space-y-4">
              <div>
                <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest">
                  Cartera y Frecuencias
                </h4>
                <p className="text-[11px] text-gray-400">Distribución de tarjetas por estado.</p>
              </div>
              
              <div className="space-y-2 font-sans text-xs">
                <div 
                  onClick={() => {
                    setActiveTab('recolecta');
                    setRecolectaStatusFilter('activos');
                  }}
                  className="flex justify-between items-center bg-gray-50/70 hover:bg-emerald-50/50 p-3 rounded-xl border border-gray-100 cursor-pointer transition-all"
                  title="Ver tarjetas activas"
                >
                  <span className="flex items-center gap-2 text-emerald-800 font-semibold">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 block" /> Tarjetas Activas
                  </span>
                  <span className="font-bold text-gray-900 font-mono text-sm">{summary.activeLoansCount} &rarr;</span>
                </div>

                <div 
                  onClick={() => {
                    setActiveTab('recolecta');
                    setRecolectaStatusFilter('todos');
                    // We can also sort or highlight mora cards
                  }}
                  className="flex justify-between items-center bg-rose-50/50 hover:bg-rose-100/50 p-3 rounded-xl border border-rose-100 cursor-pointer transition-all"
                  title="Ver todas las tarjetas"
                >
                  <span className="flex items-center gap-2 text-rose-800 font-semibold">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-500 block animate-pulse" /> Tarjetas en Mora
                  </span>
                  <span className="font-bold text-rose-900 font-mono text-sm">{summary.overdueLoansCount} &rarr;</span>
                </div>

                <div 
                  onClick={() => {
                    setActiveTab('recolecta');
                    setRecolectaStatusFilter('pagados');
                  }}
                  className="flex justify-between items-center bg-blue-50/50 hover:bg-blue-100/50 p-3 rounded-xl border border-blue-100 cursor-pointer transition-all"
                  title="Ver tarjetas pagadas"
                >
                  <span className="flex items-center gap-2 text-blue-800 font-semibold">
                    <span className="w-2.5 h-2.5 rounded-full bg-blue-500 block" /> Completadas (Saldadas)
                  </span>
                  <span className="font-bold text-blue-900 font-mono text-sm">{summary.paidLoansCount} &rarr;</span>
                </div>
              </div>

              {/* Frequency Breakdown Pie/List */}
              <div className="pt-3 border-t border-gray-100 space-y-2">
                <h5 className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Frecuencia de Pagos Pactada</h5>
                <div className="grid grid-cols-3 gap-2 text-center text-xs">
                  <div className="bg-gray-50 p-2.5 rounded-xl border border-gray-100">
                    <p className="text-[10px] text-gray-400">Diarios</p>
                    <p className="text-xs font-extrabold text-gray-800 pt-0.5">
                      {loans.filter(l => l.frequency === 'diario' && l.status !== 'pagado').length}
                    </p>
                  </div>
                  <div className="bg-gray-50 p-2.5 rounded-xl border border-gray-100">
                    <p className="text-[10px] text-gray-400">Semanales</p>
                    <p className="text-xs font-extrabold text-gray-800 pt-0.5">
                      {loans.filter(l => l.frequency === 'semanal' && l.status !== 'pagado').length}
                    </p>
                  </div>
                  <div className="bg-gray-50 p-2.5 rounded-xl border border-gray-100">
                    <p className="text-[10px] text-gray-400">Mensuales</p>
                    <p className="text-xs font-extrabold text-gray-800 pt-0.5">
                      {loans.filter(l => l.frequency === 'mensual' && l.status !== 'pagado').length}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Workload workload distribution per collector */}
            <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm space-y-4">
              <div className="flex justify-between items-start">
                <div>
                  <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest">
                    Asignación y Rutas de Cobro
                  </h4>
                  <p className="text-[11px] text-gray-400">Rendimiento y saldo a cargo de cada cobrador.</p>
                </div>
              </div>

              <div className="space-y-3">
                {(() => {
                  const collectors = systemUsers.filter(u => u.role === 'cobrador');
                  const unassigned = loans.filter(l => !l.collectorId && l.status !== 'pagado');
                  const unassignedSum = unassigned.reduce((sum, l) => sum + l.balance, 0);

                  return (
                    <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
                      {collectors.map(col => {
                        const colLoans = loans.filter(l => l.collectorId === col.id && l.status !== 'pagado');
                        const colBalance = colLoans.reduce((sum, l) => sum + l.balance, 0);
                        return (
                          <div 
                            key={col.id} 
                            onClick={() => {
                              setActiveTab('recolecta');
                              setRecolectaCollectorFilter(col.id);
                            }}
                            className="bg-gray-50 hover:bg-emerald-50/40 p-3 rounded-xl border border-gray-100 transition-all flex justify-between items-center text-xs cursor-pointer group"
                            title={`Ver tarjetas asignadas a ${col.name}`}
                          >
                            <div className="space-y-0.5">
                              <p className="font-extrabold text-gray-800 group-hover:text-emerald-950">{col.name}</p>
                              <p className="text-[10px] text-gray-400 font-semibold">{colLoans.length} tarjetas asignadas</p>
                            </div>
                            <div className="text-right flex items-center gap-1.5">
                              <div>
                                <p className="font-bold text-emerald-700 font-mono">${colBalance.toLocaleString('es-CO')}</p>
                                <p className="text-[9px] text-gray-400">en calle</p>
                              </div>
                              <span className="text-emerald-600 font-bold opacity-0 group-hover:opacity-100 transition-opacity">&rarr;</span>
                            </div>
                          </div>
                        );
                      })}

                      {unassigned.length > 0 && (
                        <div 
                          onClick={() => {
                            setActiveTab('recolecta');
                            setRecolectaCollectorFilter('sin-asignar');
                          }}
                          className="bg-amber-50/50 hover:bg-amber-100/50 p-3 rounded-xl border border-amber-100 flex justify-between items-center text-xs cursor-pointer group"
                          title="Ver tarjetas sin asignar"
                        >
                          <div className="space-y-0.5">
                            <p className="font-extrabold text-amber-900">Caja Central (Sin asignar)</p>
                            <p className="text-[10px] text-amber-700 font-semibold">{unassigned.length} tarjetas pendientes</p>
                          </div>
                          <div className="text-right flex items-center gap-1.5">
                            <div>
                              <p className="font-bold text-amber-800 font-mono">${unassignedSum.toLocaleString('es-CO')}</p>
                              <p className="text-[9px] text-gray-400 font-medium">por asignar</p>
                            </div>
                            <span className="text-amber-700 font-bold opacity-0 group-hover:opacity-100 transition-opacity">&rarr;</span>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>
            </div>

            {/* Recents Audits preview */}
            <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm space-y-4 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest flex items-center gap-1.5">
                    <Activity className="w-3.5 h-3.5 text-rose-500" /> Auditoría Operativa Reciente
                  </h4>
                  <button 
                    onClick={() => setActiveTab('auditoria')}
                    className="text-[11px] text-emerald-600 hover:text-emerald-700 font-bold hover:underline"
                  >
                    Ver Todo
                  </button>
                </div>
                <p className="text-[11px] text-gray-400 mb-4">Registro continuo de sucesos importantes.</p>
              </div>

              <div className="flow-root flex-1">
                <ul className="-mb-8">
                  {audits.slice(0, 3).map((log, logIdx) => (
                    <li key={log.id}>
                      <div className="relative pb-5">
                        {logIdx !== 2 ? (
                          <span className="absolute top-4 left-4 -ml-px h-full w-0.5 bg-gray-100" aria-hidden="true" />
                        ) : null}
                        <div className="relative flex space-x-3">
                          <div>
                            <span className={`h-8 w-8 rounded-full flex items-center justify-center ring-8 ring-white ${
                              log.action === 'APROBAR_PRESTAMO' ? 'bg-indigo-50 text-indigo-600 border border-indigo-100' :
                              log.action === 'REGISTRAR_PAGO' ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' :
                              log.action === 'ELIMINAR' ? 'bg-rose-50 text-rose-600 border border-rose-100' : 'bg-gray-50 text-gray-600'
                            }`}>
                              <FileText className="w-3.5 h-3.5" />
                            </span>
                          </div>
                          <div className="flex-1 min-w-0 pt-1.5 flex justify-between space-x-4">
                            <div>
                              <p className="text-xs text-gray-600">
                                <span className="font-bold text-gray-900">{log.userName}</span>{' '}
                                <span className="text-gray-400">({log.role.substring(0, 5)})</span>{' '}
                                <span className="text-gray-500">{log.details}</span>
                              </p>
                            </div>
                            <div className="text-right text-[10px] font-mono text-gray-400 whitespace-nowrap">
                              {new Date(log.timestamp).toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' })}
                            </div>
                          </div>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-4 border-t border-gray-100 text-[11px] text-gray-400 italic">
                Último registro procesado: {audits[0] ? new Date(audits[0].timestamp).toLocaleTimeString('es-CO') : 'S/N'}
              </div>
            </div>

          </div>
        </div>
      )}

      {/* BRAND NEW RECOLECTA SEMANAL TAB */}
      {activeTab === 'recolecta' && (
        <div className="space-y-6 animate-fade-in">
          {/* Main Info Banner */}
          <div className="bg-gradient-to-r from-emerald-600 to-teal-700 rounded-3xl p-6 text-white shadow-xl shadow-emerald-900/10 relative overflow-hidden">
            <div className="relative z-10 space-y-2">
              <span className="bg-emerald-500/30 text-emerald-100 text-[10px] font-extrabold uppercase tracking-widest px-3 py-1 rounded-full border border-emerald-400/20">
                Módulo Oficial de Caja
              </span>
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight">Planilla de Recolección de Tarjetas</h2>
              <p className="text-xs sm:text-sm text-emerald-100 max-w-2xl font-medium">
                Hola, <strong className="text-white">{currentUser.name}</strong>. Desde aquí puede gestionar y registrar los abonos de las cartulinas físicas de cobro recolectadas. Toque cualquier tarjeta para registrar abonos con botones rápidos e intuitivos.
              </p>
            </div>
            {/* Ambient Background Shapes */}
            <div className="absolute right-0 bottom-0 translate-x-1/4 translate-y-1/4 w-64 h-64 bg-emerald-500/10 rounded-full blur-2xl" />
          </div>

          {/* Success Notification Alert */}
          {successNotification && (
            <div className="p-4 bg-emerald-50 border-2 border-emerald-300 text-emerald-900 rounded-2xl text-xs font-bold font-sans shadow-lg flex items-center gap-3 animate-pulse">
              <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center flex-shrink-0 text-emerald-700">
                <Check className="w-5 h-5" />
              </div>
              <div>{successNotification}</div>
            </div>
          )}

          {/* Controls & Search */}
          <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm space-y-4 font-sans">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
              {/* Search bar */}
              <div className="relative lg:col-span-5">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
                <input
                  id="inp-recolecta-search"
                  type="text"
                  placeholder="Buscar por cliente, teléfono o # tarjeta..."
                  value={recolectaSearch}
                  onChange={(e) => setRecolectaSearch(e.target.value)}
                  className="w-full bg-gray-50 border-2 border-gray-100 focus:border-emerald-500 pl-11 pr-4 py-3 rounded-xl text-xs focus:outline-none focus:ring-4 focus:ring-emerald-500/10 transition-all font-medium text-gray-900"
                />
              </div>

              {/* Status Filters */}
              <div className="flex bg-gray-100 p-1 rounded-xl overflow-x-auto lg:col-span-4 scrollbar-none">
                <button
                  type="button"
                  onClick={() => setRecolectaStatusFilter('activos')}
                  className={`px-3 py-2 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${
                    recolectaStatusFilter === 'activos'
                      ? 'bg-white text-gray-900 shadow-sm'
                      : 'text-gray-500 hover:text-gray-900'
                  }`}
                >
                  Activas
                </button>
                <button
                  type="button"
                  onClick={() => setRecolectaStatusFilter('todos')}
                  className={`px-3 py-2 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${
                    recolectaStatusFilter === 'todos'
                      ? 'bg-white text-gray-900 shadow-sm'
                      : 'text-gray-500 hover:text-gray-900'
                  }`}
                >
                  Todas ({loans.length})
                </button>
                <button
                  type="button"
                  onClick={() => setRecolectaStatusFilter('pagados')}
                  className={`px-3 py-2 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${
                    recolectaStatusFilter === 'pagados'
                      ? 'bg-white text-gray-900 shadow-sm'
                      : 'text-gray-500 hover:text-gray-900'
                  }`}
                >
                  Pagadas
                </button>
              </div>

              {/* Collector filter selection */}
              <div className="lg:col-span-3 grid grid-cols-2 gap-2">
                <div>
                  <select
                    id="sel-recolecta-collector"
                    value={recolectaCollectorFilter}
                    onChange={(e) => setRecolectaCollectorFilter(e.target.value)}
                    className="w-full bg-gray-50 border-2 border-gray-100 rounded-xl px-2.5 py-2.5 text-[11px] font-bold text-gray-700 focus:outline-none focus:border-emerald-500 transition-all"
                  >
                    <option value="todos">Cobradores: Todos</option>
                    <option value="sin-asignar">Sin asignar cobrador</option>
                    {systemUsers.filter(u => u.role === 'cobrador').map(u => (
                      <option key={u.id} value={u.id}>Ruta: {u.name.split(' ')[0]}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <select
                    id="sel-recolecta-sort"
                    value={recolectaSortBy}
                    onChange={(e) => setRecolectaSortBy(e.target.value)}
                    className="w-full bg-gray-50 border-2 border-gray-100 rounded-xl px-2.5 py-2.5 text-[11px] font-bold text-gray-700 focus:outline-none focus:border-emerald-500 transition-all"
                  >
                    <option value="estado-pendientes">Pendientes Primero</option>
                    <option value="estado-completadas">Completadas Primero</option>
                    <option value="nombre">Cliente (A-Z)</option>
                    <option value="saldo-mayor">Mayor Saldo</option>
                    <option value="fecha-reciente">Más Recientes</option>
                  </select>
                </div>
              </div>
            </div>
          </div>

          {/* Tarjetas Card Grid */}
          {(() => {
            const filteredLoans = loans.filter(l => {
              const client = clients.find(c => c.id === l.clientId);
              if (!client) return false;

              // Search matches loan ID, client name, or client phone
              const loanIdShort = l.id.replace('loan-', '');
              const matchesSearch = client.name.toLowerCase().includes(recolectaSearch.toLowerCase()) || 
                                    client.phone.includes(recolectaSearch) ||
                                    loanIdShort.includes(recolectaSearch) ||
                                    l.id.includes(recolectaSearch);

              if (!matchesSearch) return false;

              // Filter by status
              if (recolectaStatusFilter === 'activos') {
                if (l.status === 'pagado') return false;
              } else if (recolectaStatusFilter === 'pagados') {
                if (l.status !== 'pagado') return false;
              }

              // Filter by assigned collector
              if (recolectaCollectorFilter !== 'todos') {
                if (recolectaCollectorFilter === 'sin-asignar') {
                  if (l.collectorId) return false;
                } else {
                  if (l.collectorId !== recolectaCollectorFilter) return false;
                }
              }

              return true;
            });

            // Sort loans
            const sortedLoans = [...filteredLoans].sort((a, b) => {
              if (recolectaSortBy === 'nombre') {
                const nameA = (clients.find(c => c.id === a.clientId)?.name || '').toLowerCase();
                const nameB = (clients.find(c => c.id === b.clientId)?.name || '').toLowerCase();
                return nameA.localeCompare(nameB);
              }
              if (recolectaSortBy === 'saldo-mayor') {
                return b.balance - a.balance;
              }
              if (recolectaSortBy === 'fecha-reciente') {
                return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
              }
              if (recolectaSortBy === 'estado-pendientes') {
                if (a.balance > 0 && b.balance === 0) return -1;
                if (a.balance === 0 && b.balance > 0) return 1;
                return b.balance - a.balance;
              }
              if (recolectaSortBy === 'estado-completadas') {
                if (a.balance === 0 && b.balance > 0) return -1;
                if (a.balance > 0 && b.balance === 0) return 1;
                return a.balance - b.balance;
              }
              return 0;
            });

            if (sortedLoans.length === 0) {
              return (
                <div className="bg-white border border-gray-100 rounded-3xl p-12 text-center shadow-sm space-y-4">
                  <div className="w-16 h-16 rounded-full bg-gray-50 flex items-center justify-center mx-auto text-gray-300">
                    <BookOpen className="w-8 h-8" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-sm font-bold text-gray-800">No se encontraron tarjetas de cobro</h3>
                    <p className="text-xs text-gray-400 max-w-sm mx-auto">
                      Intente cambiar el filtro, buscar con otro término, o asigne tarjetas a sus cobradores desde el sistema.
                    </p>
                  </div>
                </div>
              );
            }

            return (
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 font-sans">
                {sortedLoans.map(loan => {
                  const client = clients.find(c => c.id === loan.clientId) || {
                    id: '', name: 'Desconocido', phone: 'S/N', address: 'Sin dirección'
                  };
                  const { slotsCount, installmentAmount, paidSlotsCount } = getLoanDetails(loan);
                  const isExpanded = expandingLoanId === loan.id;

                  // Find assigned collector info
                  const assignedCollector = systemUsers.find(u => u.id === loan.collectorId);

                  // Extract payments specifically for this card
                  const cardPayments = payments.filter(p => p.loanId === loan.id);
                  const lastPayment = cardPayments.length > 0 ? cardPayments[cardPayments.length - 1] : null;

                  return (
                    <div 
                      key={loan.id}
                      className={`bg-white border rounded-3xl overflow-hidden transition-all duration-300 shadow-sm ${
                        isExpanded 
                          ? 'border-emerald-500 ring-4 ring-emerald-500/5' 
                          : 'border-gray-100 hover:border-gray-200 hover:shadow-md'
                      }`}
                    >
                      {/* Top physical card-like header */}
                      <div className="p-6 bg-gradient-to-b from-gray-50 to-white border-b border-gray-100 space-y-4">
                        <div className="flex flex-wrap justify-between items-start gap-2">
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-100 uppercase tracking-wider">
                                Tarjeta #{loan.id.replace('loan-', '')}
                              </span>
                              <span className={`font-mono text-[10px] font-bold px-2 py-0.5 rounded-full border uppercase tracking-wider ${
                                loan.frequency === 'diario' ? 'bg-amber-50 text-amber-700 border-amber-100' :
                                loan.frequency === 'semanal' ? 'bg-blue-50 text-blue-700 border-blue-100' :
                                'bg-purple-50 text-purple-700 border-purple-100'
                              }`}>
                                {loan.frequency}
                              </span>
                            </div>
                            <h3 className="text-lg font-extrabold text-gray-900 tracking-tight leading-none pt-1">
                              {client.name}
                            </h3>
                            <p className="text-xs text-gray-400 flex items-center gap-1.5 font-medium pt-0.5">
                              <Phone className="w-3.5 h-3.5 text-gray-400 flex-shrink-0" /> {client.phone} &bull; <MapPin className="w-3.5 h-3.5 text-gray-400 flex-shrink-0" /> {client.address}
                            </p>
                          </div>

                          <div className="text-right">
                            <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider ${
                              loan.status === 'activo' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' :
                              loan.status === 'mora' ? 'bg-rose-50 text-rose-700 border border-rose-100 animate-pulse' :
                              'bg-gray-100 text-gray-600 border border-gray-200'
                            }`}>
                              ● {loan.status === 'activo' ? 'Al Día' : loan.status === 'mora' ? 'En Mora' : 'Pagado'}
                            </span>
                          </div>
                        </div>

                        {/* Collector Assign Dropdown Directly on Card - Intuitive & Easy */}
                        <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-2 pt-1">
                          <div className="flex items-center gap-2 text-xs bg-gray-50 border border-gray-100 px-3 py-2 rounded-xl flex-1">
                            <Users className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                            <span className="font-semibold text-gray-500">Cobrador:</span>
                            <select
                              value={loan.collectorId || ''}
                              onChange={(e) => handleAssignCollector(loan.id, e.target.value)}
                              className="bg-transparent border-none text-gray-800 font-extrabold focus:outline-none focus:ring-0 py-0 pl-1 pr-6 cursor-pointer text-xs w-full"
                            >
                              <option value="">-- Sin asignar (Caja Central) --</option>
                              {systemUsers.filter(u => u.role === 'cobrador' && u.status === 'activo').map(u => (
                                <option key={u.id} value={u.id}>{u.name}</option>
                              ))}
                            </select>
                          </div>

                          {/* Quick copy statements or trigger action buttons */}
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                const text = `📋 *Resumen de Tarjeta #${loan.id.replace('loan-', '')}*\n👤 Cliente: ${client.name}\n💰 Saldo Pendiente: $${loan.balance.toLocaleString('es-CO')} COP\n💳 Cuota: $${installmentAmount.toLocaleString('es-CO')} COP (${loan.frequency})\n📊 Progreso: ${paidSlotsCount}/${slotsCount} cuotas pagadas.\n🚴 Cobrador: ${assignedCollector ? assignedCollector.name : 'Caja Central'}\n\n_Control de Cobros_`;
                                navigator.clipboard.writeText(text);
                                alert('¡Datos de tarjeta copiados para WhatsApp!');
                              }}
                              title="Copiar datos para WhatsApp"
                              className="p-2.5 bg-gray-50 hover:bg-emerald-50 text-gray-500 hover:text-emerald-700 border border-gray-100 rounded-xl transition-all"
                            >
                              <FileText className="w-4 h-4" />
                            </button>
                            {client.phone && (
                              <a
                                href={`https://api.whatsapp.com/send?phone=${client.phone.replace(/[^0-9]/g, '')}&text=${encodeURIComponent(`Hola ${client.name.split(' ')[0]}, te saludamos de Control de Cobros. Te recordamos que tu saldo pendiente en la tarjeta de préstamo es de $${loan.balance.toLocaleString('es-CO')} COP. Gracias por tu puntualidad.`)}`}
                                target="_blank"
                                rel="noreferrer"
                                title="Enviar recordatorio por WhatsApp"
                                className="p-2.5 bg-gray-50 hover:bg-blue-50 text-gray-500 hover:text-blue-600 border border-gray-100 rounded-xl transition-all flex items-center justify-center"
                              >
                                <Phone className="w-4 h-4" />
                              </a>
                            )}
                          </div>
                        </div>

                        {/* Balance Progress Bar */}
                        <div className="space-y-1.5">
                          <div className="flex justify-between text-xs font-bold text-gray-500 font-sans">
                            <span>Progreso de Pago</span>
                            <span className="font-mono text-gray-900">
                              {Math.round(((loan.totalPayable - loan.balance) / loan.totalPayable) * 100)}%
                            </span>
                          </div>
                          <div className="w-full bg-gray-100 h-2.5 rounded-full overflow-hidden">
                            <div 
                              className="bg-emerald-500 h-full rounded-full transition-all duration-500" 
                              style={{ width: `${Math.min(100, Math.round(((loan.totalPayable - loan.balance) / loan.totalPayable) * 100))}%` }}
                            />
                          </div>
                        </div>

                        {/* Financial figures */}
                        <div className="grid grid-cols-3 gap-2 pt-2 text-center font-sans">
                          <div className="bg-gray-50 p-3 rounded-2xl border border-gray-100/50">
                            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Saldo Pendiente</p>
                            <p className="text-sm font-extrabold text-rose-600 font-mono pt-0.5">
                              ${loan.balance.toLocaleString('es-CO')}
                            </p>
                          </div>
                          <div className="bg-gray-50 p-3 rounded-2xl border border-gray-100/50">
                            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Valor Cuota</p>
                            <p className="text-sm font-extrabold text-emerald-600 font-mono pt-0.5">
                              ${installmentAmount.toLocaleString('es-CO')}
                            </p>
                          </div>
                          <div className="bg-gray-50 p-3 rounded-2xl border border-gray-100/50">
                            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Total Inicial</p>
                            <p className="text-sm font-extrabold text-gray-700 font-mono pt-0.5">
                              ${loan.totalPayable.toLocaleString('es-CO')}
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* The physical cartulina slots grid */}
                      <div className="p-6 space-y-4">
                        <div className="flex items-center justify-between">
                          <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider flex items-center gap-1.5">
                            <CreditCard className="w-3.5 h-3.5 text-gray-400" /> Casilleros de Control ({paidSlotsCount} de {slotsCount} abonos)
                          </h4>
                          <span className="text-[11px] font-bold text-gray-400 italic">Cartulina de Cobro</span>
                        </div>

                        {/* Slots visual representation */}
                        <div className="grid grid-cols-6 sm:grid-cols-8 gap-2.5">
                          {Array.from({ length: slotsCount }).map((_, idx) => {
                            const slotNum = idx + 1;
                            const isPaid = slotNum <= paidSlotsCount;
                            const isNext = slotNum === paidSlotsCount + 1 && loan.status !== 'pagado';

                            return (
                              <button
                                key={idx}
                                disabled={isPaid || loan.status === 'pagado'}
                                onClick={() => {
                                  setExpandingLoanId(loan.id);
                                  setRecolectaAmount(installmentAmount.toString());
                                }}
                                title={isPaid ? `Cuota #${slotNum} Pagada` : isNext ? `Siguiente cuota a cobrar (#${slotNum})` : `Cuota #${slotNum} Pendiente`}
                                className={`h-11 rounded-xl flex flex-col items-center justify-center font-mono text-[11px] font-extrabold transition-all border ${
                                  isPaid 
                                    ? 'bg-emerald-500 text-white border-emerald-600 shadow-sm shadow-emerald-500/10 cursor-not-allowed'
                                    : isNext
                                      ? 'bg-amber-50 text-amber-800 border-2 border-amber-400 ring-2 ring-amber-400/20 animate-pulse hover:bg-amber-100 font-sans'
                                      : 'bg-gray-50 text-gray-400 border-gray-200 hover:bg-gray-100 hover:border-gray-300 font-sans'
                                }`}
                              >
                                {isPaid ? (
                                  <Check className="w-4 h-4 text-white" />
                                ) : (
                                  <>
                                    <span className="text-[9px] text-gray-400 font-sans font-medium">#{slotNum}</span>
                                    <span className="leading-none pt-0.5">${(installmentAmount / 1000).toFixed(0)}k</span>
                                  </>
                                )}
                              </button>
                            );
                          })}
                        </div>

                        {/* EXPANDABLE SECTION: HISTORIAL DE ABONOS RECIBIDOS - SUPER INTUITIVO */}
                        {cardPayments.length > 0 && (
                          <div className="pt-2 border-t border-gray-100">
                            <details className="group">
                              <summary className="flex items-center justify-between text-xs font-bold text-gray-500 cursor-pointer hover:text-gray-900 transition-all select-none font-sans py-1">
                                <span className="flex items-center gap-1.5 text-gray-600">
                                  <Activity className="w-3.5 h-3.5 text-emerald-600" /> Historial de Abonos de esta Tarjeta ({cardPayments.length})
                                </span>
                                <span className="text-gray-400 transition-transform group-open:rotate-180">
                                  <ChevronDown className="w-4 h-4" />
                                </span>
                              </summary>
                              <div className="pt-2.5 space-y-2 max-h-36 overflow-y-auto pr-1 scrollbar-thin">
                                {cardPayments.map((pay) => {
                                  const registerUser = systemUsers.find(u => u.id === pay.userId);
                                  const registerName = registerUser ? registerUser.name.split(' ')[0] : 'Sistema';
                                  return (
                                    <div key={pay.id} className="flex justify-between items-center bg-gray-50/70 p-2.5 rounded-xl border border-gray-100 font-sans text-xs">
                                      <div className="space-y-0.5">
                                        <div className="flex items-center gap-1">
                                          <span className="font-extrabold text-gray-800">${pay.amountPaid.toLocaleString('es-CO')}</span>
                                          <span className="text-[10px] text-gray-400">Recibido por {registerName}</span>
                                        </div>
                                        <p className="text-[10px] text-gray-400">
                                          {new Date(pay.paymentDate).toLocaleDateString('es-CO', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
                                        </p>
                                        {pay.notes && <p className="text-[10px] text-gray-500 italic">"{pay.notes}"</p>}
                                      </div>
                                      <button
                                        type="button"
                                        onClick={() => setPrintingPayment(pay)}
                                        title="Ver e Imprimir Recibo"
                                        className="p-1.5 hover:bg-emerald-100 text-emerald-700 rounded-lg transition-all border border-emerald-100 flex items-center justify-center bg-emerald-50"
                                      >
                                        <FileText className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  );
                                })}
                              </div>
                            </details>
                          </div>
                        )}

                        {/* Inline Expandable Form trigger */}
                        {loan.status !== 'pagado' && (
                          <div className="pt-2 font-sans">
                            {!isExpanded ? (
                              <button
                                type="button"
                                onClick={() => {
                                  setExpandingLoanId(loan.id);
                                  setRecolectaAmount(installmentAmount.toString());
                                }}
                                className="w-full py-3.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 rounded-2xl text-xs font-bold tracking-tight transition-all duration-150 flex items-center justify-center gap-2 border border-emerald-200"
                              >
                                <CheckCircle className="w-4 h-4 text-emerald-600" /> Registrar Recolecta Semanal en esta Tarjeta
                              </button>
                            ) : (
                              <div className="bg-emerald-50/40 border-2 border-emerald-100 rounded-2xl p-4 space-y-4 animate-fade-in font-sans">
                                <div className="flex items-center justify-between">
                                  <h5 className="text-xs font-extrabold text-emerald-950 flex items-center gap-1.5">
                                    <Check className="w-4 h-4 text-emerald-600" /> Panel de Pago Rápido para {client.name}
                                  </h5>
                                  <button
                                    type="button"
                                    onClick={() => setExpandingLoanId(null)}
                                    className="text-[11px] font-bold text-gray-400 hover:text-gray-900"
                                  >
                                    Ocultar
                                  </button>
                                </div>

                                {/* Preset values - TACTILE ACTION BUTTONS FOR OLDER ADULTS */}
                                <div className="space-y-1.5">
                                  <label className="block text-[10px] font-extrabold text-emerald-800 uppercase tracking-widest">
                                    Valores Rápidos del Recaudo
                                  </label>
                                  <div className="grid grid-cols-2 gap-2">
                                    <button
                                      type="button"
                                      onClick={() => setRecolectaAmount(installmentAmount.toString())}
                                      className={`p-3 rounded-xl border text-xs font-extrabold transition-all text-center flex flex-col justify-center items-center ${
                                        recolectaAmount === installmentAmount.toString()
                                          ? 'bg-emerald-600 text-white border-emerald-700 shadow-sm'
                                          : 'bg-white hover:bg-gray-50 border-gray-200 text-gray-700'
                                      }`}
                                    >
                                      <span>1 Cuota Completa</span>
                                      <span className="font-mono text-[10px] opacity-80">${installmentAmount.toLocaleString('es-CO')}</span>
                                    </button>

                                    <button
                                      type="button"
                                      onClick={() => setRecolectaAmount((installmentAmount * 2).toString())}
                                      className={`p-3 rounded-xl border text-xs font-extrabold transition-all text-center flex flex-col justify-center items-center ${
                                        recolectaAmount === (installmentAmount * 2).toString()
                                          ? 'bg-emerald-600 text-white border-emerald-700 shadow-sm'
                                          : 'bg-white hover:bg-gray-50 border-gray-200 text-gray-700'
                                      }`}
                                    >
                                      <span>2 Cuotas Juntas</span>
                                      <span className="font-mono text-[10px] opacity-80">${(installmentAmount * 2).toLocaleString('es-CO')}</span>
                                    </button>

                                    <button
                                      type="button"
                                      onClick={() => setRecolectaAmount(Math.ceil(installmentAmount / 2).toString())}
                                      className={`p-3 rounded-xl border text-xs font-extrabold transition-all text-center flex flex-col justify-center items-center ${
                                        recolectaAmount === Math.ceil(installmentAmount / 2).toString()
                                          ? 'bg-emerald-600 text-white border-emerald-700 shadow-sm'
                                          : 'bg-white hover:bg-gray-50 border-gray-200 text-gray-700'
                                      }`}
                                    >
                                      <span>Media Cuota (Abono)</span>
                                      <span className="font-mono text-[10px] opacity-80">${Math.ceil(installmentAmount / 2).toLocaleString('es-CO')}</span>
                                    </button>

                                    <button
                                      type="button"
                                      onClick={() => setRecolectaAmount(loan.balance.toString())}
                                      className={`p-3 rounded-xl border text-xs font-extrabold transition-all text-center flex flex-col justify-center items-center ${
                                        recolectaAmount === loan.balance.toString()
                                          ? 'bg-emerald-600 text-white border-emerald-700 shadow-sm'
                                          : 'bg-white hover:bg-gray-50 border-gray-200 text-gray-700'
                                      }`}
                                    >
                                      <span>Saldar Tarjeta</span>
                                      <span className="font-mono text-[10px] opacity-80">${loan.balance.toLocaleString('es-CO')}</span>
                                    </button>
                                  </div>
                                </div>

                                {/* Custom amount input with LARGE fonts */}
                                <div className="space-y-1.5">
                                  <label className="block text-[10px] font-extrabold text-emerald-800 uppercase tracking-widest">
                                    Monto Personalizado a Abonar
                                  </label>
                                  <div className="relative">
                                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-lg font-bold text-emerald-800">$</span>
                                    <input
                                      id={`inp-recolecta-custom-${loan.id}`}
                                      type="number"
                                      placeholder="Escriba valor en pesos..."
                                      value={recolectaAmount}
                                      onChange={(e) => setRecolectaAmount(e.target.value)}
                                      className="w-full bg-white border-2 border-emerald-200 pl-8 pr-4 py-3 rounded-xl text-lg font-bold text-gray-900 focus:outline-none focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 transition-all font-mono"
                                    />
                                  </div>
                                </div>

                                {/* Notes */}
                                <div className="space-y-1.5">
                                  <label className="block text-[10px] font-extrabold text-emerald-800 uppercase tracking-widest">
                                    Nota u Observación
                                  </label>
                                  <input
                                    id={`inp-recolecta-notes-${loan.id}`}
                                    type="text"
                                    placeholder="Nota corta..."
                                    value={recolectaNotes}
                                    onChange={(e) => setRecolectaNotes(e.target.value)}
                                    className="w-full bg-white border border-gray-200 px-4 py-2 rounded-xl text-xs focus:outline-none text-gray-800"
                                  />
                                </div>

                                {/* Main Giant CTA button */}
                                <div className="grid grid-cols-3 gap-2 pt-1 font-sans">
                                  <button
                                    type="button"
                                    onClick={() => setExpandingLoanId(null)}
                                    className="bg-white border border-gray-200 hover:bg-gray-50 text-gray-500 font-bold px-4 py-3 rounded-xl text-xs text-center transition-all"
                                  >
                                    Cancelar
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleRecolectaSubmit(loan.id, Number(recolectaAmount), recolectaNotes)}
                                    className="col-span-2 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold px-6 py-3 rounded-xl text-xs shadow-md shadow-emerald-700/15 transition-all text-center flex items-center justify-center gap-2"
                                  >
                                    <CheckCircle className="w-4.5 h-4.5" /> GUARDAR COBRO EN SISTEMA
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          })()}
        </div>
      )}

      {/* 2. CLIENTS TAB */}
      {activeTab === 'clientes' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            
            {/* Search client input */}
            <div className="relative w-full max-w-md">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 w-4.5 h-4.5" />
              <input
                id="inp-client-search"
                type="text"
                placeholder="Buscar cliente por nombre, celular o dirección..."
                value={clientSearch}
                onChange={(e) => setClientSearch(e.target.value)}
                className="w-full bg-white border border-gray-200 pl-10 pr-4 py-2 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/15 focus:border-emerald-500 transition-all"
              />
            </div>

            <button
              id="btn-toggle-client-form"
              onClick={() => {
                setEditingClient(null);
                setClientName('');
                setClientPhone('');
                setClientAddress('');
                setShowClientForm(!showClientForm);
              }}
              className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-xl text-xs font-bold shadow-md shadow-emerald-600/10 transition-all flex items-center gap-2"
            >
              <FilePlus className="w-4 h-4" /> {showClientForm ? 'Ocultar Formulario' : 'Nuevo Cliente'}
            </button>
          </div>

          {/* Client Registry/Edit Form */}
          {showClientForm && (
            <div className="bg-white border border-gray-100 p-6 rounded-2xl shadow-sm transition-all animate-fade-in">
              <h3 className="text-sm font-bold text-gray-900 mb-4 flex items-center gap-2">
                <Users className="w-4 h-4 text-emerald-600" />
                {editingClient ? 'Modificar Datos de Cliente' : 'Registrar Nuevo Cliente'}
              </h3>
              
              <form onSubmit={handleClientSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1">Nombre Completo *</label>
                  <input
                    id="inp-client-name"
                    type="text"
                    required
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    placeholder="E.g. Juan Carlos Pérez"
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/15 focus:border-emerald-500"
                  />
                </div>
                
                <div>
                  <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1">Celular / Teléfono *</label>
                  <input
                    id="inp-client-phone"
                    type="tel"
                    required
                    value={clientPhone}
                    onChange={(e) => setClientPhone(e.target.value)}
                    placeholder="E.g. 3001234567"
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/15 focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1">Dirección / Ubicación *</label>
                  <input
                    id="inp-client-address"
                    type="text"
                    required
                    value={clientAddress}
                    onChange={(e) => setClientAddress(e.target.value)}
                    placeholder="E.g. Calle 45 # 12-34, Barrio Centro"
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/15 focus:border-emerald-500"
                  />
                </div>

                <div className="md:col-span-3 flex justify-end gap-2 pt-2 border-t border-gray-50">
                  <button
                    type="button"
                    onClick={() => {
                      setShowClientForm(false);
                      setEditingClient(null);
                    }}
                    className="px-4 py-2 rounded-xl text-xs font-semibold text-gray-500 hover:bg-gray-100 transition-all"
                  >
                    Cancelar
                  </button>
                  <button
                    id="btn-client-submit"
                    type="submit"
                    className="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2 rounded-xl text-xs font-bold shadow-md shadow-emerald-600/10 transition-all"
                  >
                    {editingClient ? 'Actualizar Cliente' : 'Registrar Cliente'}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Client Table List */}
          <div className="bg-white border border-gray-100 rounded-2xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-100 font-mono text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                    <th className="py-3 px-5">ID</th>
                    <th className="py-3 px-5">Nombre</th>
                    <th className="py-3 px-5">Celular</th>
                    <th className="py-3 px-5">Dirección de Cobro</th>
                    <th className="py-3 px-5">Registrado Por</th>
                    <th className="py-3 px-5">Estado</th>
                    <th className="py-3 px-5 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50 text-xs">
                  {filteredClients.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-10 text-center text-gray-400 font-mono">
                        Ningún cliente coincide con la búsqueda.
                      </td>
                    </tr>
                  ) : (
                    filteredClients.map((client) => (
                      <tr key={client.id} className="hover:bg-gray-50/50 transition-all">
                        <td className="py-3.5 px-5 font-mono text-[10px] text-gray-400">{client.id}</td>
                        <td className="py-3.5 px-5 font-bold text-gray-900">{client.name}</td>
                        <td className="py-3.5 px-5 text-gray-600 font-mono">
                          <span className="inline-flex items-center gap-1">
                            <Phone className="w-3 h-3 text-gray-400" /> {client.phone}
                          </span>
                        </td>
                        <td className="py-3.5 px-5 text-gray-600 font-sans">
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-gray-400" /> {client.address}
                          </span>
                        </td>
                        <td className="py-3.5 px-5 text-gray-500 font-medium">
                          {getUserNameById(client.createdBy)}
                        </td>
                        <td className="py-3.5 px-5">
                          <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            client.status === 'activo' 
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' 
                              : 'bg-gray-100 text-gray-500 border border-gray-200'
                          }`}>
                            {client.status.toUpperCase()}
                          </span>
                        </td>
                        <td className="py-3.5 px-5 text-right space-x-1.5 whitespace-nowrap">
                          {/* Edit Details */}
                          <button
                            onClick={() => {
                              setEditingClient(client);
                              setClientName(client.name);
                              setClientPhone(client.phone);
                              setClientAddress(client.address);
                              setShowClientForm(true);
                            }}
                            className="p-1.5 text-gray-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-all"
                            title="Editar Datos"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          
                          {/* Toggle Status (Active/Inactive) */}
                          <button
                            onClick={() => handleClientToggle(client.id)}
                            className="p-1.5 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all"
                            title={client.status === 'activo' ? 'Marcar Inactivo' : 'Marcar Activo'}
                          >
                            {client.status === 'activo' ? (
                              <ToggleRight className="w-5 h-5 text-emerald-600" />
                            ) : (
                              <ToggleLeft className="w-5 h-5 text-gray-400" />
                            )}
                          </button>

                          {/* Delete Client (Admin only) */}
                          {isAdmin ? (
                            <button
                              onClick={() => handleClientDelete(client.id)}
                              className="p-1.5 text-gray-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-all"
                              title="Eliminar Permanente"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          ) : (
                            <span className="inline-block w-6" title="Secretaria no puede borrar" />
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 3. LOANS TAB */}
      {activeTab === 'prestamos' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <h3 className="text-sm font-bold text-gray-900 font-sans uppercase tracking-wide">
              Control de Préstamos y Saldos
            </h3>

            <button
              id="btn-toggle-loan-form"
              onClick={() => {
                // Preselect first client if available
                if (clients.length > 0) {
                  setLoanClientId(clients.filter(c => c.status === 'activo')[0]?.id || '');
                }
                setShowLoanForm(!showLoanForm);
              }}
              className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-xl text-xs font-bold shadow-md shadow-emerald-600/10 transition-all flex items-center gap-2"
            >
              <FilePlus className="w-4 h-4" /> {showLoanForm ? 'Ocultar Formulario' : 'Aprobar Préstamo'}
            </button>
          </div>

          {/* Create Loan Form (Admin or Secretary) */}
          {showLoanForm && (
            <div className="bg-white border border-gray-100 p-6 rounded-2xl shadow-sm transition-all animate-fade-in">
              <h3 className="text-sm font-bold text-gray-900 mb-4 flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-emerald-600" />
                Aprobar Préstamo (Nuevo Desembolso)
              </h3>

              <form onSubmit={handleLoanSubmit} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  
                  <div>
                    <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1">Cliente Solicitante *</label>
                    <select
                      id="sel-loan-client"
                      required
                      value={loanClientId}
                      onChange={(e) => setLoanClientId(e.target.value)}
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/15 focus:border-emerald-500"
                    >
                      <option value="">-- Seleccionar Cliente Activo --</option>
                      {clients.filter(c => c.status === 'activo').map(c => (
                        <option key={c.id} value={c.id}>{c.name} ({c.phone})</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1">Capital Desembolsado (COP) *</label>
                    <input
                      id="inp-loan-amount"
                      type="number"
                      required
                      min="50000"
                      step="10000"
                      placeholder="E.g. 1000000"
                      value={loanAmount}
                      onChange={(e) => setLoanAmount(e.target.value)}
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/15 focus:border-emerald-500"
                    >
                    </input>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1">Tasa de Interés (%) *</label>
                    <select
                      id="sel-loan-rate"
                      required
                      value={loanInterestRate}
                      onChange={(e) => setLoanInterestRate(e.target.value)}
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/15 focus:border-emerald-500"
                    >
                      <option value="10">10% Interés Fijo</option>
                      <option value="15">15% Interés Fijo</option>
                      <option value="20">20% Interés Fijo (Estándar)</option>
                      <option value="25">25% Interés Fijo</option>
                      <option value="30">30% Interés Fijo</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1">Frecuencia de Recaudo *</label>
                    <select
                      id="sel-loan-frequency"
                      required
                      value={loanFrequency}
                      onChange={(e) => setLoanFrequency(e.target.value as PaymentFrequency)}
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/15 focus:border-emerald-500"
                    >
                      <option value="diario">Diario (Lunes a Sábado)</option>
                      <option value="semanal">Semanal</option>
                      <option value="quincenal">Quincenal</option>
                      <option value="mensual">Mensual</option>
                    </select>
                  </div>

                </div>

                {/* Simulated Math Preview */}
                {loanAmount && (
                  <div className="bg-emerald-50/50 border border-emerald-100 p-4 rounded-xl flex items-center justify-between gap-4 flex-wrap">
                    <div className="text-xs">
                      <p className="text-emerald-800 font-bold">Simulación de Amortización:</p>
                      <p className="text-emerald-600 mt-0.5">
                        Capital: <span className="font-semibold">${Number(loanAmount).toLocaleString('es-CO')}</span> | 
                        Interés ({loanInterestRate}%): <span className="font-semibold">${(Number(loanAmount) * (Number(loanInterestRate)/100)).toLocaleString('es-CO')}</span>
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] text-emerald-600 uppercase font-bold tracking-wider">Monto Inicial a Cobrar</p>
                      <p className="text-lg font-bold text-emerald-800">
                        ${(Math.round(Number(loanAmount) * (1 + Number(loanInterestRate) / 100))).toLocaleString('es-CO')} COP
                      </p>
                    </div>
                  </div>
                )}

                <div className="flex justify-end gap-2 pt-2 border-t border-gray-50">
                  <button
                    type="button"
                    onClick={() => setShowLoanForm(false)}
                    className="px-4 py-2 rounded-xl text-xs font-semibold text-gray-500 hover:bg-gray-100 transition-all"
                  >
                    Cancelar
                  </button>
                  <button
                    id="btn-loan-submit"
                    type="submit"
                    className="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2 rounded-xl text-xs font-bold shadow-md shadow-emerald-600/10 transition-all"
                  >
                    Aprobar y Desembolsar
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Loans Grid Table */}
          <div className="bg-white border border-gray-100 rounded-2xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-100 font-mono text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                    <th className="py-3 px-5">ID Préstamo</th>
                    <th className="py-3 px-5">Cliente</th>
                    <th className="py-3 px-5">Capital Neto</th>
                    <th className="py-3 px-5">Tasa</th>
                    <th className="py-3 px-5">Frecuencia</th>
                    <th className="py-3 px-5">Total a Recaudar</th>
                    <th className="py-3 px-5">Saldo Pendiente</th>
                    <th className="py-3 px-5">Estado</th>
                    <th className="py-3 px-5 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50 text-xs">
                  {loans.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-10 text-center text-gray-400 font-mono">
                        No hay préstamos registrados en el sistema.
                      </td>
                    </tr>
                  ) : (
                    loans.map((loan) => {
                      const client = clients.find(c => c.id === loan.clientId);
                      return (
                        <tr key={loan.id} className="hover:bg-gray-50/50 transition-all">
                          <td className="py-3.5 px-5 font-mono text-[10px] text-gray-400">{loan.id}</td>
                          <td className="py-3.5 px-5">
                            <div>
                              <p className="font-bold text-gray-900">{client ? client.name : 'Cliente Eliminado'}</p>
                              <p className="text-[10px] text-gray-400 mt-0.5">Aprobó: {getUserNameById(loan.approvedBy)}</p>
                            </div>
                          </td>
                          <td className="py-3.5 px-5 font-semibold text-gray-900">
                            ${loan.amount.toLocaleString('es-CO')}
                          </td>
                          <td className="py-3.5 px-5 text-gray-600 font-medium">
                            {loan.interestRate}%
                          </td>
                          <td className="py-3.5 px-5">
                            <span className="capitalize inline-flex items-center gap-1 font-mono text-[11px] text-gray-500">
                              <Calendar className="w-3 h-3 text-gray-400" /> {loan.frequency}
                            </span>
                          </td>
                          <td className="py-3.5 px-5 font-bold text-indigo-700">
                            ${loan.totalPayable.toLocaleString('es-CO')}
                          </td>
                          <td className="py-3.5 px-5">
                            <span className={`font-bold ${loan.balance > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                              ${loan.balance.toLocaleString('es-CO')}
                            </span>
                          </td>
                          <td className="py-3.5 px-5">
                            <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                              loan.status === 'activo' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' :
                              loan.status === 'mora' ? 'bg-rose-50 text-rose-700 border border-rose-100 animate-pulse' :
                              'bg-blue-50 text-blue-700 border border-blue-100'
                            }`}>
                              {loan.status === 'mora' && <AlertTriangle className="w-2.5 h-2.5" />}
                              {loan.status.toUpperCase()}
                            </span>
                          </td>
                          <td className="py-3.5 px-5 text-right space-x-1.5 whitespace-nowrap">
                            {/* Toggle Mora / Activo */}
                            {loan.status !== 'pagado' && (
                              <button
                                onClick={() => handleLoanStatusChange(
                                  loan.id, 
                                  loan.status === 'activo' ? 'mora' : 'activo'
                                )}
                                className="px-2 py-1 rounded bg-gray-50 hover:bg-gray-100 border border-gray-200 text-[10px] font-bold text-gray-600 transition-all"
                                title="Cambiar Estado de Cobro"
                              >
                                {loan.status === 'activo' ? 'Marcar Mora' : 'Quitar Mora'}
                              </button>
                            )}
                            
                            {/* Permanent Delete Loan (Admin only) */}
                            {isAdmin ? (
                              <button
                                onClick={() => handleLoanDelete(loan.id)}
                                className="p-1.5 text-gray-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-all inline-block align-middle"
                                title="Eliminar Préstamo"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            ) : (
                              <span className="inline-block w-6" title="Secretaria no puede borrar" />
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 4. PAYMENTS TAB */}
      {activeTab === 'pagos' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <h3 className="text-sm font-bold text-gray-900 font-sans uppercase tracking-wide">
              Historial de Recaudos Consolidados
            </h3>

            <button
              id="btn-toggle-payment-form"
              onClick={() => {
                if (loans.length > 0) {
                  setPayLoanId(loans.filter(l => l.status !== 'pagado')[0]?.id || '');
                }
                setShowPaymentForm(!showPaymentForm);
              }}
              className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-xl text-xs font-bold shadow-md shadow-emerald-600/10 transition-all flex items-center gap-2"
            >
              <DollarSign className="w-4 h-4" /> {showPaymentForm ? 'Ocultar Formulario' : 'Registrar Pago Físico'}
            </button>
          </div>

          {/* Quick Payment registration */}
          {showPaymentForm && (
            <div className="bg-white border border-gray-100 p-6 rounded-2xl shadow-sm transition-all animate-fade-in">
              <h3 className="text-sm font-bold text-gray-900 mb-4 flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-emerald-600" />
                Registrar Recaudo de Caja (Admin / Oficina)
              </h3>

              <form onSubmit={handlePaymentSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1">Préstamo Activo *</label>
                  <select
                    id="sel-pay-loan"
                    required
                    value={payLoanId}
                    onChange={(e) => setPayLoanId(e.target.value)}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/15 focus:border-emerald-500"
                  >
                    <option value="">-- Seleccionar Préstamo --</option>
                    {loans.filter(l => l.status !== 'pagado').map(l => {
                      const cl = clients.find(c => c.id === l.clientId);
                      return (
                        <option key={l.id} value={l.id}>
                          {cl ? cl.name : 'Desconocido'} - Pendiente: ${l.balance.toLocaleString('es-CO')} COP
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1">Monto del Abono *</label>
                  <input
                    id="inp-pay-amount"
                    type="number"
                    required
                    placeholder="E.g. 50000"
                    value={payAmount}
                    onChange={(e) => setPayAmount(e.target.value)}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/15 focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1">Observaciones / Concepto</label>
                  <input
                    id="inp-pay-notes"
                    type="text"
                    placeholder="E.g. Cuota regular de la tarde"
                    value={payNotes}
                    onChange={(e) => setPayNotes(e.target.value)}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/15 focus:border-emerald-500"
                  />
                </div>

                <div className="md:col-span-3 flex justify-end gap-2 pt-2 border-t border-gray-50">
                  <button
                    type="button"
                    onClick={() => setShowPaymentForm(false)}
                    className="px-4 py-2 rounded-xl text-xs font-semibold text-gray-500 hover:bg-gray-100 transition-all"
                  >
                    Cancelar
                  </button>
                  <button
                    id="btn-pay-submit"
                    type="submit"
                    className="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2 rounded-xl text-xs font-bold shadow-md shadow-emerald-600/10 transition-all"
                  >
                    Confirmar Abono en Caja
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Payments Table */}
          <div className="bg-white border border-gray-100 rounded-2xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-100 font-mono text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                    <th className="py-3 px-5">ID Pago</th>
                    <th className="py-3 px-5">Fecha / Hora</th>
                    <th className="py-3 px-5">Cliente</th>
                    <th className="py-3 px-5">Código Préstamo</th>
                    <th className="py-3 px-5">Monto Recaudado</th>
                    <th className="py-3 px-5">Registró</th>
                    <th className="py-3 px-5">Observaciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50 text-xs">
                  {payments.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-10 text-center text-gray-400 font-mono">
                        No hay pagos registrados aún en la caja consolidada.
                      </td>
                    </tr>
                  ) : (
                    payments.map((p) => {
                      const loan = loans.find(l => l.id === p.loanId);
                      const clientName = loan ? getClientNameById(loan.clientId) : 'Préstamo Eliminado';
                      return (
                        <tr key={p.id} className="hover:bg-gray-50/50 transition-all">
                          <td className="py-3.5 px-5 font-mono text-[10px] text-gray-400">{p.id}</td>
                          <td className="py-3.5 px-5 text-gray-500 font-mono">
                            {new Date(p.paymentDate).toLocaleString('es-CO', {
                              year: 'numeric', month: '2-digit', day: '2-digit',
                              hour: '2-digit', minute: '2-digit', second: '2-digit'
                            })}
                          </td>
                          <td className="py-3.5 px-5 font-bold text-gray-900">{clientName}</td>
                          <td className="py-3.5 px-5 font-mono text-[10px] text-gray-500">{p.loanId}</td>
                          <td className="py-3.5 px-5 font-bold text-emerald-600">
                            ${p.amountPaid.toLocaleString('es-CO')}
                          </td>
                          <td className="py-3.5 px-5 text-gray-600 font-medium">
                            {getUserNameById(p.userId)}
                          </td>
                          <td className="py-3.5 px-5 text-gray-500 italic">{p.notes || '-'}</td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 5. USERS TAB (Admin only) */}
      {isAdmin && activeTab === 'usuarios' && (
        <div className="space-y-6 animate-fade-in">
          <div className="flex justify-between items-center">
            <h3 className="text-sm font-bold text-gray-900 font-sans uppercase tracking-wide">
              Gestión de Accesos (Usuarios y Cobradores)
            </h3>

            <button
              id="btn-toggle-user-form"
              onClick={() => setShowUserForm(!showUserForm)}
              className="bg-rose-600 hover:bg-rose-700 text-white px-4 py-2 rounded-xl text-xs font-bold shadow-md shadow-rose-600/10 transition-all flex items-center gap-2"
            >
              <UserPlus className="w-4 h-4" /> {showUserForm ? 'Ocultar' : 'Crear Cobrador / Secretaria'}
            </button>
          </div>

          {/* User Registration Form */}
          {showUserForm && (
            <div className="bg-white border border-rose-100 p-6 rounded-2xl shadow-sm transition-all">
              <h3 className="text-sm font-bold text-gray-900 mb-4 flex items-center gap-2">
                <UserPlus className="w-4 h-4 text-rose-600" />
                Registrar Nuevo Operador de Sistema
              </h3>

              <form onSubmit={handleUserSubmit} className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1">Nombre Completo *</label>
                  <input
                    id="inp-user-name"
                    type="text"
                    required
                    placeholder="E.g. Laura Victoria"
                    value={userName}
                    onChange={(e) => setUserName(e.target.value)}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-rose-500/15 focus:border-rose-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1">Correo (Login) *</label>
                  <input
                    id="inp-user-email"
                    type="email"
                    required
                    placeholder="E.g. laura@cobros.com"
                    value={userEmail}
                    onChange={(e) => setUserEmail(e.target.value)}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-rose-500/15 focus:border-rose-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1">Celular / Teléfono</label>
                  <input
                    id="inp-user-phone"
                    type="text"
                    placeholder="E.g. +57 322 000 1122"
                    value={userPhone}
                    onChange={(e) => setUserPhone(e.target.value)}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-rose-500/15 focus:border-rose-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1">Rol de Permisos *</label>
                  <select
                    id="sel-user-role"
                    required
                    value={userRole}
                    onChange={(e) => setUserRole(e.target.value as any)}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-rose-500/15 focus:border-rose-500"
                  >
                    <option value="secretaria">Secretaria (Acceso panel de cobros)</option>
                    <option value="administrador">Administrador General (Acceso total)</option>
                  </select>
                </div>

                <div className="md:col-span-4 flex justify-end gap-2 pt-2 border-t border-gray-50">
                  <button
                    type="button"
                    onClick={() => setShowUserForm(false)}
                    className="px-4 py-2 rounded-xl text-xs font-semibold text-gray-500 hover:bg-gray-100 transition-all"
                  >
                    Cancelar
                  </button>
                  <button
                    id="btn-user-submit"
                    type="submit"
                    className="bg-rose-600 hover:bg-rose-700 text-white px-5 py-2 rounded-xl text-xs font-bold shadow-md shadow-rose-600/10 transition-all"
                  >
                    Crear Cuenta de Acceso
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Users Table */}
          <div className="bg-white border border-gray-100 rounded-2xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-100 font-mono text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                    <th className="py-3 px-5">ID Usuario</th>
                    <th className="py-3 px-5">Nombre Operador</th>
                    <th className="py-3 px-5">Correo Electrónico</th>
                    <th className="py-3 px-5">Celular</th>
                    <th className="py-3 px-5">Rol Asignado</th>
                    <th className="py-3 px-5">Registro</th>
                    <th className="py-3 px-5">Estado de Cuenta</th>
                    <th className="py-3 px-5 text-right">Acción</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50 text-xs">
                  {systemUsers.map((u) => (
                    <tr key={u.id} className="hover:bg-gray-50/50 transition-all">
                      <td className="py-3.5 px-5 font-mono text-[10px] text-gray-400">{u.id}</td>
                      <td className="py-3.5 px-5 font-bold text-gray-900">{u.name}</td>
                      <td className="py-3.5 px-5 font-mono text-gray-500">{u.email}</td>
                      <td className="py-3.5 px-5 text-gray-600">{u.phone || '-'}</td>
                      <td className="py-3.5 px-5">
                        <span className={`inline-flex px-2.5 py-0.5 rounded-full text-[10px] font-bold capitalize ${
                          u.role === 'administrador' ? 'bg-rose-50 text-rose-700 border border-rose-100' :
                          u.role === 'secretaria' ? 'bg-indigo-50 text-indigo-700 border border-indigo-100' :
                          'bg-emerald-50 text-emerald-700 border border-emerald-100'
                        }`}>
                          {u.role}
                        </span>
                      </td>
                      <td className="py-3.5 px-5 text-gray-400 font-mono text-[10px]">
                        {new Date(u.createdAt).toLocaleDateString('es-CO')}
                      </td>
                      <td className="py-3.5 px-5">
                        <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          u.status === 'activo' 
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' 
                            : 'bg-gray-100 text-gray-500 border border-gray-200'
                        }`}>
                          {u.status.toUpperCase()}
                        </span>
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        {u.id !== currentUser.id ? (
                          <button
                            onClick={() => handleUserToggle(u.id)}
                            className="text-xs font-bold text-rose-600 hover:text-rose-700 hover:underline"
                          >
                            {u.status === 'activo' ? 'Desactivar Cuenta' : 'Re-Activar'}
                          </button>
                        ) : (
                          <span className="text-[11px] text-gray-400 italic">Sesión Activa</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 6. AUDITS TAB (Admin only) */}
      {isAdmin && activeTab === 'auditoria' && (
        <div className="space-y-6 animate-fade-in">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            
            <div className="relative w-full max-w-md">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 w-4.5 h-4.5" />
              <input
                id="inp-audit-search"
                type="text"
                placeholder="Buscar en la auditoría por usuario, tabla o detalles..."
                value={auditSearch}
                onChange={(e) => setAuditSearch(e.target.value)}
                className="w-full bg-white border border-gray-200 pl-10 pr-4 py-2 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/15 focus:border-emerald-500 transition-all"
              />
            </div>

            <div className="text-xs text-gray-400 font-mono">
              Registros Totales: {audits.length} logs de auditoría
            </div>
          </div>

          {/* Audit Logs Table */}
          <div className="bg-white border border-gray-100 rounded-2xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-100 font-mono text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                    <th className="py-3 px-5">ID LOG</th>
                    <th className="py-3 px-5">Fecha / Hora</th>
                    <th className="py-3 px-5">Operador</th>
                    <th className="py-3 px-5">Rol</th>
                    <th className="py-3 px-5">Acción</th>
                    <th className="py-3 px-5">Módulo Afectado</th>
                    <th className="py-3 px-5">Mensaje del Suceso</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50 text-xs">
                  {filteredAudits.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-10 text-center text-gray-400 font-mono">
                        No hay registros en la auditoría técnica.
                      </td>
                    </tr>
                  ) : (
                    filteredAudits.map((log) => (
                      <tr key={log.id} className="hover:bg-gray-50/50 transition-all">
                        <td className="py-3.5 px-5 font-mono text-[10px] text-gray-400">{log.id}</td>
                        <td className="py-3.5 px-5 text-gray-500 font-mono">
                          {new Date(log.timestamp).toLocaleString('es-CO', {
                            year: 'numeric', month: '2-digit', day: '2-digit',
                            hour: '2-digit', minute: '2-digit', second: '2-digit'
                          })}
                        </td>
                        <td className="py-3.5 px-5 font-bold text-gray-900">{log.userName}</td>
                        <td className="py-3.5 px-5">
                          <span className={`inline-flex px-2.5 py-0.5 rounded-full text-[10px] font-bold capitalize ${
                            log.role === 'administrador' ? 'bg-rose-50 text-rose-700' :
                            log.role === 'secretaria' ? 'bg-indigo-50 text-indigo-700' :
                            'bg-emerald-50 text-emerald-700'
                          }`}>
                            {log.role}
                          </span>
                        </td>
                        <td className="py-3.5 px-5">
                          <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                            log.action === 'CREAR' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' :
                            log.action === 'APROBAR_PRESTAMO' ? 'bg-indigo-50 text-indigo-700 border border-indigo-100' :
                            log.action === 'REGISTRAR_PAGO' ? 'bg-blue-50 text-blue-700 border border-blue-100' :
                            log.action === 'ELIMINAR' ? 'bg-rose-50 text-rose-700 border border-rose-100 animate-pulse' :
                            'bg-gray-100 text-gray-600 border border-gray-200'
                          }`}>
                            {log.action}
                          </span>
                        </td>
                        <td className="py-3.5 px-5 font-mono text-[10px] text-gray-500 font-semibold">{log.targetTable.toUpperCase()}</td>
                        <td className="py-3.5 px-5 text-gray-700 font-sans">{log.details}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 2. OVERLAY MODAL: SIMULADOR DE IMPRESORA TÉRMICA */}
      {printingPayment && (() => {
        const matchingLoan = loans.find(l => l.id === printingPayment.loanId);
        const matchingClient = matchingLoan ? clients.find(c => c.id === matchingLoan.clientId) : null;
        const registerUser = systemUsers.find(u => u.id === printingPayment.userId);
        return (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in font-sans">
            <div className="bg-white rounded-3xl shadow-2xl max-w-sm w-full overflow-hidden border border-gray-100 flex flex-col">
              {/* Paper Roll Simulation */}
              <div className="bg-gray-100 p-6 flex-1 overflow-y-auto flex flex-col items-center">
                <div className="bg-white shadow-md border-t-4 border-emerald-500 p-6 w-full max-w-[300px] relative font-mono text-[11px] text-gray-800 leading-relaxed">
                  {/* Decorative jagged paper cutout */}
                  <div className="absolute top-[-8px] inset-x-0 h-1 bg-[linear-gradient(135deg,transparent_33.3%,#e5e7eb_33.3%,#e5e7eb_66.6%,transparent_66.6%)] bg-[size:6px_6px]" />

                  {/* Receipt Header */}
                  <div className="text-center space-y-1 pb-4 border-b border-dashed border-gray-300">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-gray-900">CREDI-CONTROL</h3>
                    <p className="text-[9px] text-gray-400">NIT: 900.543.121-5</p>
                    <p className="text-[9px] text-gray-400">CONTROL DE COBROS DIARIOS/SEMANALES</p>
                    <p className="text-[10px] font-bold uppercase text-emerald-700 bg-emerald-50 py-1 rounded">
                      *** COMPROBANTE OFICIAL ***
                    </p>
                  </div>

                  {/* Metadata fields */}
                  <div className="py-4 space-y-1.5 border-b border-dashed border-gray-300 text-left">
                    <p><strong>RECIBO #:</strong> {printingPayment.id.replace('payment-', '').toUpperCase()}</p>
                    <p><strong>FECHA:</strong> {new Date(printingPayment.paymentDate).toLocaleString('es-CO')}</p>
                    <p><strong>TARJETA:</strong> #{printingPayment.loanId.replace('loan-', '')}</p>
                    <p><strong>CLIENTE:</strong> {matchingClient ? matchingClient.name.toUpperCase() : 'DESCONOCIDO'}</p>
                    <p><strong>REGISTRADO POR:</strong> {registerUser ? registerUser.name.toUpperCase() : 'SISTEMA'}</p>
                  </div>

                  {/* Financial itemization */}
                  <div className="py-4 space-y-2 border-b border-dashed border-gray-300 text-left">
                    <div className="flex justify-between font-bold text-gray-900 text-xs">
                      <span>MONTO ABONADO:</span>
                      <span>${printingPayment.amountPaid.toLocaleString('es-CO')} COP</span>
                    </div>
                    {matchingLoan && (
                      <div className="flex justify-between text-[10px] text-gray-500">
                        <span>SALDO ANTERIOR:</span>
                        <span>${(matchingLoan.balance + printingPayment.amountPaid).toLocaleString('es-CO')} COP</span>
                      </div>
                    )}
                    {matchingLoan && (
                      <div className="flex justify-between font-bold text-gray-900">
                        <span>NUEVO SALDO:</span>
                        <span>${matchingLoan.balance.toLocaleString('es-CO')} COP</span>
                      </div>
                    )}
                  </div>

                  {/* Footer / Signature line */}
                  <div className="pt-6 text-center space-y-4">
                    {printingPayment.notes && (
                      <p className="text-[10px] italic text-gray-500 bg-gray-50 p-2 rounded">
                        "Observación: {printingPayment.notes}"
                      </p>
                    )}
                    <div className="space-y-1">
                      <p className="text-[9px] text-gray-400">¡GRACIAS POR SU PUNTUALIDAD!</p>
                      <p className="text-[8px] text-gray-400">Conserve este comprobante físico/digital para cualquier reclamación.</p>
                    </div>
                    <div className="pt-4 border-t border-gray-200 w-2/3 mx-auto">
                      <p className="text-[9px] text-gray-400">FIRMA AUTORIZADA</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Modal Buttons */}
              <div className="p-4 bg-gray-50 border-t border-gray-100 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setPrintingPayment(null)}
                  className="w-full py-3 bg-white border border-gray-200 hover:bg-gray-100 text-gray-700 rounded-xl text-xs font-bold transition-all"
                >
                  Cerrar Recibo
                </button>
                <button
                  type="button"
                  onClick={() => {
                    window.print();
                  }}
                  className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-extrabold shadow-md shadow-emerald-600/10 transition-all flex items-center justify-center gap-1.5"
                >
                  <Printer className="w-4 h-4" /> Imprimir Copia
                </button>
              </div>
            </div>
          </div>
        );
      })()}

    </div>
  );
}
