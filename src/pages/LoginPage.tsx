import React, { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import AuthShell, { Field, inputClass } from '../components/AuthShell';
import { IS_STATIC_LOCAL_MODE } from '../auth/api';
import { useAuth } from '../auth/useAuth';

export default function LoginPage() {
  const { login, enterDemo } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const state = location.state as { from?: string } | null;
  const redirectTo = state?.from || '/mi-perfil';
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');
  const [busy, setBusy] = useState(false);

  const afterAuth = () => navigate(redirectTo, { replace: true });

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setOk('');
    if (!identifier.trim() || !password) {
      setError('Escribe usuario o correo y contraseña.');
      return;
    }
    setBusy(true);
    try {
      await login(identifier.trim(), password);
      setOk('¡PLAYER 1 LISTO!');
      afterAuth();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo iniciar sesión.');
    } finally {
      setBusy(false);
    }
  }

  async function onDemo() {
    setError('');
    setBusy(true);
    try {
      await enterDemo();
      navigate('/', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo iniciar el Modo Demo.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell
      title="INICIO DE SESIÓN"
      subtitle="Accede con tu cuenta de desarrollador o prueba al instante con la cuenta demo."
      footer={
        <p className="text-center text-xs text-[var(--text-muted)] mt-4">
          ¿Sin ficha?{' '}
          <Link to="/registro" className="text-[#5C4B8A] font-semibold underline">
            Crear cuenta
          </Link>
        </p>
      }
    >
      {IS_STATIC_LOCAL_MODE ? (
        <div className="retro-inset p-2.5 text-xs text-[var(--text-main)]">
          <strong>Sesión guardada en tu navegador:</strong> entra con{' '}
          <strong>ENTRAR EN MODO DEMO</strong> o crea una cuenta local de prueba (no uses tu
          contraseña real).
        </div>
      ) : null}
      <form onSubmit={onSubmit} className="space-y-3">
        <Field label="CORREO O USUARIO">
          <input
            className={inputClass}
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            autoComplete="username"
          />
        </Field>
        <Field label="CONTRASEÑA">
          <input
            type="password"
            className={inputClass}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
          />
        </Field>
        {error ? <p className="text-sm text-[#D95B43]">{error}</p> : null}
        {ok ? <p className="text-sm text-[#2E8B75]">{ok}</p> : null}
        <button
          type="submit"
          disabled={busy}
          className="retro-btn w-full bg-[#E6A13C] text-[#2B2638] py-2.5 font-pixel text-[11px] cursor-pointer disabled:opacity-60"
        >
          {busy ? 'CARGANDO…' : 'START // ENTRAR'}
        </button>
      </form>

      <button
        type="button"
        disabled={busy}
        onClick={onDemo}
        className="retro-btn w-full bg-[#2E8B75] text-[#FBF8F1] py-3 font-pixel text-[11px] cursor-pointer disabled:opacity-60"
      >
        ENTRAR EN MODO DEMO
      </button>
      <p className="text-[11px] text-[var(--text-muted)] leading-relaxed">
        La cuenta DEMO <strong>dummy1</strong> (nivel 67) usa datos ficticios aislados. No pide
        contraseña en el cliente y no puede modificar cuentas reales.
      </p>
      <p className="text-center text-xs">
        <Link to="/recuperar-password" className="underline text-[var(--text-muted)]">
          Recuperar contraseña
        </Link>
      </p>
    </AuthShell>
  );
}
