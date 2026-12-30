import React from 'react';
import { Link } from 'react-router-dom';
import { FaArrowLeft } from 'react-icons/fa';
import { Icon, StatusBadge } from '../ui';

// "← Back to projects", then the page title and the project's status.
export default function PageHead({ isNew, stored, onBack }) {
  return (
    <>
      <Link
        to="/admin"
        onClick={onBack}
        className="-ml-2 mb-3 inline-flex h-9 items-center gap-2 rounded-full px-2 text-sm font-medium text-admin-muted hover:text-admin-accent focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-admin-accent max-md:h-11"
      >
        <Icon as={FaArrowLeft} size={12} />
        Back to projects
      </Link>
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <h1 id="editor-heading" className="text-xl font-bold text-teal-300">
          {isNew ? 'New project' : 'Edit project'}
        </h1>
        {stored && <StatusBadge project={stored} />}
      </div>
    </>
  );
}
