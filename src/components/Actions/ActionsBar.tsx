import React, { useState } from 'react';
import { useFormStore } from '../../store/formStore';
import type { ActionButton } from '../../types/form';
import { Plus, X, Zap } from 'lucide-react';
import { ConditionalLogicEditor } from '../PropertyPanel/ConditionalLogicEditor';

interface ActionsBarProps {
  tabId: string;
  actions: ActionButton[];
}

const VARIANT_INLINE: Record<string, React.CSSProperties> = {
  primary: {
    background: 'linear-gradient(108deg, #ff4d4f -1.95%, #e23739 102.59%)',
    color: '#fff', border: 'none', borderRadius: 30, padding: '6px 24px',
    fontSize: 13, fontWeight: 600, cursor: 'default', minWidth: 80,
  },
  secondary: {
    background: '#595959',
    color: '#fff', border: 'none', borderRadius: 30, padding: '6px 24px',
    fontSize: 13, fontWeight: 600, cursor: 'default', minWidth: 80,
  },
  outline: {
    background: '#fff',
    color: '#f5222d', border: '1px solid #f5222d', borderRadius: 30, padding: '6px 24px',
    fontSize: 13, fontWeight: 600, cursor: 'default', minWidth: 80,
  },
};

export function ActionsBar({ tabId, actions }: ActionsBarProps) {
  const { addAction, removeAction, updateAction } = useFormStore();
  const [rulesOpenId, setRulesOpenId] = useState<string | null>(null);

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center justify-end gap-3 py-6">
        {actions.map((action) => (
          <div key={action.id} className="group/action relative">
            <div style={VARIANT_INLINE[action.variant] ?? VARIANT_INLINE.outline}>
              <input
                type="text"
                value={action.label}
                onChange={(e) => updateAction(tabId, action.id, { label: e.target.value })}
                className="bg-transparent border-none outline-none text-center w-auto min-w-[60px] cursor-text text-inherit"
                style={{ width: `${Math.max(action.label.length * 8, 60)}px` }}
              />
            </div>
            {/* Quick controls */}
            <div className="absolute -top-3 left-1/2 -translate-x-1/2 flex gap-0.5 opacity-0 group-hover/action:opacity-100 transition-opacity z-10">
              <select
                value={action.variant}
                onChange={(e) => updateAction(tabId, action.id, { variant: e.target.value as ActionButton['variant'] })}
                className="text-[10px] px-1 py-0.5 border border-gray-200 rounded bg-white text-gray-500 cursor-pointer shadow-sm"
              >
                <option value="primary">Primary</option>
                <option value="secondary">Secondary</option>
                <option value="outline">Outline</option>
              </select>
              <button
                onClick={() => setRulesOpenId(rulesOpenId === action.id ? null : action.id)}
                className={`p-0.5 border rounded shadow-sm transition-colors ${rulesOpenId === action.id
                    ? 'bg-purple-100 border-purple-300 text-purple-600'
                    : 'bg-white border-gray-200 text-gray-400 hover:text-purple-600 hover:border-purple-300'
                  }`}
                title="Button visibility rules"
              >
                <Zap size={10} />
              </button>
              <button
                onClick={() => removeAction(tabId, action.id)}
                className="p-0.5 bg-white border border-gray-200 rounded text-gray-400 hover:text-red-500 hover:border-red-300 shadow-sm"
              >
                <X size={10} />
              </button>
            </div>
          </div>
        ))}

        <button
          onClick={() => addAction(tabId, { label: 'Button', type: 'button', variant: 'outline' })}
          className="flex items-center gap-1.5 px-4 py-2.5 border border-dashed border-gray-300 text-xs text-gray-400 hover:text-red-500 hover:border-red-300 transition-colors"
          style={{ borderRadius: 30 }}
        >
          <Plus size={12} />
          Add Action
        </button>
      </div>

      {/* Inline rules editor for the active action */}
      {rulesOpenId && actions.some((a) => a.id === rulesOpenId) && (
        <div className="mx-4 mb-4 p-3 border border-purple-200 rounded-lg bg-purple-50/30">
          <div className="text-[10px] font-semibold text-purple-600 uppercase mb-2">
            Visibility rules — {actions.find((a) => a.id === rulesOpenId)?.label}
          </div>
          <ConditionalLogicEditor tabId={tabId} targetType="action" targetId={rulesOpenId} />
        </div>
      )}
    </div>
  );
}
