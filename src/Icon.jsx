import React from "react";

export default function Icon({ name = "sparkles", size = 22, ...props }) {
  const paths = {
    dice: (
      <>
        <path d="m12 2 9 5.5v10L12 23l-9-5.5v-10Z" />
        <path d="m12 2-5 10 5 11 5-11ZM3 7.5 17 12l4 5.5M21 7.5 7 12l-4 5.5m4-5.5h10" />
      </>
    ),
    swords: (
      <>
        <path d="m4 3 3 1 12 14m-4 3 6-6M20 3l-3 1-4 5M4 21l5-5m-6-1 6 6M4 3l1 5 10 10m5-15-1 5-3 3" />
      </>
    ),
    axe: (
      <>
        <path d="m5 21 10-14m-4-4c3-2 7-1 9 2l-5 7c-2-3-5-4-8-3Z" />
        <path d="m4 19 3 2" />
      </>
    ),
    shield: (
      <>
        <path d="m12 3 8 3v6c0 5-8 9-8 9S4 17 4 12V6Z" />
        <path d="M12 7v10M8 11h8" />
      </>
    ),
    bow: (
      <>
        <path d="M5 3c16 1 16 17 0 18L15 11ZM3 14 20 3m-5 0h5v5" />
      </>
    ),
    dagger: (
      <>
        <path d="m19 3 2 1-8 12-4-3Zm-8 12-5 6M5 13l10 7M4 19l3 3" />
      </>
    ),
    music: (
      <>
        <path d="M9 17V5l11-2v12M9 9l11-2" />
        <ellipse cx="6" cy="18" rx="3" ry="2.5" />
        <ellipse cx="17" cy="16" rx="3" ry="2.5" />
      </>
    ),
    sun: (
      <>
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" />
      </>
    ),
    leaf: (
      <>
        <path d="M20 3C7 2 2 8 5 15c3 7 15 3 15-12Z" />
        <path d="m3 22 13-14M8 16l1-6m3 2h5" />
      </>
    ),
    flame: (
      <path d="M13 2c1 7-4 7-3 12 2-1 3-3 3-5 6 4 8 7 5 11-3 4-11 3-13-1C1 12 8 10 6 6c3 1 3 3 3 3s4-3 4-7Z" />
    ),
    book: (
      <>
        <path d="M12 6C9 3 5 3 2 4v15c4-1 7 0 10 2 3-2 6-3 10-2V4c-3-1-7-1-10 2Zm0 0v15" />
        <path d="M5 8c2 0 3 .5 4 1m-4 3c2 0 3 .5 4 1m6-4c1-.5 2-1 4-1m-4 5c1-.5 2-1 4-1" />
      </>
    ),
    mountain: (
      <>
        <path d="m2 20 7-15 5 8 3-5 5 12ZM6 11l3 2 3-3" />
      </>
    ),
    clover: (
      <>
        <path d="M12 12C1 12 3 2 8 4c2-5 8-1 4 8Zm0 0c0-11 10-9 8-4 5 2 1 8-8 4Zm0 0c11 0 9 10 4 8-2 5-8 1-4-8Z" />
        <path d="m12 12-8 9" />
      </>
    ),
    sparkles: (
      <>
        <path d="m13 3 2.5 6.5L22 12l-6.5 2.5L13 21l-2.5-6.5L4 12l6.5-2.5ZM4 2v5M1.5 4.5h5M4 18v4m-2-2h4" />
      </>
    ),
    edit: <><path d="m16 3 5 5-12 12-6 1 1-6Z" /><path d="m14 5 5 5" /></>,
    close: <path d="m6 6 12 12M6 18 18 6" />,
    check: <path d="m5 12 4 4L19 6" />,
    plus: <path d="M12 5v14M5 12h14" />,
    minus: <path d="M5 12h14" />,
    print: (
      <>
        <path d="M6 9V3h12v6M6 17H3V9h18v8h-3M6 14h12v8H6Z" />
        <path d="M17 11h1" />
      </>
    ),
    download: (
      <>
        <path d="M12 3v12m-4-4 4 4 4-4M4 16v5h16v-5" />
      </>
    ),
    reset: (
      <>
        <path d="M4 10a8 8 0 1 1 0 6M4 4v6h6" />
      </>
    ),
    heart: <path d="M12 21 3.5 13C-3 6 7 0 12 7c5-7 15-1 8.5 6Z" />,
    info: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 11v6m0-10v.5" />
      </>
    ),
    chevron: <path d="m7 10 5 5 5-5" />,
  };
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {paths[name] || paths.sparkles}
    </svg>
  );
}

