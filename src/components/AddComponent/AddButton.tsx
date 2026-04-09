import { Plus } from 'lucide-react';

interface AddButtonProps {
  onClick: () => void;
  label?: string;
  variant?: 'inline' | 'between' | 'empty';
}

export function AddButton({ onClick, label = 'Add', variant = 'inline' }: AddButtonProps) {
  if (variant === 'empty') {
    return (
      <button
        onClick={onClick}
        className="w-full py-10 border-2 border-dashed border-gray-200 rounded-lg hover:border-red-300 hover:bg-red-50/30 transition-all group flex flex-col items-center justify-center gap-2"
      >
        <div className="p-2 rounded-full bg-gray-100 group-hover:bg-red-100 transition-colors">
          <Plus size={18} className="text-gray-400 group-hover:text-red-500" />
        </div>
        <span className="text-xs text-gray-400 group-hover:text-red-500 font-medium">{label}</span>
      </button>
    );
  }

  if (variant === 'between') {
    return (
      <div className="relative group/add py-1.5">
        <div className="absolute inset-x-0 top-1/2 h-px bg-transparent group-hover/add:bg-red-200 transition-colors" />
        <div className="relative flex justify-center">
          <button
            onClick={onClick}
            className="opacity-0 group-hover/add:opacity-100 transition-all duration-200 flex items-center gap-1 px-3 py-1 bg-white border border-red-200 text-red-500 rounded-full text-[11px] font-medium hover:bg-red-50 shadow-sm"
          >
            <Plus size={11} />
            {label}
          </button>
        </div>
      </div>
    );
  }

  // inline variant
  return (
    <button
      onClick={onClick}
      className="opacity-0 group-hover:opacity-100 transition-all duration-200 flex items-center gap-1 px-2 py-0.5 bg-white border border-gray-200 text-gray-500 rounded text-[11px] font-medium hover:border-red-300 hover:text-red-500 shadow-sm"
    >
      <Plus size={11} />
      {label}
    </button>
  );
}
