import React, { useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import AuthShell, { Field, inputClass } from '../components/AuthShell';
import { api } from '../auth/api';

interface RecoverResponse {
  ok: boolean;
  message: string;
  devResetToken?: string;
}

interface ResetResponse {
  ok: boolean;
  message: string;
}

export default function RecuperarPasswordPage() {
  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [devToken, setDevToken] = useState('');

  async function onRecover(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    try {
      const data = await api<RecoverResponse>('/api/auth/recover', {
        method: 'POST',
        body: { email },
      });
      setMessage(data.message);
      if (import.meta.env.DEV && data.devResetToken) {
        setDevToken(data.devResetToken);
        setToken(data.devResetToken);
      } else {
        setDevToken('');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo solicitar la recuperación.');
    }
  }

  async function onReset(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    try {
      const data = await api<ResetResponse>('/api/auth/reset', {
        method: 'POST',
        body: { token, password },
      });
      setMessage(data.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo restablecer la contraseña.');
    }
  }

  return (
    <AuthShell
      title="RECUPERAR CONTRASEÑA"
      subtitle="Ingresa el correo de tu cuenta o un código de recuperación válido."
      footer={
        <div className="text-center text-xs mt-4 flex items-center justify-center gap-4">
          <Link to="/login" className="underline text-[var(--text-muted)]">
            Volver a iniciar sesión
          </Link>
          <Link to="/demo" className="underline text-[#2E8B75] font-semibold">
            Entrar en Modo Demo
          </Link>
        </div>
      }
    >
      <div className="retro-inset p-2.5 text-xs text-[var(--text-muted)] leading-relaxed">
        <strong className="text-[var(--text-main)]">Nota de esta versión:</strong> el flujo de
        tokens de recuperación ya está listo en la arquitectura; la entrega automática por correo
        transaccional se habilitará en la próxima iteración. Mientras tanto, puedes crear un acceso
        nuevo o explorar el{' '}
        <Link to="/demo" className="underline text-[#2E8B75] font-semibold">
          Modo Demo (dummy1)
        </Link>
        .
      </div>
      <form onSubmit={onRecover} className="space-y-3">
        <Field label="CORREO DE LA CUENTA">
          <input
            type="email"
            className={inputClass}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </Field>
        <button
          type="submit"
          className="retro-btn w-full bg-[#313E5E] text-[#FBF8F1] py-2 font-pixel text-[11px] cursor-pointer"
        >
          ENVIAR INSTRUCCIONES
        </button>
      </form>

      {import.meta.env.DEV && devToken ? (
        <p className="text-[11px] retro-inset p-2">
          Token de desarrollo: <span className="font-mono-tech break-all">{devToken}</span>
        </p>
      ) : null}

      <form onSubmit={onReset} className="space-y-3 pt-2 border-t-2 border-[var(--border-ink)]">
        <Field label="TOKEN">
          <input className={inputClass} value={token} onChange={(e) => setToken(e.target.value)} />
        </Field>
        <Field label="NUEVA CONTRASEÑA">
          <input
            type="password"
            className={inputClass}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </Field>
        <button
          type="submit"
          className="retro-btn w-full bg-[#2E8B75] text-[#FBF8F1] py-2 font-pixel text-[11px] cursor-pointer"
        >
          GUARDAR NUEVA CLAVE
        </button>
      </form>
      {error ? <p className="text-sm text-[#D95B43]">{error}</p> : null}
      {message ? <p className="text-sm text-[#2E8B75]">{message}</p> : null}
    </AuthShell>
  );
}
