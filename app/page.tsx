import { createClient } from '@/lib/supabase/server'
import type { Album } from '@/lib/types'
import { Gallery } from './_gallery'
import { Hero } from './_hero'

export default async function Home() {
  const supabase = await createClient()

  // Fetch a window of the most recent images to pick a hero from (see selection logic
  // below). Cheap regardless of total collection size (LIMIT-bound). Try with is_hero
  // first; fall back without it if that migration hasn't run yet.
  const heroCandidatesQuery = supabase
    .from('images')
    .select('thumbnail_key, r2_object_key, external_url, name, width, height, is_hero')
    .order('uploaded_at', { ascending: false })
    .limit(40)

  const [{ data: { user } }, albumsResult, heroCandidatesResult, countResult] = await Promise.all([
    supabase.auth.getUser(),
    supabase.from('albums').select('id, name, cover_image_id').order('name'),
    heroCandidatesQuery,
    supabase.from('images').select('id', { count: 'exact', head: true }),
  ])
  // cover_image_id column may not exist before the Phase 6 migration runs — fall back gracefully
  const albumsData = albumsResult.error ? [] : albumsResult.data

  const R2_PUBLIC_URL = process.env.R2_PUBLIC_URL!

  // Resolve cover thumbnails in a second query to avoid join syntax ambiguity
  const coverIds = (albumsData ?? [])
    .map((a: { cover_image_id: string | null }) => a.cover_image_id)
    .filter(Boolean) as string[]

  const coverMap: Record<string, string> = {}
  if (coverIds.length > 0) {
    const { data: coverImgs } = await supabase
      .from('images')
      .select('id, thumbnail_key')
      .in('id', coverIds)
    coverImgs?.forEach((img: { id: string; thumbnail_key: string | null }) => {
      if (img.thumbnail_key) coverMap[img.id] = `${R2_PUBLIC_URL}/${img.thumbnail_key}`
    })
  }

  const albums: Album[] = (albumsData ?? []).map(
    (a: { id: string; name: string; cover_image_id: string | null }) => ({
      id: a.id,
      name: a.name,
      cover_thumbnail_url: a.cover_image_id ? (coverMap[a.cover_image_id] ?? null) : null,
    })
  )

  // Hero image selection (3-tier priority — see vellum_design_spec.md Section 1):
  //   1. Admin override: any image with is_hero = true always wins, any orientation.
  //   2. Heuristic: the most recent image that's clearly landscape (width > height * 1.2),
  //      so a stretched portrait or a certificate/screenshot never becomes the background.
  //   3. No-image hero: nothing in the window qualifies — render the plain canvas instead.
  // If the is_hero column doesn't exist yet (migration not run), retry without it so the
  // heuristic still works.
  type HeroCandidate = {
    thumbnail_key: string | null
    r2_object_key: string | null
    external_url: string | null
    name: string | null
    width: number | null
    height: number | null
    is_hero?: boolean
  }

  let heroCandidates: HeroCandidate[] = heroCandidatesResult.error
    ? []
    : (heroCandidatesResult.data ?? [])
  if (heroCandidatesResult.error) {
    const fallback = await supabase
      .from('images')
      .select('thumbnail_key, r2_object_key, external_url, name, width, height')
      .order('uploaded_at', { ascending: false })
      .limit(40)
    heroCandidates = fallback.error ? [] : (fallback.data ?? [])
  }

  const LANDSCAPE_RATIO = 1.2
  const heroRow =
    heroCandidates.find((img) => img.is_hero) ??
    heroCandidates.find(
      (img) => !!img.width && !!img.height && img.width / img.height >= LANDSCAPE_RATIO
    ) ??
    null

  // Performance: prefer the thumbnail (small, already generated) over the full original —
  // only fall back to the original if no thumbnail exists (e.g. an unimported external link).
  const heroImage = heroRow
    ? {
        thumbnail_url: heroRow.thumbnail_key
          ? `${R2_PUBLIC_URL}/${heroRow.thumbnail_key}`
          : (heroRow.external_url ?? null),
        original_url: heroRow.r2_object_key
          ? `${R2_PUBLIC_URL}/${heroRow.r2_object_key}`
          : (heroRow.external_url ?? null),
        name: heroRow.name,
      }
    : null

  const photoCount = countResult.count ?? 0

  return (
    <>
      <Hero image={heroImage} photoCount={photoCount} />

      <div className="pt-10 md:pt-14">
        <Gallery initialAlbums={albums} isAdmin={!!user} />
      </div>
    </>
  )
}
