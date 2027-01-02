/** WDCR mark: a drop of water with a river running through it. */
export function Logo({ size = 44 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      role="img"
      aria-label="WDCR Action Hub"
    >
      <rect width="48" height="48" rx="15" fill="#057f7b" />
      <path
        d="M24 7c6.5 7.6 12 13.700 12 20.500a12 12 0 0 1-24 0C12 20.700 17.500 14.600 24 7Z"
        fill="#fff"
      />
      <path
        d="M12.300 25.500c4-3.400 7.800-3.400 11.700 0s7.700 3.400 11.700 0c.2.700.3 1.300.3 2a12 12 0 0 1-.6 3.700c-3.900 3-7.600 2.800-11.400-.5s-7.500-3.500-11.400-.500a12 12 0 0 1-.3-4.700Z"
        fill="#057f7b"
      />
      <circle cx="35.500" cy="12.500" r="4" fill="#ffd45e" />
    </svg>
  );
}
