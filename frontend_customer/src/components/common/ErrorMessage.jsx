import React from 'react';
import { ExclamationTriangleIcon, ArrowPathIcon } from '@heroicons/react/24/outline';

const ErrorMessage = ({ message, onRetry }) => {
  return (
    <div
      className="flex flex-col items-start gap-4 rounded-3xl border border-red-200 bg-red-50/80 px-5 py-5 text-red-900 sm:flex-row sm:items-center sm:justify-between"
      role="alert"
    >
      <div className="flex items-start gap-3">
        <ExclamationTriangleIcon className="mt-0.5 h-5 w-5 shrink-0 text-red-600" aria-hidden="true" />
        <p className="text-sm font-medium leading-relaxed">{message}</p>
      </div>
      {onRetry && (
        <button type="button" onClick={onRetry} className="btn-secondary shrink-0 px-4 py-2 text-xs">
          <ArrowPathIcon className="h-4 w-4" aria-hidden="true" />
          Try again
        </button>
      )}
    </div>
  );
};

export default ErrorMessage;
