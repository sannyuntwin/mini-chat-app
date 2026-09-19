export default function Logo({ size = 64 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" role="img" aria-label="MyanChat logo">
      <defs>
        <linearGradient id="logo-gradient" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#3d8bff" />
          <stop offset="1" stopColor="#1650e0" />
        </linearGradient>
      </defs>
      <rect width="100" height="100" rx="24" fill="url(#logo-gradient)" />
      <path
        d="M50 25c-16.600 0-30 10.500-30 23.500 0 7.400 3.800 14 10.200 18.400L27 79l14.600-8c2.700.6 5.500.9 8.400.9 16.600 0 30-10.500 30-23.400S66.600 25 50 25z"
        fill="#fff"
      />
      <circle cx="37" cy="48" r="5" fill="#2563eb" />
      <circle cx="50" cy="48" r="5" fill="#2563eb" />
      <circle cx="63" cy="48" r="5" fill="#2563eb" />
    </svg>
  )
}
