import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import ArcadeApp from './ArcadeApp';
import LoginPage from './pages/LoginPage';
import RegistroPage from './pages/RegistroPage';
import RecuperarPasswordPage from './pages/RecuperarPasswordPage';
import DemoPage from './pages/DemoPage';

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/registro" element={<RegistroPage />} />
      <Route path="/recuperar-password" element={<RecuperarPasswordPage />} />
      <Route path="/demo" element={<DemoPage />} />
      <Route path="/*" element={<ArcadeApp />} />
      <Route path="*" element={<Navigate to="/muro" replace />} />
    </Routes>
  );
}
