import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import RetroWindow from '../components/RetroWindow';
import { api } from '../auth/api';
import { useAuth } from '../auth/useAuth';
import { inputClass } from '../components/AuthShell';

export default function EditarPerfilPage() {
  const { setUser } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState(null);
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');

  useEffect(() => {
    api('/api/auth/me')
      .then(({ user }) => {
        setForm({
          displayName: user.displayName || '',
          bio: user.bio || '',
          specialties: (user.specialties || []).join(', '),
          technologies: (user.technologies || []).join(', '),
          availability: user.availability || 'disponible',
        });
      })
      .catch((err) => setError(err.message));
  }, []);

  async function onSubmit(event) {
    event.preventDefault();
    setError('');
    try {
      const data = await api('/api/me/profile', {
        method: 'PATCH',
        body: {
          displayName: form.displayName,
          bio: form.bio,
          specialties: form.specialties.split(',').map((s) => s.trim()).filter(Boolean),
          technologies: form.technologies.split(',').map((s) => s.trim()).filter(Boolean),
          availability: form.availability,
        },
      });
      setUser(data.user);
      setOk(data.message);
      navigate('/mi-perfil');
    } catch (err) {
      setError(err.message);
    }
  }

  if (!form) return <p className="font-pixel text-xs">{error || 'Cargando…'}</p>;

  return (
    <RetroWindow title="EDITAR PERFIL" headerBg="#5C4B8A">
      <form onSubmit={onSubmit} className="space-y-3">
        <label className="block text-xs">
          Nombre visible
          <input className={`${inputClass} mt-1`} value={form.displayName} onChange={(e) => setForm({ ...form, displayName: e.target.value })} />
        </label>
        <label className="block text-xs">
          Biografía
          <textarea className={`${inputClass} mt-1`} rows={4} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} />
        </label>
        <label className="block text-xs">
          Especialidades (separadas por coma)
          <input className={`${inputClass} mt-1`} value={form.specialties} onChange={(e) => setForm({ ...form, specialties: e.target.value })} />
        </label>
        <label className="block text-xs">
          Tecnologías (separadas por coma)
          <input className={`${inputClass} mt-1`} value={form.technologies} onChange={(e) => setForm({ ...form, technologies: e.target.value })} />
        </label>
        <label className="block text-xs">
          Disponibilidad
          <select className={`${inputClass} mt-1`} value={form.availability} onChange={(e) => setForm({ ...form, availability: e.target.value })}>
            <option value="disponible">disponible</option>
            <option value="ocupado">ocupado</option>
          </select>
        </label>
        {error ? <p className="text-sm text-[#D95B43]">{error}</p> : null}
        {ok ? <p className="text-sm text-[#2E8B75]">{ok}</p> : null}
        <button type="submit" className="retro-btn bg-[#2E8B75] text-[#FBF8F1] px-4 py-2 font-pixel text-[10px] cursor-pointer">
          GUARDAR CARTUCHO
        </button>
      </form>
    </RetroWindow>
  );
}
