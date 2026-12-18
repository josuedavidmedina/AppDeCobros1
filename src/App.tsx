/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { User, Client, Loan, Payment, AuditLog } from './types.js';
import UserSwitcher from './components/UserSwitcher.tsx';
import AdminPanel from './components/AdminPanel.tsx';
import { ArrowRightLeft } from 'lucide-react';

export default function App() {
  // Application Data States
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [clients, setClients] = useState<Client[]>([]);
  const [loans, setLoans] = useState<Loan[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [audits, setAudits] = useState<AuditLog[]>([]);
  const [systemUsers, setSystemUsers] = useState<User[]>([]);
  
  // App UI states
  const [loading, setLoading] = useState(true);
  const [isResetting, setIsResetting] = useState(false);

  // Load all data from API
  const refreshAllData = async (userContext?: User) => {
    const activeUser = userContext || currentUser;
    if (!activeUser) return;

    try {
      // Parallel fetches for speed and efficiency
      const [clientsRes, loansRes, paymentsRes, usersRes] = await Promise.all([
        fetch('/api/clients'),
        fetch('/api/loans'),
        fetch('/api/payments'),
        fetch('/api/users')
      ]);

      const fetchedClients = await clientsRes.json();
      const fetchedLoans = await loansRes.json();
      const fetchedPayments = await paymentsRes.json();
      const fetchedUsers = await usersRes.json();

      setClients(fetchedClients);
      setLoans(fetchedLoans);
      setPayments(fetchedPayments);
      setSystemUsers(fetchedUsers);

      // Audits are only accessible if Administrador
      if (activeUser.role === 'administrador') {
        const auditsRes = await fetch(`/api/audits?userId=${activeUser.id}`);
        if (auditsRes.ok) {
          const fetchedAudits = await auditsRes.json();
          setAudits(fetchedAudits);
        }
      } else {
        setAudits([]);
      }
    } catch (e) {
      console.error('Error fetching full-stack data:', e);
    }
  };

  // Initial Boot loader
  useEffect(() => {
    const bootstrap = async () => {
      try {
        // Fetch all users to find our primary login candidates
        const res = await fetch('/api/users');
        if (res.ok) {
          const users = await res.json();
          const filteredUsers = users.filter((u: User) => u.role !== 'cobrador');
          setSystemUsers(filteredUsers);
          
          // Default log in as the first Administrator (Andrés Mendoza) or Secretary
          const admin = filteredUsers.find((u: User) => u.role === 'administrador') || filteredUsers[0];
          setCurrentUser(admin);
          await refreshAllData(admin);
        }
      } catch (e) {
        console.error('Bootstrapping error:', e);
      } finally {
        setLoading(false);
      }
    };

    bootstrap();
  }, []);

  // Sync role changes and auto-adjust view settings
  const handleUserChange = async (user: User) => {
    setCurrentUser(user);
    await refreshAllData(user);
  };

  // Safe database reset to factory state
  const handleResetDB = async () => {
    if (!window.confirm('¿Está seguro de restaurar el simulador? Se borrarán todos los clientes, cobros y préstamos creados recientemente, y se restablecerá el escenario demostrativo original.')) {
      return;
    }
    setIsResetting(true);
    try {
      const res = await fetch('/api/reset', { method: 'POST' });
      if (res.ok) {
        // Re-auth defaults to Andrés Mendoza
        const freshUsersRes = await fetch('/api/users');
        const freshUsers = await freshUsersRes.json();
        const filteredUsers = freshUsers.filter((u: User) => u.role !== 'cobrador');
        const admin = filteredUsers.find((u: User) => u.role === 'administrador') || filteredUsers[0];
        
        setCurrentUser(admin);
        await refreshAllData(admin);
        
        // Brief success feedback
        alert('Base de datos restablecida correctamente a los valores semilla.');
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsResetting(false);
    }
  };

  if (loading || !currentUser) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-6 text-center animate-fade-in">
        <div className="bg-emerald-600 text-white p-4 rounded-3xl shadow-xl shadow-emerald-500/10 mb-4 animate-bounce">
          <ArrowRightLeft className="w-8 h-8" />
        </div>
        <h3 className="text-sm font-bold text-gray-900 tracking-tight">Cargando Sistema...</h3>
        <p className="text-xs text-gray-400 mt-1 font-sans">Iniciando sesión segura...</p>
      </div>
    );
  }

  // Filter out any users who are cobradores from switcher
  const filteredUsersForSwitcher = systemUsers.filter(u => u.role !== 'cobrador');

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans select-text">
      
      {/* 1. TOP GLOBAL PROFILE CONTROLLER */}
      <UserSwitcher 
        currentUser={currentUser} 
        onUserChange={handleUserChange}
        users={filteredUsersForSwitcher}
        onResetDB={handleResetDB}
        isResetting={isResetting}
      />

      {/* 2. DYNAMIC LAYOUT AREA */}
      <main className="flex-1 flex flex-col overflow-hidden relative">
        
        {/* WORKSPACE ELEMENT A: WEB DESKTOP PANEL (ADMIN / SECRETARIA) */}
        <div className="flex-1 flex flex-col">
          {/* Header explaining role permissions */}
          <div className="bg-white border-b border-gray-100 px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className={`w-2 h-2 rounded-full ${currentUser.role === 'administrador' ? 'bg-rose-500' : 'bg-indigo-500'}`} />
              <p className="text-xs text-gray-600 font-sans">
                Panel de Control &bull; Sesión iniciada como: <span className="font-bold text-gray-900 capitalize">{currentUser.role}</span>
              </p>
            </div>

            <div className="text-[10px] text-gray-500 font-medium bg-gray-50 px-3 py-1 rounded-full border border-gray-100">
              {currentUser.role === 'administrador' ? (
                <span className="text-rose-700 font-bold uppercase tracking-wider">Perfil Administrador</span>
              ) : (
                <span className="text-indigo-700 font-bold uppercase tracking-wider">Perfil Auxiliar de Oficina</span>
              )}
            </div>
          </div>

          <AdminPanel 
            currentUser={currentUser}
            clients={clients}
            loans={loans}
            payments={payments}
            audits={audits}
            systemUsers={systemUsers}
            onRefresh={() => refreshAllData()}
          />
        </div>

      </main>

      {/* 3. TECHNICAL DOCUMENTATION FOOTER */}
      <footer className="bg-white border-t border-gray-100 px-6 py-4 text-xs text-gray-400">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            <p className="text-gray-500">
              CrediControl &copy; {new Date().getFullYear()} &bull; Backend Server: <span className="font-semibold text-emerald-700">Python 3.10 REST Service (Puerto 5000)</span>
            </p>
          </div>
          <div className="flex items-center gap-4 text-[11px]">
            <span className="text-emerald-700 font-medium bg-emerald-50 px-2 py-0.5 rounded border border-emerald-100">🐍 Motor Python Activo</span>
            <div className="border-l border-gray-200 h-3" />
            <span className="text-gray-500 font-semibold">Módulo Administrativo</span>
          </div>
        </div>
      </footer>

    </div>
  );
}
