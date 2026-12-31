import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AuthShell from '../components/AuthShell';
import { useAuth } from '../auth/useAuth';

export default function DemoPage() {
  const { enterDemo } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    enterDemo()
      .then(() => {
        if (!cancelled) navigate('/', { replace: true });
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'No se pudo cargar la cuenta demo.');
        }
      });
    return () => {
      cancelled = true;
    };
  }, [enterDemo, navigate]);

  return (
    <AuthShell
      title="MODO DEMO"
      subtitle="Cargando la ficha de dummy1 (datos ficticios, sesión aislada)."
    >
      {error ? (
        <p className="text-sm text-[#D95B43]">{error}</p>
      ) : (
        <p className="font-pixel text-xs">INSERTANDO FICHA DEMO…</p>
      )}
    </AuthShell>
  );
}
