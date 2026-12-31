import React, { useCallback, useState } from 'react';
import type { FormEvent } from 'react';
import { PlusSquare, Loader2, Check, ChevronDown, ChevronUp, Sparkles } from 'lucide-react';
import type { PostFormValues } from '../types/domain';
import RetroWindow from './RetroWindow';
import PixelAvatar from './PixelAvatar';
import RetroPostEditor from './RetroPostEditor';
import { CATEGORIAS_PUBLICACION } from '../utils/levels';

const INPUT_RETRO =
  'w-full bg-[var(--bg-inset)] border-2 border-[var(--border-ink)] px-3 py-2 text-xs sm:text-sm text-[var(--text-main)] placeholder:text-[var(--text-muted)] focus:outline-none focus:bg-[var(--bg-card)]';

const QUICK_STACK_CHIPS = [
  'AWS',
  'React',
  'Python',
  'Docker',
  'TypeScript',
  'Node.js',
  'PostgreSQL',
  'Linux',
];

export interface PostComposerProps {
  defaultAutor: string;
  defaultRol?: string;
  defaultDisponible?: boolean;
  publicando: boolean;
  onCrear: (values: PostFormValues) => Promise<boolean>;
}

const PostComposer = React.memo(function PostComposer({
  defaultAutor,
  defaultRol,
  defaultDisponible,
  publicando,
  onCrear,
}: PostComposerProps) {
  const [mostrarOpcionesAvanzadas, setMostrarOpcionesAvanzadas] = useState(true);
  const [form, setForm] = useState<PostFormValues>(() => ({
    autor: '',
    rol: defaultRol || 'Proyecto',
    disponible: defaultDisponible ?? true,
    titulo: '',
    stack: '',
    url_descarga: '',
    descripcion: '',
  }));

  const activeStackItems = String(form.stack || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const isStackSelected = (tech: string) =>
    activeStackItems.some((item) => item.toLowerCase() === tech.toLowerCase());

  const toggleStackChip = (tech: string) => {
    setForm((prev) => {
      const items = String(prev.stack || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const exists = items.some((item) => item.toLowerCase() === tech.toLowerCase());
      const nextItems = exists
        ? items.filter((item) => item.toLowerCase() !== tech.toLowerCase())
        : [...items, tech];
      return { ...prev, stack: nextItems.join(', ') };
    });
  };

  const handleDescripcionChange = useCallback((val: string) => {
    setForm((prev) => ({ ...prev, descripcion: val }));
  }, []);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const autorFinal = (form.autor || defaultAutor || '').trim();
    const ok = await onCrear({ ...form, autor: autorFinal });
    if (ok) {
      setForm((prev) => ({ ...prev, autor: autorFinal, titulo: '', descripcion: '' }));
    }
  };

  return (
    <RetroWindow
      title="¿QUÉ ESTÁS CONSTRUYENDO HOY?"
      headerBg="#2E8B75"
      rightSlot={
        <span className="font-pixel text-[9px] px-1.5 py-0.5 bg-[#FBF8F1] text-[#2B2638] border border-[#2B2638] inline-flex items-center gap-1">
          <Sparkles className="w-3 h-3 text-[#5C4B8A]" />
          REVISIÓN IA
        </span>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="flex items-start gap-3">
          <PixelAvatar name={form.autor || defaultAutor} size={44} className="hidden sm:block" />
          <div className="flex-1 space-y-2.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="font-pixel text-[9px] block mb-1 text-[var(--text-muted)]">
                  TU NOMBRE O ALIAS
                </label>
                <input
                  required
                  value={form.autor}
                  onChange={(e) => setForm((prev) => ({ ...prev, autor: e.target.value }))}
                  placeholder={defaultAutor || 'Ej. Ana_Código'}
                  className={INPUT_RETRO}
                />
              </div>
              <div>
                <label className="font-pixel text-[9px] block mb-1 text-[var(--text-muted)]">
                  TÍTULO DE TU PUBLICACIÓN
                </label>
                <input
                  required
                  value={form.titulo}
                  onChange={(e) => setForm((prev) => ({ ...prev, titulo: e.target.value }))}
                  placeholder="Ej. CLI para auditoría de dependencias en Rust"
                  className={INPUT_RETRO}
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {CATEGORIAS_PUBLICACION.map((cat) => {
                const active = form.rol === cat.value;
                return (
                  <button
                    key={cat.value}
                    type="button"
                    onClick={() => setForm((prev) => ({ ...prev, rol: cat.value }))}
                    className={`retro-btn-sm px-2.5 py-1 font-pixel text-[9px] cursor-pointer ${
                      active
                        ? 'bg-[#E6A13C] text-[#2B2638]'
                        : 'bg-[var(--bg-inset)] text-[var(--text-main)]'
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>

            <RetroPostEditor
              value={form.descripcion}
              onChange={handleDescripcionChange}
              stack={form.stack}
              urlDescarga={form.url_descarga}
            />

            {mostrarOpcionesAvanzadas && (
              <div className="space-y-2">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="font-pixel text-[9px] block mb-1 text-[var(--text-muted)]">
                      TECNOLOGÍAS (SEPARADAS POR COMAS)
                    </label>
                    <input
                      value={form.stack}
                      onChange={(e) => setForm((prev) => ({ ...prev, stack: e.target.value }))}
                      placeholder="TypeScript, React, Docker, PostgreSQL"
                      className={INPUT_RETRO}
                    />
                  </div>
                  <div>
                    <label className="font-pixel text-[9px] block mb-1 text-[var(--text-muted)]">
                      ENLACE A REPOSITORIO O DEMO
                    </label>
                    <input
                      value={form.url_descarga}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, url_descarga: e.target.value }))
                      }
                      placeholder="https://github.com/tu-usuario/tu-repositorio"
                      className={INPUT_RETRO}
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-pixel text-[8px] text-[var(--text-muted)] mr-0.5">
                    STACK RÁPIDO:
                  </span>
                  {QUICK_STACK_CHIPS.map((tech) => {
                    const active = isStackSelected(tech);
                    return (
                      <button
                        key={tech}
                        type="button"
                        onClick={() => toggleStackChip(tech)}
                        className={`px-2 py-0.5 border border-[var(--border-ink)] font-mono-tech text-[10px] font-semibold transition-colors cursor-pointer inline-flex items-center gap-1 ${
                          active
                            ? 'bg-[#2E8B75] text-[#FBF8F1]'
                            : 'bg-[var(--bg-inset)] text-[var(--text-main)] hover:bg-[var(--bg-card)]'
                        }`}
                      >
                        {active ? <Check className="w-2.5 h-2.5" /> : <span>+</span>}
                        <span>{tech}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex flex-wrap items-center gap-3">
                <label className="flex items-center gap-2 text-xs font-medium cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={form.disponible}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, disponible: e.target.checked }))
                    }
                    className="accent-[#2E8B75] w-4 h-4"
                  />
                  <span>Disponible para ofertas laborales</span>
                </label>

                <button
                  type="button"
                  onClick={() => setMostrarOpcionesAvanzadas((prev) => !prev)}
                  className="font-pixel text-[9px] text-[var(--text-muted)] hover:text-[var(--text-main)] inline-flex items-center gap-1 cursor-pointer"
                >
                  {mostrarOpcionesAvanzadas ? (
                    <>
                      <ChevronUp className="w-3 h-3" /> Ocultar enlace y tecnologías
                    </>
                  ) : (
                    <>
                      <ChevronDown className="w-3 h-3" /> Añadir enlace y tecnologías
                    </>
                  )}
                </button>
              </div>

              <button
                type="submit"
                disabled={publicando}
                className="retro-btn bg-[#D95B43] text-[#FBF8F1] px-4 py-2 font-pixel text-[10px] inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
              >
                {publicando ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>AUDITANDO PUBLICACIÓN...</span>
                  </>
                ) : (
                  <>
                    <PlusSquare className="w-4 h-4" />
                    <span>PUBLICAR EN EL MURO</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </form>
    </RetroWindow>
  );
});

export default PostComposer;
