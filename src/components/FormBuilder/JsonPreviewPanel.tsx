import { useState } from 'react';
import { useFormStore } from '../../store/formStore';
import { generateFormJSON, generateReactCode } from '../../utils/generateFormJSON';
import { FormRenderer } from '../../renderer/FormRenderer';
import { Copy, Check, FileJson, FileCode, Eye } from 'lucide-react';

type ViewMode = 'json' | 'react' | 'preview';

export function JsonPreviewPanel() {
  const state = useFormStore();
  const [viewMode, setViewMode] = useState<ViewMode>('json');
  const [copied, setCopied] = useState(false);

  const formState = {
    formName: state.formName,
    serviceId: state.serviceId,
    tabs: state.tabs,
    activeTabId: state.activeTabId,
    applicantCard: state.applicantCard,
    infoBanner: state.infoBanner,
    globalRules: state.globalRules,
  };

  const jsonOutput = JSON.stringify(generateFormJSON(formState), null, 2);
  const reactOutput = generateReactCode(formState);
  const currentOutput = viewMode === 'json' ? jsonOutput : viewMode === 'react' ? reactOutput : '';

  const handleCopy = async () => {
    await navigator.clipboard.writeText(currentOutput);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="w-[520px] border-l border-gray-200 bg-gray-950 flex flex-col shrink-0">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-800">
        <div className="flex items-center gap-1 bg-gray-900 rounded-lg p-0.5">
          <button
            onClick={() => setViewMode('json')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${viewMode === 'json' ? 'bg-red-500 text-white' : 'text-gray-400 hover:text-gray-200'
              }`}
          >
            <FileJson size={13} />
            JSON
          </button>
          <button
            onClick={() => setViewMode('react')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${viewMode === 'react' ? 'bg-red-500 text-white' : 'text-gray-400 hover:text-gray-200'
              }`}
          >
            <FileCode size={13} />
            GEL React
          </button>
          <button
            onClick={() => setViewMode('preview')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${viewMode === 'preview' ? 'bg-red-500 text-white' : 'text-gray-400 hover:text-gray-200'
              }`}
          >
            <Eye size={13} />
            Preview
          </button>
        </div>
        {viewMode !== 'preview' && (
          <button
            onClick={handleCopy}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-gray-400 hover:text-white hover:bg-gray-800 transition-colors"
          >
            {copied ? <Check size={13} className="text-green-400" /> : <Copy size={13} />}
            {copied ? 'Copied!' : 'Copy'}
          </button>
        )}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto">
        {viewMode === 'preview' ? (
          <div className="p-4 bg-gray-50 min-h-full">
            <FormRenderer
              tabs={formState.tabs}
              formName={formState.formName}
              infoBanner={formState.infoBanner}
              applicantCard={formState.applicantCard}
            />
          </div>
        ) : (
          <div className="p-4">
            <pre className="text-[11px] text-gray-300 font-mono leading-relaxed whitespace-pre-wrap break-words">
              {currentOutput}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
}
