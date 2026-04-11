import { useFormStore } from '../../store/formStore';
import { X, Plus, Settings } from 'lucide-react';
import { useState } from 'react';

export function InfoBanner() {
  const { infoBanner, toggleInfoBanner, updateInfoBannerLine, addInfoBannerLine, removeInfoBannerLine } = useFormStore();
  const [editing, setEditing] = useState(false);

  if (!infoBanner.enabled) return null;

  return (
    <div
      className="group/banner relative rounded overflow-hidden"
      style={{ background: '#fff1f0', border: '1px solid #ffa39e' }}
    >
      {/* Controls — settings hover-only, X always visible */}
      <div className="absolute top-2 right-2 flex items-center gap-1 z-10">
        <button
          onClick={() => setEditing(!editing)}
          className="p-1 rounded hover:bg-red-100 opacity-0 group-hover/banner:opacity-100 transition-opacity"
          style={{ color: '#f5222d' }}
        >
          <Settings size={12} />
        </button>
        <button
          onClick={toggleInfoBanner}
          className="p-1 rounded hover:bg-red-100"
          style={{ color: '#f5222d' }}
          title="Hide info banner"
        >
          <X size={14} />
        </button>
      </div>

      <div className="px-5 py-4 pr-14">
        <ul className="space-y-1.5">
          {infoBanner.lines.map((line, index) => (
            <li key={index} className="flex items-start gap-2 text-sm" style={{ color: '#595959' }}>
              {/* GEL ✦ bullet */}
              <span style={{ color: '#f5222d', fontSize: 14, marginTop: 1, flexShrink: 0, lineHeight: 1 }}>✦</span>
              {editing ? (
                <div className="flex-1 flex items-center gap-1">
                  <input
                    value={line}
                    onChange={(e) => updateInfoBannerLine(index, e.target.value)}
                    className="flex-1 bg-transparent border-b border-dashed outline-none text-sm"
                    style={{ borderColor: '#ffa39e', color: '#595959' }}
                  />
                  <button
                    onClick={() => removeInfoBannerLine(index)}
                    className="p-0.5 rounded"
                    style={{ color: '#ffa39e' }}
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
            className="mt-2 flex items-center gap-1 text-xs ml-5"
            style={{ color: '#f5222d' }}
          >
            <Plus size={10} />
            Add line
          </button>
        )}
      </div>
    </div>
  );
}
