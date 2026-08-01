import React from 'react';
import { Terminal as TerminalIcon, Copy, Check } from 'lucide-react';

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
    <div
      className="rounded-xl overflow-hidden font-mono text-xs shadow-2xl"
      style={{ border: '1px solid #1f2937', background: '#0a0e14' }}
    >
      {/* Terminal Header */}
      <div
        className="px-4 py-2.5 flex items-center justify-between"
        style={{ background: '#11161f', borderBottom: '1px solid #1f2937' }}
      >
        <div className="flex items-center gap-2">
          <div className="flex gap-1.5">
            <div className="w-3 h-3 rounded-full bg-cyber-red/80"></div>
            <div className="w-3 h-3 rounded-full bg-cyber-amber/80"></div>
            <div className="w-3 h-3 rounded-full" style={{ background: '#7dd33b' }}></div>
          </div>
          <span className="text-slate-400 font-sans font-medium text-xs ml-2 flex items-center gap-1.5">
            <TerminalIcon className="w-3.5 h-3.5" style={{ color: '#7dd33b' }} />
            {title}
          </span>
        </div>

        <button
          onClick={handleCopy}
          className="text-slate-400 hover:text-slate-200 transition-colors flex items-center gap-1 text-xs"
        >
          {copied ? (
            <Check className="w-3.5 h-3.5" style={{ color: '#7dd33b' }} />
          ) : (
            <Copy className="w-3.5 h-3.5" />
          )}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>

      {/* Terminal Content */}
      <div className="p-4 max-h-96 overflow-y-auto space-y-2 text-slate-300 leading-relaxed select-text">
        {command && (
          <div
            className="flex items-center gap-2 pb-2"
            style={{ color: '#7dd33b', borderBottom: '1px solid #1f2937' }}
          >
            <span className="text-slate-500">$</span>
            <span>{command}</span>
          </div>
        )}

        {loading ? (
          <div className="flex items-center gap-3 py-4" style={{ color: '#7dd33b' }}>
            <span className="animate-spin text-lg">⚙</span>
            <span>Executing tool against target...</span>
          </div>
        ) : (
          <pre className="whitespace-pre-wrap font-mono">{output || 'No console output.'}</pre>
        )}
      </div>
    </div>
  );
};
