
import React from 'react';

interface TabButtonProps {
  label: string;
  icon: React.ReactNode;
  isActive: boolean;
  onClick: () => void;
}

const TabButton: React.FC<TabButtonProps> = ({ label, icon, isActive, onClick }) => {
  const baseClasses = 'w-full flex items-center p-3 rounded-lg transition-colors duration-200';
  const activeClasses = 'bg-brand-primary text-white shadow-lg';
  const inactiveClasses = 'text-dark-text-secondary hover:bg-dark-border hover:text-white';

  return (
    <button onClick={onClick} className={`${baseClasses} ${isActive ? activeClasses : inactiveClasses}`}>
      {icon}
      <span className="hidden lg:inline ml-4 font-semibold">{label}</span>
    </button>
  );
};

export default TabButton;
