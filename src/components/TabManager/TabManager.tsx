import { useState, useRef, useEffect } from 'react';
import { useFormStore } from '../../store/formStore';
import { Plus, X } from 'lucide-react';

export function TabManager() {
  const { tabs, activeTabId, addTab, removeTab, renameTab, setActiveTab } = useFormStore();
  const [editingTabId, setEditingTabId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editingTabId && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [editingTabId]);

  const handleDoubleClick = (tabId: string, currentName: string) => {
    setEditingTabId(tabId);
    setEditValue(currentName);
  };

  const handleRenameSubmit = (tabId: string) => {
    if (editValue.trim()) {
      renameTab(tabId, editValue.trim());
    }
    setEditingTabId(null);
  };

  return (
    <div className="flex items-end gap-0 bg-white px-6 pt-2">
      {tabs.map((tab, index) => {
        const isActive = activeTabId === tab.id;
        return (
          <div
            key={tab.id}
            className="relative group flex items-center"
          >
            {index > 0 && (
              <span className="text-gray-300 mx-0 select-none">|</span>
            )}
            <button
              className={`relative px-4 py-2.5 text-sm font-medium transition-colors ${
                isActive
                  ? 'text-red-600'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
              onClick={() => setActiveTab(tab.id)}
              onDoubleClick={() => handleDoubleClick(tab.id, tab.name)}
            >
              {editingTabId === tab.id ? (
                <input
                  ref={inputRef}
                  className="bg-transparent border-none outline-none text-sm font-medium w-full min-w-[60px] text-center"
                  value={editValue}
                  onChange={(e) => setEditValue(e.target.value)}
                  onBlur={() => handleRenameSubmit(tab.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleRenameSubmit(tab.id);
                    if (e.key === 'Escape') setEditingTabId(null);
                  }}
                  onClick={(e) => e.stopPropagation()}
                />
              ) : (
                <span>{tab.name}</span>
              )}
              {/* Active underline */}
              {isActive && (
                <div className="absolute bottom-0 left-2 right-2 h-0.5 bg-red-500 rounded-t" />
              )}
            </button>
            {tabs.length > 1 && (
              <button
                className="opacity-0 group-hover:opacity-100 transition-opacity p-0.5 rounded hover:bg-gray-100 text-gray-400 hover:text-red-500 absolute -top-1 -right-1 z-10"
                onClick={(e) => {
                  e.stopPropagation();
                  removeTab(tab.id);
                }}
              >
                <X size={10} />
              </button>
            )}
          </div>
        );
      })}
      <button
        className="flex items-center gap-1 px-3 py-2 text-xs text-gray-400 hover:text-red-600 transition-colors rounded ml-1"
        onClick={() => addTab()}
      >
        <Plus size={12} />
        Add Tab
      </button>
    </div>
  );
}
