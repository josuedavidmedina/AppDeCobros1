/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { User, UserRole } from '../types.js';
import { Shield, Key, Eye, UserCheck, RefreshCw, AlertCircle } from 'lucide-react';

interface UserSwitcherProps {
  currentUser: User;
  onUserChange: (user: User) => void;
  users: User[];
  onResetDB: () => void;
  isResetting: boolean;
}

export default function UserSwitcher({ currentUser, onUserChange, users, onResetDB, isResetting }: UserSwitcherProps) {
  const getRoleIcon = (role: UserRole) => {
    switch (role) {
      case 'administrador':
        return <Shield className="w-4 h-4 text-rose-500" />;
      case 'secretaria':
        return <Key className="w-4 h-4 text-indigo-500" />;
      default:
        return null;
    }
  };

  const getRoleBadge = (role: UserRole) => {
    switch (role) {
      case 'administrador':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200 uppercase tracking-wider">
            {getRoleIcon(role)} Administrador
          </span>
        );
      case 'secretaria':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-200 uppercase tracking-wider">
            {getRoleIcon(role)} Secretaria
          </span>
        );
      default:
        return null;
    }
  };

  return (
    <header className="bg-white border-b border-gray-100 sticky top-0 z-50 shadow-sm px-6 py-4">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        
        {/* Branding & Logo */}
        <div className="flex items-center gap-3">
          <div className="bg-emerald-600 text-white p-2.5 rounded-xl shadow-md shadow-emerald-100 flex items-center justify-center">
            <UserCheck className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-gray-900 tracking-tight font-sans flex items-center gap-2">
              CrediControl
              <span className="text-[10px] bg-emerald-100 text-emerald-800 font-mono px-2 py-0.5 rounded-md border border-emerald-200">
                Python 3.10 API
              </span>
            </h1>
            <p className="text-xs text-gray-500 font-sans">
              Gestión de Préstamos y Cobranza Comercial &bull; Engine Python
            </p>
          </div>
        </div>

        {/* Floating User Selector */}
        <div className="flex flex-wrap items-center gap-3 bg-gray-50 border border-gray-100 p-2 rounded-2xl">
          <span className="text-xs font-medium text-gray-400 font-mono pl-2">
            Simular Rol:
          </span>
          
          <div className="flex gap-1.5">
            {users.map((u) => {
              const isSelected = u.id === currentUser.id;
              return (
                <button
                  key={u.id}
                  id={`btn-user-switch-${u.id}`}
                  onClick={() => onUserChange(u)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all duration-200 flex items-center gap-1.5 ${
                    isSelected
                      ? 'bg-white text-gray-900 shadow-sm border border-gray-200 ring-2 ring-emerald-500/10'
                      : 'text-gray-500 hover:text-gray-900 hover:bg-gray-100'
                  }`}
                >
                  <span className={`w-1.5 h-1.5 rounded-full ${u.role === 'administrador' ? 'bg-rose-500' : 'bg-indigo-500'}`} />
                  <span className="truncate max-w-[120px]">{u.name.split(' ')[0]}</span>
                </button>
              );
            })}
          </div>

          <div className="border-l border-gray-200 h-6 mx-1" />

          {/* Seed/Reset Data button */}
          <button
            id="btn-reset-db"
            onClick={onResetDB}
            disabled={isResetting}
            title="Restaurar base de datos a valores semilla"
            className="p-1.5 hover:bg-gray-100 text-gray-400 hover:text-emerald-600 rounded-lg transition-all duration-150 flex items-center justify-center gap-1"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isResetting ? 'animate-spin text-emerald-600' : ''}`} />
            <span className="text-[10px] font-semibold hidden sm:inline uppercase tracking-wider">Reset</span>
          </button>
        </div>

        {/* Logged-In User Badge */}
        <div className="hidden lg:flex items-center gap-3">
          <div className="text-right">
            <p className="text-xs font-semibold text-gray-900">{currentUser.name}</p>
            <p className="text-[11px] text-gray-400 font-mono truncate max-w-[150px]">{currentUser.email}</p>
          </div>
          {getRoleBadge(currentUser.role)}
        </div>

      </div>
    </header>
  );
}
