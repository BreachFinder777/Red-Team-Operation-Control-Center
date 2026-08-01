import React from 'react';
import { Terminal as TerminalIcon, Copy, Check } from 'lucide-react';
import { colors } from '../theme';

interface TerminalProps {
  title?: string;
  output: string;
  command?: string;
  loading?: boolean;
}

export const Terminal: React.FC<TerminalProps> = ({
  title = 'Command Output',
  output,
  command,
  loading = false,
}) => {
  const [copied, setCopied] = React.useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(output);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="overflow-hidden font-mono text-xs border border-edge">
      {/* Terminal Header */}
      <div
        className="px-4 h-10 flex items-center justify-between border-b border-edge"
        style={{ background: colors.panel }}
      >
        <span className="flex items-center gap-2 text-[11px] font-medium" style={{ color: colors.paper }}>
          <TerminalIcon className="w-3.5 h-3.5" style={{ color: colors.signal }} />
          {title}
        </span>

        <button
          onClick={handleCopy}
          disabled={!output}
          className="btn btn-ghost !h-7 !px-2 text-[11px] font-mono"
        >
          {copied ? (
            <Check className="w-3.5 h-3.5" style={{ color: colors.signal }} />
          ) : (
            <Copy className="w-3.5 h-3.5" />
          )}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>

      {/* Terminal Content */}
      <div className="p-4 max-h-96 overflow-y-auto space-y-2 leading-relaxed select-text" style={{ background: colors.ink, color: colors.paper }}>
        {command && (
          <div className="flex items-center gap-2 pb-2 border-b border-edge">
            <span className="text-mute">$</span>
            <span style={{ color: colors.signal }}>{command}</span>
          </div>
        )}

        {loading ? (
          <div className="flex items-center gap-3 py-4" style={{ color: colors.signal }}>
            <span className="spinner" />
            <span>Executing tool against target…</span>
          </div>
        ) : (
          <pre className="whitespace-pre-wrap font-mono" style={{ color: colors.paper }}>{output || 'No console output.'}</pre>
        )}
      </div>
    </div>
  );
};
