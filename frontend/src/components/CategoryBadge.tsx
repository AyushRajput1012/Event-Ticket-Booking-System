import clsx from 'clsx';
import { CATEGORY_META } from '../lib/categories';
import type { Category } from '../types';

export function CategoryBadge({ category, className }: { category: Category; className?: string }) {
  const { label, icon: Icon, tint } = CATEGORY_META[category];
  return (
    <span className={clsx('inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold', tint, className)}>
      <Icon className="size-3.5" aria-hidden />
      {label}
    </span>
  );
}
