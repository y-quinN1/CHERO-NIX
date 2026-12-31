import React, { Suspense, lazy } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import ArcadeApp from './ArcadeApp';

const LoginPage = lazy(() => import('./pages/LoginPage'));
const RegistroPage = lazy(() => import('./pages/RegistroPage'));
const RecuperarPasswordPage = lazy(() => import('./pages/RecuperarPasswordPage'));
const DemoPage = lazy(() => import('./pages/DemoPage'));

function RouteFallback() {
  return (
    <div className="min-h-screen retro-crt-bg flex items-center justify-center font-pixel text-xs text-[var(--text-main)]">
      CARGANDO MÓDULO...
    </div>
  );
}

export default function App() {
  return (
    <Suspense fallback={<RouteFallback />}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/registro" element={<RegistroPage />} />
        <Route path="/recuperar-password" element={<RecuperarPasswordPage />} />
        <Route path="/demo" element={<DemoPage />} />
        <Route path="/*" element={<ArcadeApp />} />
        <Route path="*" element={<Navigate to="/muro" replace />} />
      </Routes>
    </Suspense>
  );
}
