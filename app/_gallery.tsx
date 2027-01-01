'use client'

import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'

import { createAlbum, deleteAlbum, updateAlbum } from '@/app/actions/albums'
import type { Album, ImageItem } from '@/lib/types'

import { Lightbox } from './_lightbox'

type SortOption = 'uploaded_desc' | 'uploaded_asc' | 'taken_desc' | 'taken_asc' | 'name_asc'

// ── Skeleton aspect ratios — varied for a natural masonry loading state ───────
const SKELETON_RATIOS = ['4/3', '3/4', '3/2', '2/3', '1/1', '4/3', '3/4', '5/4', '2/3', '4/3']

// ── Shared input style — recessed look, activates on focus ───────────────────
const inputCls =
  'rounded-lg border border-transparent bg-muted px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground/60 outline-none transition-[border-color,background-color] focus:border-border focus:bg-card'

// ── Thumbnail tile — masonry card with scroll-reveal ─────────────────────────
function ImageTile({ img, onClick }: { img: ImageItem; onClick: () => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    // rootMargin: 150px so first-viewport images appear immediately (no fade-in delay)
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true)
          obs.disconnect()
        }
      },
      { rootMargin: '150px', threshold: 0 }
    )
    obs.observe(el)
    return () => obs.disconnect()
  }, [])

  const aspectRatio =
    img.width && img.height ? `${img.width} / ${img.height}` : '4 / 3'

  const dateStr = img.taken_at ?? img.uploaded_at
  const formattedDate = dateStr
    ? new Date(dateStr).toLocaleDateString(undefined, { year: 'numeric', month: 'short' })
    : null

  return (
    <div
      ref={ref}
      // motion-reduce: skip transform + transition, always show at full opacity
      className={`transition-[opacity,transform] duration-500 ease-out motion-reduce:!opacity-100 motion-reduce:!translate-y-0 motion-reduce:transition-none ${
        visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'
      }`}
    >
      <button
        onClick={onClick}
        className="group relative w-full overflow-hidden rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        style={{ boxShadow: 'var(--shadow-card)' }}
      >
        <div style={{ aspectRatio }}>
          {img.thumbnail_url ? (
            <img
              src={img.thumbnail_url}
              alt={img.name ?? ''}
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover transition-transform duration-[300ms] ease-out group-hover:scale-[1.04]"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-muted text-xs text-muted-foreground">
              No preview
            </div>
          )}
        </div>

        {/* Hover caption — lighter gradient, warmer feel at larger sizes */}
        {(img.name || formattedDate) && (
          <div className="absolute inset-x-0 bottom-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
            <div className="bg-gradient-to-t from-black/50 via-black/15 to-transparent px-3 pb-3 pt-12">
              {img.name && (
                <p className="truncate text-[0.6875rem] font-medium leading-snug text-white/90">
                  {img.name}
                </p>
              )}
              {formattedDate && (
                <p className="mt-0.5 truncate text-[0.625rem] text-white/55">{formattedDate}</p>
              )}
            </div>
          </div>
        )}
      </button>
    </div>
  )
}

// ── Skeleton tile — varied aspect ratios mimic real masonry proportions ───────
function SkeletonTile({ index }: { index: number }) {
  const ratio = SKELETON_RATIOS[index % SKELETON_RATIOS.length]
  return (
    <div
      className="w-full animate-pulse rounded-xl bg-muted"
      style={{ aspectRatio: ratio }}
    />
  )
}

// ── Album sidebar button (desktop) ───────────────────────────────────────────
function AlbumButton({
  active,
  onClick,
  className = '',
  children,
}: {
  active: boolean
  onClick: () => void
  className?: string
  children: ReactNode
}) {
  return (
    <button
      onClick={onClick}
      className={`w-full truncate text-left rounded-md px-2 py-1.5 text-sm transition-colors ${
        active
          ? 'font-medium text-primary'
          : 'text-muted-foreground hover:bg-muted hover:text-foreground'
      } ${className}`}
    >
      {children}
    </button>
  )
}

// ── Album pill (mobile horizontal scroll row) ────────────────────────────────
function AlbumPill({
  active,
  onClick,
  children,
}: {
  active: boolean
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button
      onClick={onClick}
      className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
        active
          ? 'bg-primary text-primary-foreground'
          : 'bg-muted text-muted-foreground hover:text-foreground'
      }`}
    >
      {children}
    </button>
  )
}

// ── Empty state ───────────────────────────────────────────────────────────────
function EmptyState({ isFiltered, onClear }: { isFiltered: boolean; onClear: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-32 gap-4 text-center">
      <div className="flex h-11 w-11 items-center justify-center rounded-full bg-muted">
        <svg
          width="20"
          height="20"
          viewBox="0 0 20 20"
          fill="none"
          className="text-muted-foreground"
          aria-hidden="true"
        >
          <rect x="2" y="4" width="16" height="12" rx="2" stroke="currentColor" strokeWidth="1.5" />
          <circle cx="7.5" cy="8.5" r="1.5" stroke="currentColor" strokeWidth="1.5" />
          <path
            d="M2 13l4-3.5L9 12l4-4 5 5"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
      <div className="space-y-1.5">
        <p className="text-sm font-medium text-foreground">
          {isFiltered ? 'No photos match' : 'No photos yet'}
        </p>
        <p className="max-w-[18rem] text-xs text-muted-foreground">
          {isFiltered
            ? 'Try adjusting or clearing your filters.'
            : 'Upload your first photo to get started.'}
        </p>
      </div>
      {isFiltered && (
        <button
          onClick={onClear}
          className="text-xs text-primary underline underline-offset-2 transition-all hover:no-underline"
        >
          Clear filters
        </button>
      )}
    </div>
  )
}

// ── Gallery ───────────────────────────────────────────────────────────────────
export function Gallery({
  initialAlbums,
  isAdmin,
}: {
  initialAlbums: Album[]
  isAdmin: boolean
}) {
  const [albums, setAlbums] = useState<Album[]>(initialAlbums)

  // Filter state
  const [albumFilter, setAlbumFilter] = useState<string | null>(null)
  const [q, setQ] = useState('')
  const [debouncedQ, setDebouncedQ] = useState('')
  const [tagFilter, setTagFilter] = useState('')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [sort, setSort] = useState<SortOption>('uploaded_desc')

  // Image list state
  const [images, setImages] = useState<ImageItem[]>([])
  const [nextPage, setNextPage] = useState(0)
  const [hasMore, setHasMore] = useState(true)
  const [loading, setLoading] = useState(false)

  // Lightbox
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null)

  // Album CRUD state
  const [showNewAlbum, setShowNewAlbum] = useState(false)
  const [newAlbumName, setNewAlbumName] = useState('')
  const [renamingId, setRenamingId] = useState<string | null>(null)
  const [renameValue, setRenameValue] = useState('')
  const [albumBusy, setAlbumBusy] = useState(false)

  // Debounce search
  useEffect(() => {
    const t = setTimeout(() => setDebouncedQ(q), 300)
    return () => clearTimeout(t)
  }, [q])

  // Refs used by IntersectionObserver (avoid stale closures)
  const isFetching = useRef(false)
  const nextPageRef = useRef(0)
  const hasMoreRef = useRef(true)
  const filtersRef = useRef({ debouncedQ, albumFilter, tagFilter, fromDate, toDate, sort })

  nextPageRef.current = nextPage
  hasMoreRef.current = hasMore
  filtersRef.current = { debouncedQ, albumFilter, tagFilter, fromDate, toDate, sort }

  function buildParams(page: number, f: typeof filtersRef.current) {
    const p = new URLSearchParams({ page: String(page), sort: f.sort })
    if (f.debouncedQ) p.set('q', f.debouncedQ)
    if (f.albumFilter) p.set('album_id', f.albumFilter)
    if (f.tagFilter) p.set('tag', f.tagFilter)
    if (f.fromDate) p.set('from', f.fromDate)
    if (f.toDate) p.set('to', f.toDate)
    return p
  }

  function doFetch(page: number, replace: boolean, filters: typeof filtersRef.current) {
    if (isFetching.current) return
    isFetching.current = true
    setLoading(true)
    fetch(`/api/images?${buildParams(page, filters)}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then(({ images: imgs, hasMore: more }: { images: ImageItem[]; hasMore: boolean }) => {
        setImages((prev) => (replace ? imgs : [...prev, ...imgs]))
        setHasMore(more)
        setNextPage(page + 1)
      })
      .catch(console.error)
      .finally(() => {
        setLoading(false)
        isFetching.current = false
      })
  }

  // Reset + fetch page 0 on any filter change
  useEffect(() => {
    setImages([])
    setNextPage(0)
    setHasMore(true)
    doFetch(0, true, { debouncedQ, albumFilter, tagFilter, fromDate, toDate, sort })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedQ, albumFilter, tagFilter, fromDate, toDate, sort])

  // Infinite scroll sentinel
  const sentinelRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!sentinelRef.current) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        if (!hasMoreRef.current || isFetching.current) return
        doFetch(nextPageRef.current, false, filtersRef.current)
      },
      { rootMargin: '300px' }
    )
    observer.observe(sentinelRef.current)
    return () => observer.disconnect()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Album handlers (logic unchanged)
  async function handleCreateAlbum() {
    if (!newAlbumName.trim() || albumBusy) return
    setAlbumBusy(true)
    try {
      const id = await createAlbum(newAlbumName.trim())
      setAlbums((prev) => [...prev, { id, name: newAlbumName.trim(), cover_thumbnail_url: null }])
      setNewAlbumName('')
      setShowNewAlbum(false)
    } finally {
      setAlbumBusy(false)
    }
  }

  async function handleDeleteAlbum(albumId: string) {
    if (!confirm('Delete this album? Photos in it will be kept.') || albumBusy) return
    setAlbumBusy(true)
    try {
      await deleteAlbum(albumId)
      setAlbums((prev) => prev.filter((a) => a.id !== albumId))
      if (albumFilter === albumId) setAlbumFilter(null)
    } finally {
      setAlbumBusy(false)
    }
  }

  async function handleRenameAlbum(albumId: string) {
    const album = albums.find((a) => a.id === albumId)
    if (!renameValue.trim() || renameValue.trim() === album?.name) {
      setRenamingId(null)
      return
    }
    setAlbumBusy(true)
    try {
      await updateAlbum(albumId, { name: renameValue.trim() })
      setAlbums((prev) =>
        prev.map((a) => (a.id === albumId ? { ...a, name: renameValue.trim() } : a))
      )
      setRenamingId(null)
    } finally {
      setAlbumBusy(false)
    }
  }

  function clearFilters() {
    setQ('')
    setTagFilter('')
    setFromDate('')
    setToDate('')
  }

  const hasTextFilters = !!(q || tagFilter || fromDate || toDate)

  return (
    <div className="flex flex-col gap-6 md:flex-row md:gap-10">
      {/* ── Desktop album sidebar (hidden on mobile) ──────────────────────── */}
      <aside className="hidden md:block w-48 shrink-0">
        <div className="mb-3 flex items-center justify-between">
          <span className="text-[0.625rem] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
            Albums
          </span>
          {isAdmin && (
            <button
              onClick={() => setShowNewAlbum((v) => !v)}
              className="flex h-5 w-5 items-center justify-center rounded text-lg leading-none text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              title="New album"
            >
              +
            </button>
          )}
        </div>

        {showNewAlbum && (
          <div className="mb-2 flex gap-1">
            <input
              value={newAlbumName}
              onChange={(e) => setNewAlbumName(e.target.value)}
              placeholder="Album name"
              className={`min-w-0 flex-1 py-1.5 ${inputCls}`}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleCreateAlbum()
                if (e.key === 'Escape') {
                  setShowNewAlbum(false)
                  setNewAlbumName('')
                }
              }}
              autoFocus
              disabled={albumBusy}
            />
            <button
              onClick={handleCreateAlbum}
              disabled={albumBusy || !newAlbumName.trim()}
              className="rounded-lg bg-primary px-2.5 py-1 text-xs text-primary-foreground transition-opacity disabled:opacity-40"
            >
              OK
            </button>
          </div>
        )}

        <AlbumButton active={albumFilter === null} onClick={() => setAlbumFilter(null)}>
          All photos
        </AlbumButton>

        <div className="mt-0.5 space-y-px">
          {albums.map((album) => (
            <div key={album.id} className="group flex items-center gap-1.5">
              {album.cover_thumbnail_url ? (
                <img
                  src={album.cover_thumbnail_url}
                  alt=""
                  className="h-4 w-4 shrink-0 rounded object-cover opacity-75"
                />
              ) : (
                <span className="h-4 w-4 shrink-0" />
              )}

              {renamingId === album.id ? (
                <input
                  value={renameValue}
                  onChange={(e) => setRenameValue(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleRenameAlbum(album.id)
                    if (e.key === 'Escape') setRenamingId(null)
                  }}
                  onBlur={() => handleRenameAlbum(album.id)}
                  className="min-w-0 flex-1 rounded border border-input bg-background px-1.5 py-0.5 text-sm outline-none"
                  autoFocus
                  disabled={albumBusy}
                />
              ) : (
                <AlbumButton
                  active={albumFilter === album.id}
                  onClick={() => setAlbumFilter(album.id)}
                  className="flex-1"
                >
                  {album.name}
                </AlbumButton>
              )}

              {isAdmin && renamingId !== album.id && (
                <div className="hidden shrink-0 items-center gap-0.5 group-hover:flex">
                  <button
                    onClick={() => {
                      setRenamingId(album.id)
                      setRenameValue(album.name)
                    }}
                    className="rounded p-0.5 text-xs text-muted-foreground transition-colors hover:text-foreground"
                    title="Rename"
                  >
                    ✎
                  </button>
                  <button
                    onClick={() => handleDeleteAlbum(album.id)}
                    className="rounded p-0.5 text-xs text-muted-foreground transition-colors hover:text-destructive"
                    title="Delete album"
                  >
                    ×
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      </aside>

      {/* ── Main content area ────────────────────────────────────────────────── */}
      <div className="min-w-0 flex-1">
        {/* Mobile album pills — horizontal scroll, hidden on md+ */}
        {albums.length > 0 && (
          <div className="md:hidden -mx-5 mb-5 overflow-x-auto px-5 sm:-mx-8 sm:px-8">
            <div className="flex w-max gap-2 pb-0.5">
              <AlbumPill active={albumFilter === null} onClick={() => setAlbumFilter(null)}>
                All photos
              </AlbumPill>
              {albums.map((album) => (
                <AlbumPill
                  key={album.id}
                  active={albumFilter === album.id}
                  onClick={() => setAlbumFilter(album.id)}
                >
                  {album.name}
                </AlbumPill>
              ))}
            </div>
          </div>
        )}

        {/* ── Filter bar — recessed inputs, integrated feel ──────────────── */}
        <div className="mb-7 flex flex-wrap items-center gap-2">
          {/* Search with icon */}
          <div className="relative w-full sm:w-auto">
            <svg
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground/50"
              fill="none"
              viewBox="0 0 16 16"
              stroke="currentColor"
              strokeWidth="1.5"
              aria-hidden="true"
            >
              <circle cx="6.5" cy="6.5" r="4.5" />
              <path d="M10.5 10.5L14 14" strokeLinecap="round" />
            </svg>
            <input
              type="search"
              placeholder="Search name or note…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              className={`w-full pl-9 sm:w-60 ${inputCls}`}
            />
          </div>

          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as SortOption)}
            className={inputCls}
          >
            <option value="uploaded_desc">Newest upload</option>
            <option value="uploaded_asc">Oldest upload</option>
            <option value="taken_desc">Newest taken</option>
            <option value="taken_asc">Oldest taken</option>
            <option value="name_asc">Name A → Z</option>
          </select>

          <input
            type="text"
            placeholder="Tag…"
            value={tagFilter}
            onChange={(e) => setTagFilter(e.target.value)}
            className={`w-28 ${inputCls}`}
          />

          <div className="flex items-center gap-1.5">
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className={inputCls}
            />
            <span className="text-xs text-muted-foreground/60" aria-hidden="true">—</span>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className={inputCls}
            />
          </div>

          {hasTextFilters && (
            <button
              onClick={clearFilters}
              className="text-xs text-primary underline underline-offset-2 transition-all hover:no-underline"
            >
              Clear
            </button>
          )}
        </div>

        {/* ── Masonry grid ──────────────────────────────────────────────────── */}
        {images.length === 0 && !loading ? (
          <EmptyState
            isFiltered={hasTextFilters || albumFilter !== null}
            onClear={clearFilters}
          />
        ) : (
          /*
           * CSS columns masonry — respects each photo's real aspect ratio.
           * Column ordering (rather than row ordering) is acceptable for visual browsing.
           * gap-3 sets column-gap; mb-3 on each item provides the row gap.
           */
          <div className="columns-2 lg:columns-3 xl:columns-4 2xl:columns-5 gap-3">
            {images.map((img, i) => (
              <div key={img.id} className="mb-3 break-inside-avoid">
                <ImageTile img={img} onClick={() => setSelectedIndex(i)} />
              </div>
            ))}
            {loading &&
              Array.from({ length: images.length === 0 ? 10 : 4 }).map((_, i) => (
                <div key={`skel-${i}`} className="mb-3 break-inside-avoid">
                  <SkeletonTile index={i} />
                </div>
              ))}
          </div>
        )}

        {/* Infinite scroll sentinel */}
        <div ref={sentinelRef} className="h-1" />
      </div>

      {/* Lightbox */}
      {selectedIndex !== null && images[selectedIndex] && (
        <Lightbox
          imageId={images[selectedIndex].id}
          isAdmin={isAdmin}
          albums={albums}
          hasPrev={selectedIndex > 0}
          hasNext={selectedIndex < images.length - 1}
          onPrev={() => setSelectedIndex((i) => (i !== null ? Math.max(0, i - 1) : null))}
          onNext={() =>
            setSelectedIndex((i) => (i !== null ? Math.min(images.length - 1, i + 1) : null))
          }
          onClose={() => setSelectedIndex(null)}
          onDelete={(id) => {
            setImages((prev) => prev.filter((img) => img.id !== id))
            setSelectedIndex(null)
          }}
          onSetCover={(albumId, thumbnailUrl) => {
            setAlbums((prev) =>
              prev.map((a) => (a.id === albumId ? { ...a, cover_thumbnail_url: thumbnailUrl } : a))
            )
          }}
          onMetadataUpdated={(updates) => {
            setImages((prev) =>
              prev.map((img) => (img.id === updates.id ? { ...img, ...updates } : img))
            )
          }}
        />
      )}
    </div>
  )
}
