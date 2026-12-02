import React from 'react';

export const CatBrandMark: React.FC<{ className?: string }> = ({ className = 'w-7 h-7' }) => (
  <svg
    viewBox="0 0 40 40"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
    className={className}
  >
    <path
      d="M7 11L13.5 15.5C15.4 14.5 17.6 14 20 14C22.4 14 24.6 14.5 26.5 15.5L33 11V24.5C33 30.8 27.2 35 20 35C12.8 35 7 30.8 7 24.5V11Z"
      fill="#FFFFFF"
      stroke="#0F172A"
      strokeWidth="2.4"
      strokeLinejoin="round"
    />
    {/* Signature navy right-ear patch */}
    <path
      d="M21 14.1C23 14.2 24.9 14.7 26.5 15.5L33 11V21.5C29.6 22.3 25.5 20.6 23.4 17.8C22.3 16.4 21.5 15.1 21 14.1Z"
      fill="#253248"
    />
    {/* Mint collar / speech swirl */}
    <circle cx="20" cy="24.5" r="5.5" fill="#6ED3A7" />
    <circle cx="15" cy="21" r="1.5" fill="#0F172A" />
    <circle cx="25" cy="21" r="1.5" fill="#0F172A" />
    <path
      d="M18.2 24.2L20 25.6L21.8 24.2"
      stroke="#0F172A"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);
