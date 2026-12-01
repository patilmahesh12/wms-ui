import React from 'react';
import { Link } from 'react-router-dom';

export const NotFoundPage: React.FC = () => {
  return (
    <div className="py-10">
      <div className="panel max-w-lg p-6">
        <h2 className="text-[20px] font-semibold text-[var(--text-primary)]">
          Page Not Found
        </h2>
        <p className="mt-2 text-[16px] text-[var(--text-secondary)]">
          The requested path does not exist or has moved.
        </p>
        <div className="mt-5">
          <Link to="/map" className="btn-base btn-primary">
            Return to warehouse map
          </Link>
        </div>
      </div>
    </div>
  );
};
