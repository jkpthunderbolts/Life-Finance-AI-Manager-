
import React from 'react';

interface TabButtonProps {
  label: string;
  icon: React.ReactNode;
  isActive: boolean;
  onClick: () => void;
}

const TabButton: React.FC<TabButtonProps> = ({ label, icon, isActive, onClick }) => {
  return (
    <button 
      onClick={onClick} 
      className={`
        group w-full flex items-center p-3 xl:p-4 rounded-xl transition-all duration-200 font-medium
        ${isActive 
          ? 'bg-brand-primary/90 text-white shadow-lg shadow-brand-primary/20 scale-[1.02]' 
          : 'text-dark-text-secondary hover:bg-dark-border/50 hover:text-white hover:scale-[1.01]'
        }
      `}
    >
      <div className={`
        transition-all duration-200 flex-shrink-0
        ${isActive ? 'scale-110 text-white' : 'group-hover:scale-105'}
      `}>
        {icon}
      </div>
      <span className={`
        ml-3 xl:ml-4 font-semibold truncate transition-all duration-200
        ${isActive ? 'text-white' : 'text-dark-text-secondary group-hover:text-white'}
      `}>
        {label}
      </span>
      
      {/* Active indicator */}
      {isActive && (
        <div className="ml-auto w-2 h-2 bg-white rounded-full opacity-90"></div>
      )}
    </button>
  );
};

export default TabButton;