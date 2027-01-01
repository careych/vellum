import type { ReactNode } from 'react'

import { logout } from '@/app/actions/auth'
import { createClient } from '@/lib/supabase/server'

export async function Header() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background/85 backdrop-blur-md">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-14 items-center justify-between">
          {/* Wordmark — positive tracking gives it a brand-mark quality */}
          <a
            href="/"
            className="shrink-0 text-[1.0625rem] font-semibold tracking-[0.06em] text-foreground transition-opacity hover:opacity-60"
          >
            vellum
          </a>

          {user ? (
            <nav className="flex items-center gap-1" aria-label="Admin navigation">
              <NavLink href="/upload">Upload</NavLink>
              <NavLink href="/add-from-link">Add link</NavLink>
              <NavLink href="/admin/export">Export</NavLink>

              <span className="mx-1.5 h-3.5 w-px bg-border" aria-hidden="true" />

              {/* Admin badge — understated, uses taupe at reduced opacity */}
              <span className="select-none px-2 py-1 text-[0.6875rem] font-medium tracking-[0.09em] text-primary/70">
                admin
              </span>

              <form action={logout} className="contents">
                <button
                  type="submit"
                  className="rounded-md px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  Sign out
                </button>
              </form>
            </nav>
          ) : (
            <a
              href="/login"
              className="text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              Sign in
            </a>
          )}
        </div>
      </div>
    </header>
  )
}

function NavLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a
      href={href}
      className="rounded-md px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-primary"
    >
      {children}
    </a>
  )
}
