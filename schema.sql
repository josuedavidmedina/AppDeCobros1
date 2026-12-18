-- 
-- SCHEMA DE BASE DE DATOS POSTGRESQL PARA EL SISTEMA DE PRÉSTAMOS Y COBROS
-- Proyecto: Gestión de Préstamos y Cobros
-- Fecha: 2026-07-10
--

-- Habilitar extensión para generación de UUIDs si no está activa
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. TABLA: Usuarios (Administradores, Secretarias, Cobradores)
CREATE TABLE IF NOT EXISTS usuarios (
    id VARCHAR(50) PRIMARY KEY DEFAULT 'usr-' || substring(uuid_generate_v4()::text, 1, 8),
    nombre VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    rol VARCHAR(20) NOT NULL CHECK (rol IN ('administrador', 'secretaria', 'cobrador')),
    estado VARCHAR(15) NOT NULL DEFAULT 'activo' CHECK (estado IN ('activo', 'inactivo')),
    telefono VARCHAR(20),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 2. TABLA: Clientes (Sujetos de crédito)
CREATE TABLE IF NOT EXISTS clientes (
    id VARCHAR(50) PRIMARY KEY DEFAULT 'cli-' || substring(uuid_generate_v4()::text, 1, 8),
    nombre VARCHAR(100) NOT NULL,
    telefono VARCHAR(20) NOT NULL,
    direccion TEXT NOT NULL,
    estado VARCHAR(15) NOT NULL DEFAULT 'activo' CHECK (estado IN ('activo', 'inactivo')),
    created_by VARCHAR(50) NOT NULL REFERENCES usuarios(id) ON DELETE RESTRICT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 3. TABLA: Préstamos (Amortizaciones calculadas)
CREATE TABLE IF NOT EXISTS prestamos (
    id VARCHAR(50) PRIMARY KEY DEFAULT 'loan-' || substring(uuid_generate_v4()::text, 1, 8),
    client_id VARCHAR(50) NOT NULL REFERENCES clientes(id) ON DELETE CASCADE,
    approved_by VARCHAR(50) NOT NULL REFERENCES usuarios(id) ON DELETE RESTRICT,
    monto NUMERIC(12, 2) NOT NULL CHECK (monto > 0),
    tasa_interes NUMERIC(5, 2) NOT NULL CHECK (tasa_interes >= 0),
    frecuencia VARCHAR(20) NOT NULL CHECK (frecuencia IN ('diario', 'semanal', 'quincenal', 'mensual')),
    total_a_cobrar NUMERIC(12, 2) NOT NULL, -- Calculado como: monto * (1 + tasa_interes / 100)
    saldo_pendiente NUMERIC(12, 2) NOT NULL, -- Comienza igual que total_a_cobrar, disminuye con pagos
    estado VARCHAR(15) NOT NULL DEFAULT 'activo' CHECK (estado IN ('activo', 'pagado', 'mora')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 4. TABLA: Pagos (Recaudos registrados contra préstamos)
CREATE TABLE IF NOT EXISTS pagos (
    id VARCHAR(50) PRIMARY KEY DEFAULT 'pay-' || substring(uuid_generate_v4()::text, 1, 8),
    loan_id VARCHAR(50) NOT NULL REFERENCES prestamos(id) ON DELETE CASCADE,
    user_id VARCHAR(50) NOT NULL REFERENCES usuarios(id) ON DELETE RESTRICT, -- Cobrador u oficial que recauda
    monto_pagado NUMERIC(12, 2) NOT NULL CHECK (monto_pagado > 0),
    fecha_pago TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    observaciones TEXT
);

-- 5. TABLA: Auditoría Completa (Registro inmutable de sucesos)
CREATE TABLE IF NOT EXISTS auditorias (
    id VARCHAR(50) PRIMARY KEY DEFAULT 'aud-' || substring(uuid_generate_v4()::text, 1, 8),
    user_id VARCHAR(50) NOT NULL, -- Desconectado de FOREIGN KEY para conservar logs tras purgas de cuentas
    user_name VARCHAR(100) NOT NULL,
    rol VARCHAR(20) NOT NULL,
    accion VARCHAR(50) NOT NULL, -- 'CREAR', 'EDITAR', 'INACTIVAR', 'ELIMINAR', 'APROBAR_PRESTAMO', 'REGISTRAR_PAGO'
    tabla_afectada VARCHAR(50) NOT NULL,
    registro_id VARCHAR(50) NOT NULL,
    detalles TEXT NOT NULL,
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Índices optimizadores para consultas de ruta del cobrador y auditoría rápida
CREATE INDEX IF NOT EXISTS idx_clientes_estado ON clientes(estado);
CREATE INDEX IF NOT EXISTS idx_prestamos_client ON prestamos(client_id);
CREATE INDEX IF NOT EXISTS idx_prestamos_estado ON prestamos(estado);
CREATE INDEX IF NOT EXISTS idx_pagos_loan ON pagos(loan_id);
CREATE INDEX IF NOT EXISTS idx_auditorias_timestamp ON auditorias(timestamp DESC);

--
-- DATOS SEMILLA PARA PRUEBAS (Se corresponden con el simulador de UI)
--
INSERT INTO usuarios (id, nombre, email, rol, estado, telefono) VALUES
('usr-admin-1', 'Andrés Mendoza', 'admin@cobros.com', 'administrador', 'activo', '+57 300 555 1122'),
('usr-secre-1', 'Lucía Gómez', 'secre@cobros.com', 'secretaria', 'activo', '+57 311 555 3344'),
('usr-carlos-1', 'Carlos Ruiz (Cobrador Sur)', 'carlos@cobros.com', 'cobrador', 'activo', '+57 320 555 7788'),
('usr-maria-1', 'María López (Cobrador Norte)', 'maria@cobros.com', 'cobrador', 'activo', '+57 315 555 9900')
ON CONFLICT (id) DO NOTHING;
