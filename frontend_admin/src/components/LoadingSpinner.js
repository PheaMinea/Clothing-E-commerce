import React from 'react';

const LoadingSpinner = () => {
  return (
    <div className="admin-shell flex min-h-screen items-center justify-center text-slate-100">
      <div className="text-center">
        <div className="spinner mx-auto"></div>
        <p className="mt-4 text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">
          Loading console
        </p>
      </div>
    </div>
  );
};

export default LoadingSpinner;
