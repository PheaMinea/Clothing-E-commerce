import React from 'react';

const LoadingSpinner = () => {
  return (
    <div className="flex items-center justify-center" role="status" aria-live="polite">
      <span className="h-10 w-10 animate-spin rounded-full border-2 border-gray-200 border-t-primary-600" />
      <span className="sr-only">Loading</span>
    </div>
  );
};

export default LoadingSpinner;
