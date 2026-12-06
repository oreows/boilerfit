import React from 'react';

interface MarkdownWithCitationsProps {
  content: string;
  citationCount: number;
  onSelectCitation: (indexOneBased: number) => void;
}

function renderInlineNodes(
  text: string,
  citationCount: number,
  onSelectCitation: (idx: number) => void
): React.ReactNode[] {
  // Tokenize bold (**...**), inline code (`...`), and citation markers ([1], [2], ...)
  const regex = /(\*\*[^*]+\*\*|`[^`]+`|\[\d+\])/g;
  const parts = text.split(regex);

  return parts.map((part, i) => {
    if (!part) return null;

    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={i} className="font-semibold text-[#161618] dark:text-[#F5F5F5]">
          {part.slice(2, -2)}
        </strong>
      );
    }

    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={i}
          className="rounded bg-neutral-200 px-1.5 py-0.5 font-mono text-xs text-[#161618] dark:bg-white/10 dark:text-[#CEB888]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }

    const citeMatch = /^\[(\d+)\]$/.exec(part);
    if (citeMatch) {
      const idx = Number(citeMatch[1]);
      if (idx >= 1 && idx <= citationCount) {
        return (
          <button
            key={i}
            type="button"
            onClick={() => onSelectCitation(idx)}
            aria-label={`View scientific source ${idx}`}
            className="mx-0.5 inline-flex items-center justify-center rounded-md border border-[#CEB888]/40 bg-[#DAAA00]/15 px-1.5 py-0.5 align-baseline font-mono text-[11px] font-semibold text-[#9A8048] transition-colors hover:bg-[#DAAA00] hover:text-black dark:text-[#CEB888] dark:hover:text-black"
          >
            [{idx}]
          </button>
        );
      }
    }

    return <React.Fragment key={i}>{part}</React.Fragment>;
  });
}

export function MarkdownWithCitations({
  content,
  citationCount,
  onSelectCitation,
}: MarkdownWithCitationsProps) {
  const lines = content.split(/\r?\n/);
  const blocks: React.ReactNode[] = [];
  let listItems: { ordered: boolean; items: string[] } | null = null;

  const flushList = (keyPrefix: string) => {
    if (!listItems) return;
    if (listItems.ordered) {
      blocks.push(
        <ol key={`${keyPrefix}_ol`} className="my-2 list-decimal space-y-1.5 pl-5">
          {listItems.items.map((item, idx) => (
            <li key={idx} className="leading-relaxed">
              {renderInlineNodes(item, citationCount, onSelectCitation)}
            </li>
          ))}
        </ol>
      );
    } else {
      blocks.push(
        <ul key={`${keyPrefix}_ul`} className="my-2 list-disc space-y-1.5 pl-5">
          {listItems.items.map((item, idx) => (
            <li key={idx} className="leading-relaxed">
              {renderInlineNodes(item, citationCount, onSelectCitation)}
            </li>
          ))}
        </ul>
      );
    }
    listItems = null;
  };

  lines.forEach((line, lineIdx) => {
    const trimmed = line.trim();

    if (!trimmed) {
      flushList(`empty_${lineIdx}`);
      return;
    }

    const bulletMatch = /^[-*•]\s+(.*)$/.exec(trimmed);
    if (bulletMatch) {
      if (listItems && listItems.ordered) flushList(`switch_${lineIdx}`);
      if (!listItems) listItems = { ordered: false, items: [] };
      listItems.items.push(bulletMatch[1]);
      return;
    }

    const orderedMatch = /^\d+\.\s+(.*)$/.exec(trimmed);
    if (orderedMatch) {
      if (listItems && !listItems.ordered) flushList(`switch_${lineIdx}`);
      if (!listItems) listItems = { ordered: true, items: [] };
      listItems.items.push(orderedMatch[1]);
      return;
    }

    flushList(`pre_${lineIdx}`);

    if (trimmed.startsWith('### ')) {
      blocks.push(
        <h4 key={`h3_${lineIdx}`} className="mt-3 mb-1 text-sm font-bold text-[#161618] dark:text-[#CEB888]">
          {renderInlineNodes(trimmed.slice(4), citationCount, onSelectCitation)}
        </h4>
      );
      return;
    }

    if (trimmed.startsWith('## ') || trimmed.startsWith('# ')) {
      const text = trimmed.replace(/^#+\s+/, '');
      blocks.push(
        <h3 key={`h2_${lineIdx}`} className="mt-3 mb-1.5 text-base font-bold text-[#161618] dark:text-[#F5F5F5]">
          {renderInlineNodes(text, citationCount, onSelectCitation)}
        </h3>
      );
      return;
    }

    blocks.push(
      <p key={`p_${lineIdx}`} className="my-1.5 leading-relaxed">
        {renderInlineNodes(trimmed, citationCount, onSelectCitation)}
      </p>
    );
  });

  flushList('end');

  return <div className="space-y-1 text-sm text-[#161618] dark:text-[#F5F5F5]">{blocks}</div>;
}
