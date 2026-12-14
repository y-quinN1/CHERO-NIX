import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import AuthShell, { Field, inputClass } from '../components/AuthShell';
import { api } from '../auth/api';

export default function RecuperarPasswordPage() {
  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [devToken, setDevToken] = useState('');

  async function onRecover(event) {
    event.preventDefault();
    setError('');
    try {
      const data = await api('/api/auth/recover', { method: 'POST', body: { email } });
      setMessage(data.message);
      if (import.meta.env.DEV && data.devResetToken) {
        setDevToken(data.devResetToken);
        setToken(data.devResetToken);
      } else {
        setDevToken('');
      }
    } catch (err) {
      setError(err.message);
    }
  }

  async function onReset(event) {
    event.preventDefault();
    setError('');
    try {
      const data = await api('/api/auth/reset', { method: 'POST', body: { token, password } });
      setMessage(data.message);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <AuthShell
      title="RECUPERAR CONTRASEÑA"
      subtitle="Ingresa el correo de tu cuenta y sigue las instrucciones que te enviaremos."
      footer={
        <p className="text-center text-xs mt-4">
          <Link to="/login" className="underline text-[var(--text-muted)]">
            Volver al login
          </Link>
        </p>
      }
    >
      <form onSubmit={onRecover} className="space-y-3">
        <Field label="CORREO DE LA CUENTA">
          <input type="email" className={inputClass} value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        <button type="submit" className="retro-btn w-full bg-[#313E5E] text-[#FBF8F1] py-2 font-pixel text-[11px] cursor-pointer">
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
          <input type="password" className={inputClass} value={password} onChange={(e) => setPassword(e.target.value)} />
        </Field>
        <button type="submit" className="retro-btn w-full bg-[#2E8B75] text-[#FBF8F1] py-2 font-pixel text-[11px] cursor-pointer">
          GUARDAR NUEVA CLAVE
        </button>
      </form>
      {error ? <p className="text-sm text-[#D95B43]">{error}</p> : null}
      {message ? <p className="text-sm text-[#2E8B75]">{message}</p> : null}
    </AuthShell>
  );
}
