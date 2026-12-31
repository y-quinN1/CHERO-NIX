import React, { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import type { AvailabilityStatus, PublicAccountUser } from '../types/domain';
import RetroWindow from '../components/RetroWindow';
import { api } from '../auth/api';
import { useAuth } from '../auth/useAuth';
import { inputClass } from '../components/AuthShell';

interface EditFormState {
  displayName: string;
  bio: string;
  specialties: string;
  technologies: string;
  availability: AvailabilityStatus;
}

export default function EditarPerfilPage() {
  const { setUser } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState<EditFormState | null>(null);
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');

  useEffect(() => {
    api<{ user: PublicAccountUser }>('/api/auth/me')
      .then(({ user }) => {
        setForm({
          displayName: user.displayName || '',
          bio: user.bio || '',
          specialties: (user.specialties || []).join(', '),
          technologies: (user.technologies || []).join(', '),
          availability: user.availability || 'disponible',
        });
      })
      .catch((err: unknown) =>
        setError(err instanceof Error ? err.message : 'No se pudo cargar el perfil.'),
      );
  }, []);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form) return;
    setError('');
    try {
      const data = await api<{ user: PublicAccountUser; message: string }>('/api/me/profile', {
        method: 'PATCH',
        body: {
          displayName: form.displayName,
          bio: form.bio,
          specialties: form.specialties
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          technologies: form.technologies
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          availability: form.availability,
        },
      });
      setUser(data.user);
      setOk(data.message);
      navigate('/mi-perfil');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo actualizar el perfil.');
    }
  }

  if (!form) return <p className="font-pixel text-xs">{error || 'Cargando…'}</p>;

  return (
    <RetroWindow title="EDITAR PERFIL" headerBg="#5C4B8A">
      <form onSubmit={onSubmit} className="space-y-3">
        <label className="block text-xs">
          Nombre visible
          <input
            className={`${inputClass} mt-1`}
            value={form.displayName}
            onChange={(e) => setForm({ ...form, displayName: e.target.value })}
          />
        </label>
        <label className="block text-xs">
          Biografía
          <textarea
            className={`${inputClass} mt-1`}
            rows={4}
            value={form.bio}
            onChange={(e) => setForm({ ...form, bio: e.target.value })}
          />
        </label>
        <label className="block text-xs">
          Especialidades (separadas por coma)
          <input
            className={`${inputClass} mt-1`}
            value={form.specialties}
            onChange={(e) => setForm({ ...form, specialties: e.target.value })}
          />
        </label>
        <label className="block text-xs">
          Tecnologías (separadas por coma)
          <input
            className={`${inputClass} mt-1`}
            value={form.technologies}
            onChange={(e) => setForm({ ...form, technologies: e.target.value })}
          />
        </label>
        <label className="block text-xs">
          Disponibilidad
          <select
            className={`${inputClass} mt-1`}
            value={form.availability}
            onChange={(e) =>
              setForm({
                ...form,
                availability: e.target.value === 'ocupado' ? 'ocupado' : 'disponible',
              })
            }
          >
            <option value="disponible">disponible</option>
            <option value="ocupado">ocupado</option>
          </select>
        </label>
        {error ? <p className="text-sm text-[#D95B43]">{error}</p> : null}
        {ok ? <p className="text-sm text-[#2E8B75]">{ok}</p> : null}
        <button
          type="submit"
          className="retro-btn bg-[#2E8B75] text-[#FBF8F1] px-4 py-2 font-pixel text-[10px] cursor-pointer"
        >
          GUARDAR CARTUCHO
        </button>
      </form>
    </RetroWindow>
  );
}
