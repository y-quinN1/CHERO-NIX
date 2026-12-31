import React, { useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AuthShell, { Field, inputClass } from '../components/AuthShell';
import { IS_STATIC_LOCAL_MODE } from '../auth/api';
import { useAuth } from '../auth/useAuth';

export default function RegistroPage() {
  const { register, setNotice } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    username: '',
    displayName: '',
    email: '',
    password: '',
    confirm: '',
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  function setField(event: ChangeEvent<HTMLInputElement>) {
    setForm((prev) => ({ ...prev, [event.target.name]: event.target.value }));
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    if (form.password !== form.confirm) {
      setError('Las contraseñas no coinciden.');
      return;
    }
    setBusy(true);
    try {
      const createdUser = await register({
        username: form.username,
        displayName: form.displayName || form.username,
        email: form.email,
        password: form.password,
      });
      setNotice(
        `¡Cuenta creada con éxito! Sesión iniciada como @${createdUser?.username || form.username}. Tu cuenta ya está activa al instante.`,
      );
      navigate('/mi-perfil', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo completar el registro.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell
      title="NUEVO JUGADOR"
      subtitle="Alta de desarrollador con activación inmediata. La verificación por correo transaccional se habilitará en la próxima iteración."
      footer={
        <p className="text-center text-xs text-[var(--text-muted)] mt-4">
          ¿Ya tienes ficha?{' '}
          <Link to="/login" className="text-[#5C4B8A] font-semibold underline">
            Iniciar sesión
          </Link>
        </p>
      }
    >
      {IS_STATIC_LOCAL_MODE ? (
        <div className="retro-inset p-2.5 text-xs text-[var(--text-main)]">
          <strong>Cuenta local de demostración:</strong> los datos se guardan en tu navegador.{' '}
          <strong className="text-[#D95B43]">No uses tu contraseña real.</strong>
        </div>
      ) : null}
      <form onSubmit={onSubmit} className="space-y-3">
        <Field label="USUARIO">
          <input name="username" className={inputClass} value={form.username} onChange={setField} />
        </Field>
        <Field label="NOMBRE VISIBLE">
          <input
            name="displayName"
            className={inputClass}
            value={form.displayName}
            onChange={setField}
          />
        </Field>
        <Field label="CORREO">
          <input
            name="email"
            type="email"
            className={inputClass}
            value={form.email}
            onChange={setField}
          />
        </Field>
        <Field label="CONTRASEÑA">
          <input
            name="password"
            type="password"
            className={inputClass}
            value={form.password}
            onChange={setField}
            autoComplete="new-password"
          />
        </Field>
        <Field label="CONFIRMAR CONTRASEÑA">
          <input
            name="confirm"
            type="password"
            className={inputClass}
            value={form.confirm}
            onChange={setField}
            autoComplete="new-password"
          />
        </Field>
        {error ? <p className="text-sm text-[#D95B43]">{error}</p> : null}
        <button
          type="submit"
          disabled={busy}
          className="retro-btn w-full bg-[#5C4B8A] text-[#FBF8F1] py-2.5 font-pixel text-[11px] cursor-pointer"
        >
          {busy ? 'GRABANDO…' : 'CREAR CUENTA'}
        </button>
      </form>
    </AuthShell>
  );
}
