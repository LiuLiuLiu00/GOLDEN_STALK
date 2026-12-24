import React from 'react';
import { cn } from '@/lib/utils';
import { tr } from '@/lib/admin-i18n';

interface DemoTagProps {
  className?: string;
}

const DemoTag: React.FC<DemoTagProps> = ({ className }) => {
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center rounded-sm border border-wheat-deep/35 bg-wheat/20 px-1.5 py-0.5 text-[10px] font-medium leading-none text-wheat-deep',
        className,
      )}
    >
      {tr('示例')}
    </span>
  );
};

export default DemoTag;
