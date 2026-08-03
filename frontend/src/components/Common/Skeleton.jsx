import React from 'react';

/**
 * A reusable loading skeleton component.
 * 
 * @param {Object} props
 * @param {'text' | 'card' | 'circular' | 'block'} props.type - The shape of the skeleton
 * @param {string} props.className - Additional Tailwind classes for sizing (e.g. h-32 w-full)
 * @param {number} props.count - How many skeletons to render (default: 1)
 */
export default function Skeleton({ type = 'text', className = '', count = 1 }) {
  const baseClasses = 'animate-pulse bg-slate-800/50';

  const getTypeClasses = () => {
    switch (type) {
      case 'circular':
        return 'rounded-full';
      case 'card':
        return 'rounded-2xl h-48 w-full';
      case 'block':
        return 'rounded-xl h-full w-full';
      case 'text':
      default:
        return 'rounded h-4 w-full';
    }
  };

  const skeletons = Array(count).fill(0).map((_, i) => (
    <div 
      key={i} 
      className={`${baseClasses} ${getTypeClasses()} ${className}`}
      style={{ animationDelay: `${i * 150}ms` }}
    />
  ));

  return (
    <>
      {count === 1 ? skeletons[0] : (
        <div className="flex flex-col gap-3 w-full">
          {skeletons}
        </div>
      )}
    </>
  );
}
