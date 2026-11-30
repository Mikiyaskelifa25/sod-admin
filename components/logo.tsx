import type { SVGProps } from "react";

type LogoProps = SVGProps<SVGSVGElement>;

const LEAF_PATH =
  "M13 49C13 29 29 13 51 13c0 22-16 38-36 38-1.3 0-2-.7-2-2Z";

export function LeafLogo({ className, ...props }: LogoProps) {
  return (
    <svg
      viewBox="0 0 64 64"
      aria-hidden="true"
      className={className}
      {...props}
    >
      <defs>
        <linearGradient
          id="leaf-logo-bg"
          x1="0"
          y1="0"
          x2="64"
          y2="64"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#3F8B52" />
          <stop offset="1" stopColor="#1C4527" />
        </linearGradient>
        <linearGradient
          id="leaf-logo-leaf"
          x1="13"
          y1="49"
          x2="51"
          y2="13"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#FFFFFF" />
          <stop offset="1" stopColor="#DFEDE0" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill="url(#leaf-logo-bg)" />
      <path d={LEAF_PATH} fill="url(#leaf-logo-leaf)" />
      <path
        d="M16.5 45.5 47 16.5"
        fill="none"
        stroke="#2C6B3F"
        strokeWidth={2.6}
        strokeLinecap="round"
      />
      <path
        d="m25 37 1.8-9M33 29.5 39 22.5"
        fill="none"
        stroke="#2C6B3F"
        strokeWidth={1.8}
        strokeLinecap="round"
        opacity={0.6}
      />
    </svg>
  );
}
