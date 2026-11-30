interface ChatbotModeSelectorProps {
  mode: 'local' | 'gemini';
  geminiConfigured: boolean | null;
  onSelectMode: (mode: 'local' | 'gemini') => void;
}

export function ChatbotModeSelector({
  mode,
  geminiConfigured,
  onSelectMode,
}: ChatbotModeSelectorProps) {
  return (
    <div className="bg-surface-container-low border-b border-outline-variant px-4 py-2 flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <span className="font-label text-[11px] font-bold uppercase tracking-wider text-on-surface-variant whitespace-nowrap">
          Mode:
        </span>
        <div
          role="tablist"
          aria-label="Chatbot intelligence mode"
          className="inline-flex rounded bg-surface-container border border-outline-variant p-0.5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'local'}
            onClick={() => onSelectMode('local')}
            className={`px-2.5 py-1 rounded-sm font-label text-[11px] font-bold uppercase transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              mode === 'local'
                ? 'bg-primary text-on-primary'
                : 'text-on-surface-variant hover:text-primary'
            }`}
          >
            Free Local Mode
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'gemini'}
            onClick={() => onSelectMode('gemini')}
            className={`px-2.5 py-1 rounded-sm font-label text-[11px] font-bold uppercase transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              mode === 'gemini'
                ? 'bg-primary text-on-primary'
                : 'text-on-surface-variant hover:text-primary'
            }`}
          >
            Gemini AI Mode
          </button>
        </div>
      </div>

      {mode === 'gemini' && geminiConfigured === false && (
        <div className="flex items-center justify-between gap-2 rounded bg-secondary-container/70 px-2.5 py-1.5 text-[11px] text-on-secondary-container">
          <span>Gemini API key not configured. Use Free Local Mode for instant search.</span>
          <button
            type="button"
            onClick={() => onSelectMode('local')}
            className="font-bold underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            Switch
          </button>
        </div>
      )}
    </div>
  );
}
