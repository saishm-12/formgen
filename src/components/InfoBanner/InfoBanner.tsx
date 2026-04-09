import { useFormStore } from '../../store/formStore';
import { X, Plus, Sparkles, Settings } from 'lucide-react';
import { useState } from 'react';

export function InfoBanner() {
  const { infoBanner, toggleInfoBanner, updateInfoBannerLine, addInfoBannerLine, removeInfoBannerLine } = useFormStore();
  const [editing, setEditing] = useState(false);

  if (!infoBanner.enabled) return null;

  return (
    <div className="bg-white rounded-lg border border-gray-200 shadow-sm overflow-hidden group/banner relative">
      {/* Controls */}
      <div className="absolute top-2 right-2 flex items-center gap-1 opacity-0 group-hover/banner:opacity-100 transition-opacity z-10">
        <button
          onClick={() => setEditing(!editing)}
          className="p-1 rounded hover:bg-gray-100 text-gray-400 hover:text-gray-600"
        >
          <Settings size={12} />
        </button>
        <button
          onClick={toggleInfoBanner}
          className="p-1 rounded hover:bg-gray-100 text-gray-400 hover:text-red-500"
          title="Hide info banner"
        >
          <X size={12} />
        </button>
      </div>

      <div className="px-5 py-4">
        <ul className="space-y-1.5">
          {infoBanner.lines.map((line, index) => (
            <li key={index} className="flex items-start gap-2 text-sm text-gray-600">
              <Sparkles size={12} className="text-gray-400 mt-1 shrink-0" />
              {editing ? (
                <div className="flex-1 flex items-center gap-1">
                  <input
                    value={line}
                    onChange={(e) => updateInfoBannerLine(index, e.target.value)}
                    className="flex-1 bg-transparent border-b border-dashed border-gray-300 outline-none text-sm"
                  />
                  <button
                    onClick={() => removeInfoBannerLine(index)}
                    className="p-0.5 rounded hover:bg-red-50 text-gray-300 hover:text-red-500"
                  >
                    <X size={10} />
                  </button>
                </div>
              ) : (
                <span>{line}</span>
              )}
            </li>
          ))}
        </ul>
        {editing && (
          <button
            onClick={addInfoBannerLine}
            className="mt-2 flex items-center gap-1 text-xs text-gray-400 hover:text-blue-500 ml-5"
          >
            <Plus size={10} />
            Add line
          </button>
        )}
      </div>
    </div>
  );
}
