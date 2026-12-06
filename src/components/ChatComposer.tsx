import { ArrowUp, Loader2 } from 'lucide-react';

interface ChatComposerProps {
  value: string;
  onChange: (val: string) => void;
  onSubmit: (text: string) => void;
  isLoading?: boolean;
  placeholder?: string;
}

export function ChatComposer({
  value,
  onChange,
  onSubmit,
  isLoading = false,
  placeholder = 'Ask your coach about today’s workout, form, or sports science...',
}: ChatComposerProps) {
  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = value.trim();
    if (!trimmed || isLoading) return;
    onSubmit(trimmed);
  };

  return (
    <form onSubmit={handleFormSubmit} className="mx-auto w-full max-w-3xl">
      <div className="flex items-center gap-2 rounded-full border border-neutral-300 bg-[#F7F7F8] py-1.5 pr-1.5 pl-4 transition-colors focus-within:border-[#DAAA00] dark:border-[#CEB888]/25 dark:bg-[#161618] dark:focus-within:border-[#DAAA00]">
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          aria-label="Message your AI fitness coach"
          className="min-h-[40px] min-w-0 flex-1 bg-transparent text-sm text-[#161618] placeholder:text-[#9D9795] focus:outline-none dark:text-[#F5F5F5]"
        />
        <button
          type="submit"
          disabled={!value.trim() || isLoading}
          aria-label="Send message"
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#DAAA00] text-black transition-colors hover:bg-[#c59a00] disabled:cursor-not-allowed disabled:bg-neutral-300 disabled:text-neutral-500 dark:disabled:bg-white/10 dark:disabled:text-[#9D9795]"
        >
          {isLoading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <ArrowUp className="h-4 w-4 stroke-[2.5]" />
          )}
        </button>
      </div>
    </form>
  );
}
