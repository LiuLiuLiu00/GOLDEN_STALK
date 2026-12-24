import React from 'react';
import { Languages } from 'lucide-react';
import { setAdminLang, useAdminLang, type AdminLang } from '@/lib/admin-i18n';
import { cn } from '@/lib/utils';

interface AdminLangToggleProps {
  className?: string;
  compact?: boolean;
}

const OPTIONS: Array<{ value: AdminLang; label: string }> = [
  { value: 'zh', label: '中' },
  { value: 'en', label: 'EN' },
];

const AdminLangToggle: React.FC<AdminLangToggleProps> = ({ className, compact }) => {
  const lang = useAdminLang();

  return (
    <div
      className={cn(
        'inline-flex items-center gap-1 rounded-full border border-sidebar-border/70 bg-sidebar-accent/40 p-0.5 text-[11px]',
        className,
      )}
      role="group"
      aria-label="Language"
    >
      {!compact ? <Languages className="ml-1.5 size-3 text-sidebar-foreground/60" /> : null}
      {OPTIONS.map((option) => (
        <button
          key={option.value}
          type="button"
          onClick={() => {
            if (option.value === lang) return;
            setAdminLang(option.value);
            window.location.reload();
          }}
          aria-pressed={lang === option.value}
          className={cn(
            'rounded-full px-2 py-0.5 leading-4 transition-colors',
            lang === option.value
              ? 'bg-wheat/25 font-medium text-wheat'
              : 'text-sidebar-foreground/65 hover:text-sidebar-foreground',
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
};

export default AdminLangToggle;
