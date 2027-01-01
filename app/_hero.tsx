type HeroImage = {
  thumbnail_url: string | null
  original_url: string | null
  name: string | null
}

export function Hero({
  image,
  photoCount,
}: {
  image: HeroImage | null
  photoCount: number
}) {
  // Performance: prefer the thumbnail (already small) over the full original. Only the
  // page.tsx selection logic decides WHICH image; this just resolves its display asset.
  const src = image?.thumbnail_url ?? image?.original_url ?? null

  return (
    <section
      // Full-bleed trick: width:100vw + margin-left/right: calc(50% - 50vw) breaks the
      // section out of the centered max-w container regardless of that container's own
      // width/padding — the math cancels out because <main> is itself horizontally centered.
      // Heights per spec: 52vh mobile, 60vh tablet (sm), 75vh desktop (lg).
      className="relative isolate -mt-8 flex h-[52vh] min-h-[340px] items-end overflow-hidden sm:h-[60vh] lg:h-[75vh]"
      style={{ width: '100vw', marginLeft: 'calc(50% - 50vw)', marginRight: 'calc(50% - 50vw)' }}
    >
      {src ? (
        <img
          src={src}
          alt={image?.name ?? ''}
          fetchPriority="high"
          className="animate-hero-zoom absolute inset-0 h-full w-full object-cover"
        />
      ) : (
        <div className="absolute inset-0 bg-background" />
      )}

      {/*
        Scrim — spec calls for rgba(0,0,0,0.55) bottom-left → transparent top-right,
        warmed toward #1a1410. Verified worst case (text over a pure-white photo patch):
        0.55 at this warm tint only reaches ~4.05:1, below the 4.5:1 AA floor. Raised to
        0.65 (still warm-tinted, still fades to fully transparent by 60%) to clear AA
        with real margin — ~5.7:1 in the same worst case. See conversation for the math.
      */}
      {src && (
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(to top right, rgba(26,20,16,0.65) 0%, rgba(26,20,16,0) 60%)',
          }}
        />
      )}

      {/* Overlaid masthead text — real <h1>, never aria-hidden, so screen readers get a heading.
          Bottom-left, inset to align with the page's own content edge (not the raw viewport edge). */}
      <div className="relative z-10 w-full p-6 md:p-12">
        <div className="mx-auto max-w-[1440px]">
          <h1
            className={`font-light leading-none tracking-[-0.03em] ${
              src ? 'text-white' : 'text-foreground/80'
            }`}
            style={{
              fontSize: 'clamp(3rem, 7vw, 6rem)',
              textShadow: src ? '0 1px 10px rgba(0,0,0,0.3)' : 'none',
            }}
          >
            vellum
          </h1>
          <p
            className={`mt-3 text-[0.75rem] uppercase tracking-[0.18em] ${
              src ? 'text-white/85' : 'text-muted-foreground'
            }`}
            style={{ textShadow: src ? '0 1px 6px rgba(0,0,0,0.3)' : 'none' }}
          >
            Personal photograph archive
            {photoCount > 0 && (
              <> · {photoCount.toLocaleString()} photograph{photoCount === 1 ? '' : 's'}</>
            )}
          </p>
        </div>
      </div>

      {/* No-image hero: hairline bottom border per spec, instead of the scrim's edge */}
      {!src && <div className="absolute inset-x-0 bottom-0 h-px bg-border" />}
    </section>
  )
}
