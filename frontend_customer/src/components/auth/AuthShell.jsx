import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeftIcon, SparklesIcon } from '@heroicons/react/24/outline';

const AuthShell = ({ eyebrow, title, description, image, children }) => {
  return (
    <div className="bg-canvas pb-8 pt-7 md:pt-10">
      <div className="container-custom">
        <div className="mx-auto grid max-w-[1180px] overflow-hidden rounded-[2.5rem] border border-black/[0.06] bg-surface shadow-card lg:min-h-[700px] lg:grid-cols-[0.94fr_1.06fr]">
          {/* Editorial panel */}
          <div className="relative hidden overflow-hidden bg-ink lg:block">
            <img
              src={image}
              alt=""
              className="absolute inset-0 h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/55 to-ink/15" />

            <div className="relative flex h-full flex-col justify-between p-9 text-[#FFFFFF] xl:p-11">
              <Link to="/" className="group inline-flex w-fit items-center" aria-label="E-Commerce home">
                <img src="/ecommerce-logo.png" alt="E-Commerce" className="h-[76px] w-[76px] object-contain" />
              </Link>

              <div>
                <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[9px] font-bold uppercase tracking-[0.2em] backdrop-blur">
                  <SparklesIcon className="h-3.5 w-3.5" aria-hidden="true" />
                  The E-Commerce wardrobe
                </span>
                <p className="mt-5 max-w-sm font-display text-3xl font-medium leading-[1.12] xl:text-4xl">
                  Fewer, better things — chosen to be kept.
                </p>
                <p className="mt-4 text-[10px] font-semibold uppercase tracking-[0.2em] text-white/45">
                  Quiet style · Considered living
                </p>
              </div>
            </div>
          </div>

          {/* Form panel */}
          <div className="flex items-center px-5 py-10 sm:px-10 lg:px-12 xl:px-16">
            <div className="mx-auto w-full max-w-md">
              <Link
                to="/"
                className="mb-8 inline-flex items-center gap-2 text-xs font-semibold text-gray-500 transition-colors hover:text-ink lg:hidden"
              >
                <ArrowLeftIcon className="h-4 w-4" aria-hidden="true" />
                Back to E-Commerce
              </Link>

              <p className="eyebrow">{eyebrow}</p>
              <h1 className="mt-3 text-balance font-display text-4xl font-semibold leading-[1.02] text-ink sm:text-5xl">
                {title}
              </h1>
              {description && (
                <p className="mt-4 text-sm leading-7 text-gray-600">{description}</p>
              )}

              <div className="mt-8">{children}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AuthShell;
