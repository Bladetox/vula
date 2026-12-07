type IconProps = { size?: number }

const base = (size: number) => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.7,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
})

export const ArrowUpRight = ({ size = 16 }: IconProps) => (
  <svg {...base(size)}><path d="M7 17 17 7M8 7h9v9" /></svg>
)
export const Home = ({ size = 16 }: IconProps) => (
  <svg {...base(size)}><path d="M4 10.5 12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1z" /></svg>
)
export const Target = ({ size = 16 }: IconProps) => (
  <svg {...base(size)}><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="4" /><circle cx="12" cy="12" r="0.8" fill="currentColor" /></svg>
)
export const Eye = ({ size = 16 }: IconProps) => (
  <svg {...base(size)}><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" /><circle cx="12" cy="12" r="3" /></svg>
)
export const Pointer = ({ size = 16 }: IconProps) => (
  <svg {...base(size)}><path d="m5 3 14 7-6 2-2 6z" /></svg>
)
export const External = ({ size = 16 }: IconProps) => (
  <svg {...base(size)}><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" /></svg>
)
export const LogOut = ({ size = 16 }: IconProps) => (
  <svg {...base(size)}><path d="M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4M10 16l4-4-4-4M14 12H4" /></svg>
)
export const Inbox = ({ size = 16 }: IconProps) => (
  <svg {...base(size)}><path d="M3 13h5l1.5 3h5L16 13h5M5.5 5h13L21 13v6a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-6z" /></svg>
)
export const Monitor = ({ size = 16 }: IconProps) => (
  <svg {...base(size)}><rect x="3" y="4" width="18" height="12" rx="2" /><path d="M8 20h8M12 16v4" /></svg>
)
export const Phone = ({ size = 16 }: IconProps) => (
  <svg {...base(size)}><rect x="7" y="2.5" width="10" height="19" rx="2.5" /><path d="M11 18.5h2" /></svg>
)
export const Tablet = ({ size = 16 }: IconProps) => (
  <svg {...base(size)}><rect x="4.5" y="2.5" width="15" height="19" rx="2.5" /><path d="M11 18.5h2" /></svg>
)
export const Door = ({ size = 16 }: IconProps) => (
  <svg {...base(size)}><path d="M5 21V4a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v17M3 21h18M14.5 12.5v.01" /></svg>
)
export const Leaf = ({ size = 16 }: IconProps) => (
  <svg {...base(size)}><path d="M5 19c0-8 5-13 15-14-1 10-6 15-14 15M5 19l7-7" /></svg>
)

export function DeviceIcon({ device, size = 16 }: { device: string; size?: number }) {
  if (device === 'mobile') return <Phone size={size} />
  if (device === 'tablet') return <Tablet size={size} />
  return <Monitor size={size} />
}
