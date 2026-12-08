type Variant = 'mark' | 'stacked' | 'horizontal'

const SRC: Record<Variant, string> = {
  mark: '/brand/mark-stacked.png',
  stacked: '/brand/logo-stacked.png',
  horizontal: '/brand/logo-horizontal.png',
}

export function BrandMark({
  variant = 'mark',
  className,
  alt = 'Feature Flooring',
}: {
  variant?: Variant
  className?: string
  alt?: string
}) {
  return (
    <img
      src={SRC[variant]}
      alt={alt}
      className={['brand-logo', `brand-logo-${variant}`, className].filter(Boolean).join(' ')}
      draggable={false}
    />
  )
}
