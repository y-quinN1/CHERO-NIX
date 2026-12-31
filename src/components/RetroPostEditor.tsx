import React, { useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Bold, Code, Terminal, List, Eye, Pencil } from 'lucide-react';

const MAX_CHARS = 1200;

const QUICK_TEMPLATES = [
  {
    id: 'arquitectura',
    label: '⚡ Arquitectura',
    content: '## Problema\n...\n\n## Arquitectura\n...\n\n## Cómo probarlo\n...',
  },
  {
    id: 'lanzamiento',
    label: '🚀 Lanzamiento',
    content: '## Qué construí\n...\n\n## Decisiones técnicas\n...\n\n## Próximos pasos\n...',
  },
  {
    id: 'secops',
    label: '🔒 SecOps / Fix',
    content: '## Hallazgo / Bug\n...\n\n## Solución aplicada\n...\n\n## Impacto\n...',
  },
];

type MarkdownSegment =
  | { type: 'text'; content: string }
  | { type: 'code'; lang: string; content: string };

type FormatAction = 'code' | 'codeblock' | 'bold' | 'list';

function renderInlineMarkdown(text: string, keyPrefix: string): ReactNode[] {
  const parts: ReactNode[] = [];
  const tokenRe = /(\*\*[^*\n]+\*\*|`[^`\n]+`)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let idx = 0;

  while ((match = tokenRe.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      parts.push(
        <strong key={`${keyPrefix}-b-${idx}`} className="font-bold text-[var(--text-main)]">
          {token.slice(2, -2)}
        </strong>,
      );
    } else if (token.startsWith('`') && token.endsWith('`')) {
      parts.push(
        <code
          key={`${keyPrefix}-c-${idx}`}
          className="font-mono-tech text-[11px] px-1.5 py-0.5 bg-[var(--bg-inset)] border border-[var(--border-ink)] text-[#E6A13C]"
        >
          {token.slice(1, -1)}
        </code>,
      );
    }
    lastIndex = tokenRe.lastIndex;
    idx += 1;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }

  return parts;
}

function SafeMarkdownPreview({ text }: { text: string }) {
  if (!text || !text.trim()) {
    return (
      <p className="text-xs text-[var(--text-muted)] italic py-3">
        Nada que previsualizar todavía. Escribe en la pestaña ESCRIBIR o elige una plantilla rápida.
      </p>
    );
  }

  const segments: MarkdownSegment[] = [];
  const fenceRe = /```([a-zA-Z0-9_-]*)\n?([\s\S]*?)```/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = fenceRe.exec(text)) !== null) {
    if (match.index > lastIndex) {
      segments.push({ type: 'text', content: text.slice(lastIndex, match.index) });
    }
    segments.push({
      type: 'code',
      lang: match[1] || 'code',
      content: match[2].replace(/\n$/, ''),
    });
    lastIndex = fenceRe.lastIndex;
  }

  if (lastIndex < text.length) {
    segments.push({ type: 'text', content: text.slice(lastIndex) });
  }

  return (
    <div className="space-y-2.5 text-xs sm:text-sm leading-relaxed text-[var(--text-main)]">
      {segments.map((seg, segIdx) => {
        if (seg.type === 'code') {
          return (
            <div
              key={`code-${segIdx}`}
              className="border-2 border-[var(--border-ink)] bg-[var(--bg-inset)] overflow-hidden"
            >
              <div className="px-2.5 py-1 bg-[#313E5E] text-[#FBF8F1] border-b border-[var(--border-ink)] font-pixel text-[8px] uppercase tracking-wider">
                {seg.lang}
              </div>
              <pre className="p-2.5 overflow-x-auto font-mono-tech text-[11px] leading-snug text-[var(--text-main)] m-0">
                <code>{seg.content}</code>
              </pre>
            </div>
          );
        }

        const lines = seg.content.split('\n');
        const blocks: ReactNode[] = [];
        let listItems: string[] = [];

        const flushList = (key: string) => {
          if (listItems.length > 0) {
            blocks.push(
              <ul key={key} className="list-disc pl-5 space-y-1">
                {listItems.map((item, i) => (
                  <li key={`${key}-li-${i}`}>{renderInlineMarkdown(item, `${key}-${i}`)}</li>
                ))}
              </ul>,
            );
            listItems = [];
          }
        };

        lines.forEach((line, lineIdx) => {
          const trimmed = line.trim();
          const key = `s${segIdx}-l${lineIdx}`;

          if (/^[-*]\s+/.test(trimmed)) {
            listItems.push(trimmed.replace(/^[-*]\s+/, ''));
            return;
          }

          flushList(`${key}-ul`);

          if (!trimmed) {
            blocks.push(<div key={`${key}-sp`} className="h-1" />);
          } else if (/^#{1,3}\s+/.test(trimmed)) {
            const headingText = trimmed.replace(/^#{1,3}\s+/, '');
            blocks.push(
              <h4
                key={key}
                className="font-pixel text-[11px] text-[#2E8B75] pt-1 tracking-wide"
              >
                {headingText}
              </h4>,
            );
          } else {
            blocks.push(
              <p key={key} className="whitespace-pre-wrap break-words">
                {renderInlineMarkdown(line, key)}
              </p>,
            );
          }
        });

        flushList(`s${segIdx}-end-ul`);

        return (
          <div key={`txt-${segIdx}`} className="space-y-1">
            {blocks}
          </div>
        );
      })}
    </div>
  );
}

function evaluateAiQuality(
  descripcion: string,
  stack?: string,
  urlDescarga?: string,
): { label: string; bars: number; color: string; hint: string } {
  const len = descripcion.trim().length;
  const hasStack = String(stack || '').trim().length > 0;
  const hasUrl = /^https?:\/\//i.test(String(urlDescarga || '').trim());

  if (len < 60) {
    return {
      label: 'Baja',
      bars: 1,
      color: '#D95B43',
      hint: 'Añade más contexto técnico (+60 chars)',
    };
  }
  if (len > 150 && (hasUrl || hasStack)) {
    return {
      label: 'Óptima',
      bars: 3,
      color: '#2E8B75',
      hint: 'Excelente detalle para auditoría IA',
    };
  }
  return {
    label: 'Media',
    bars: 2,
    color: '#E6A13C',
    hint:
      len <= 150
        ? 'Supera 150 chars + enlace/stack para Óptima'
        : 'Agrega stack o enlace para Óptima',
  };
}

export interface RetroPostEditorProps {
  value: string;
  onChange: (nextValue: string) => void;
  stack?: string;
  urlDescarga?: string;
}

const RetroPostEditor = React.memo(function RetroPostEditor({
  value,
  onChange,
  stack,
  urlDescarga,
}: RetroPostEditorProps) {
  const [modo, setModo] = useState<'escribir' | 'preview'>('escribir');
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const quality = evaluateAiQuality(value || '', stack, urlDescarga);
  const charCount = (value || '').length;

  const insertTemplate = (templateContent: string) => {
    const current = value || '';
    const next =
      current.trim().length > 0
        ? `${current.trimEnd()}\n\n${templateContent}`
        : templateContent;
    onChange(next.slice(0, MAX_CHARS));
    setModo('escribir');
    requestAnimationFrame(() => {
      textareaRef.current?.focus();
    });
  };

  const applyFormat = (type: FormatAction) => {
    const el = textareaRef.current;
    const current = value || '';
    const start = el ? el.selectionStart : current.length;
    const end = el ? el.selectionEnd : current.length;
    const selected = current.slice(start, end);

    let replacement = '';
    let cursorOffsetStart = 0;
    let cursorOffsetEnd = 0;

    if (type === 'code') {
      const inner = selected || 'código';
      replacement = `\`${inner}\``;
      cursorOffsetStart = 1;
      cursorOffsetEnd = 1 + inner.length;
    } else if (type === 'codeblock') {
      const inner = selected || '// tu código aquí';
      const prefix = start > 0 && current[start - 1] !== '\n' ? '\n' : '';
      replacement = `${prefix}\`\`\`\n${inner}\n\`\`\``;
      cursorOffsetStart = prefix.length + 4;
      cursorOffsetEnd = prefix.length + 4 + inner.length;
    } else if (type === 'bold') {
      const inner = selected || 'texto';
      replacement = `**${inner}**`;
      cursorOffsetStart = 2;
      cursorOffsetEnd = 2 + inner.length;
    } else if (type === 'list') {
      const inner = selected || 'item';
      const prefix = start > 0 && current[start - 1] !== '\n' ? '\n' : '';
      replacement = `${prefix}- ${inner}`;
      cursorOffsetStart = prefix.length + 2;
      cursorOffsetEnd = prefix.length + 2 + inner.length;
    }

    const next = (current.slice(0, start) + replacement + current.slice(end)).slice(0, MAX_CHARS);
    onChange(next);
    setModo('escribir');

    requestAnimationFrame(() => {
      if (textareaRef.current) {
        textareaRef.current.focus();
        textareaRef.current.setSelectionRange(start + cursorOffsetStart, start + cursorOffsetEnd);
      }
    });
  };

  return (
    <div className="border-2 border-[var(--border-ink)] bg-[var(--bg-inset)] overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-1.5 px-2 py-1.5 bg-[#313E5E] text-[#FBF8F1] border-b-2 border-[var(--border-ink)]">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-mono-tech text-[10px] text-[#EDE5D5]/75 hidden sm:inline">
            &gt; PLANTILLA:
          </span>
          {QUICK_TEMPLATES.map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              onClick={() => insertTemplate(tpl.content)}
              className="px-2 py-0.5 bg-[#1D1A29] hover:bg-[#2E8B75] text-[#FBF8F1] border border-[#FBF8F1]/30 font-mono-tech text-[10px] transition-colors cursor-pointer"
              title="Insertar plantilla técnica"
            >
              {tpl.label}
            </button>
          ))}
        </div>

        <div className="inline-flex border border-[#2B2638] bg-[#1D1A29]">
          <button
            type="button"
            onClick={() => setModo('escribir')}
            className={`px-2 py-0.5 font-pixel text-[8px] inline-flex items-center gap-1 cursor-pointer ${
              modo === 'escribir'
                ? 'bg-[#E6A13C] text-[#2B2638]'
                : 'text-[#EDE5D5]/80 hover:text-[#FBF8F1]'
            }`}
          >
            <Pencil className="w-2.5 h-2.5" />
            ESCRIBIR
          </button>
          <button
            type="button"
            onClick={() => setModo('preview')}
            className={`px-2 py-0.5 font-pixel text-[8px] inline-flex items-center gap-1 cursor-pointer ${
              modo === 'preview'
                ? 'bg-[#E6A13C] text-[#2B2638]'
                : 'text-[#EDE5D5]/80 hover:text-[#FBF8F1]'
            }`}
          >
            <Eye className="w-2.5 h-2.5" />
            VISTA PREVIA
          </button>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 px-2 py-1 bg-[var(--bg-card)] border-b border-[var(--border-ink)]">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => applyFormat('bold')}
            disabled={modo !== 'escribir'}
            title="Negrita (**texto**)"
            className="px-2 py-1 bg-[var(--bg-inset)] hover:bg-[#E6A13C] hover:text-[#2B2638] text-[var(--text-main)] border border-[var(--border-ink)] text-[10px] font-mono-tech inline-flex items-center gap-1 cursor-pointer disabled:opacity-40"
          >
            <Bold className="w-3 h-3" />
            <span className="hidden sm:inline">Negrita</span>
          </button>
          <button
            type="button"
            onClick={() => applyFormat('code')}
            disabled={modo !== 'escribir'}
            title="Código en línea (`código`)"
            className="px-2 py-1 bg-[var(--bg-inset)] hover:bg-[#E6A13C] hover:text-[#2B2638] text-[var(--text-main)] border border-[var(--border-ink)] text-[10px] font-mono-tech inline-flex items-center gap-1 cursor-pointer disabled:opacity-40"
          >
            <Code className="w-3 h-3" />
            <span className="hidden sm:inline">Código</span>
          </button>
          <button
            type="button"
            onClick={() => applyFormat('codeblock')}
            disabled={modo !== 'escribir'}
            title="Bloque de código (```...```)"
            className="px-2 py-1 bg-[var(--bg-inset)] hover:bg-[#E6A13C] hover:text-[#2B2638] text-[var(--text-main)] border border-[var(--border-ink)] text-[10px] font-mono-tech inline-flex items-center gap-1 cursor-pointer disabled:opacity-40"
          >
            <Terminal className="w-3 h-3" />
            <span className="hidden sm:inline">Bloque</span>
          </button>
          <button
            type="button"
            onClick={() => applyFormat('list')}
            disabled={modo !== 'escribir'}
            title="Lista (- item)"
            className="px-2 py-1 bg-[var(--bg-inset)] hover:bg-[#E6A13C] hover:text-[#2B2638] text-[var(--text-main)] border border-[var(--border-ink)] text-[10px] font-mono-tech inline-flex items-center gap-1 cursor-pointer disabled:opacity-40"
          >
            <List className="w-3 h-3" />
            <span className="hidden sm:inline">Lista</span>
          </button>
        </div>

        <span className="font-mono-tech text-[10px] text-[var(--text-muted)] hidden md:inline">
          Markdown básico soportado
        </span>
      </div>

      {modo === 'escribir' ? (
        <textarea
          ref={textareaRef}
          required
          rows={8}
          maxLength={MAX_CHARS}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Comparte avances, arquitectura, aprendizajes o cómo probar tu proyecto..."
          className="w-full bg-[var(--bg-inset)] px-3 py-2.5 text-xs sm:text-sm font-mono-tech text-[var(--text-main)] placeholder:text-[var(--text-muted)] focus:outline-none focus:bg-[var(--bg-card)] resize-y min-h-[220px] block"
        />
      ) : (
        <div className="min-h-[220px] max-h-[420px] overflow-y-auto px-3 py-2.5 bg-[var(--bg-card)]">
          <SafeMarkdownPreview text={value} />
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 px-2.5 py-1.5 bg-[var(--bg-card)] border-t border-[var(--border-ink)] text-[10px]">
        <div className="flex items-center gap-2" title={quality.hint}>
          <span className="font-pixel text-[8px] text-[var(--text-muted)]">CALIDAD IA:</span>
          <span className="inline-flex items-center gap-0.5" aria-hidden="true">
            {[1, 2, 3].map((seg) => (
              <span
                key={seg}
                style={{
                  backgroundColor: seg <= quality.bars ? quality.color : 'transparent',
                }}
                className="w-3 h-2 border border-[var(--border-ink)] inline-block transition-colors"
              />
            ))}
          </span>
          <span style={{ color: quality.color }} className="font-pixel text-[9px] uppercase">
            {quality.label}
          </span>
          <span className="text-[var(--text-muted)] hidden sm:inline">· {quality.hint}</span>
        </div>

        <span
          className={`font-mono-tech font-bold ${
            charCount >= MAX_CHARS - 80 ? 'text-[#D95B43]' : 'text-[var(--text-muted)]'
          }`}
        >
          {charCount} / {MAX_CHARS}
        </span>
      </div>
    </div>
  );
});

export default RetroPostEditor;
