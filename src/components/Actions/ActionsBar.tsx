import { useFormStore } from '../../store/formStore';
import type { ActionButton } from '../../types/form';
import { Plus, X } from 'lucide-react';

interface ActionsBarProps {
  tabId: string;
  actions: ActionButton[];
}

const VARIANT_STYLES: Record<string, string> = {
  primary: 'bg-red-500 text-white hover:bg-red-600 border-red-500',
  secondary: 'bg-gray-700 text-white hover:bg-gray-800 border-gray-700',
  outline: 'bg-white text-red-500 border-red-400 hover:bg-red-50',
};

export function ActionsBar({ tabId, actions }: ActionsBarProps) {
  const { addAction, removeAction, updateAction } = useFormStore();

  return (
    <div className="flex items-center justify-center gap-3 py-6">
      {actions.map((action) => (
        <div key={action.id} className="group/action relative">
          <div
            className={`px-6 py-2.5 rounded border text-sm font-medium transition-colors cursor-default ${VARIANT_STYLES[action.variant]}`}
          >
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
        className="flex items-center gap-1.5 px-4 py-2.5 border border-dashed border-gray-300 rounded text-xs text-gray-400 hover:text-red-500 hover:border-red-300 transition-colors"
      >
        <Plus size={12} />
        Add Action
      </button>
    </div>
  );
}
