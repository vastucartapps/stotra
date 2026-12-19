import Image from "next/image";
import Link from "next/link";

/**
 * Signing in to the stotra admin.
 *
 * There is no password here any more. The admin used to be one shared password: whoever held it was "the
 * admin", every edit looked the same in any log, and taking away one person's access meant changing it for
 * everybody. Sign-in goes through VastuCartOne now, so an edit is attributable to a person and an account can
 * be withdrawn on its own.
 */

const MESSAGES: Record<string, string> = {
  no_access: "That account may not edit the stotra library. Ask an administrator for access.",
  failed: "That sign-in did not complete. Please try again.",
  config: "Sign-in is not set up on this server yet.",
};

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; returnTo?: string }>;
}) {
  const { error, returnTo } = await searchParams;
  const message = error ? (MESSAGES[error] ?? MESSAGES.failed) : null;
  const href = returnTo ? `/api/auth/login?returnTo=${encodeURIComponent(returnTo)}` : "/api/auth/login";

  return (
    <div className="min-h-screen flex items-center justify-center bg-cream p-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <Image src="/VastuCartFav-heritage.png" alt="" width={48} height={48} className="mx-auto mb-4 rounded-xl" />
          <h1 className="font-serif text-2xl font-bold text-brand">Admin Panel</h1>
          <p className="text-sm text-text-muted mt-1">Stotra by VastuCart</p>
        </div>

        <div className="bg-white rounded-xl p-6 border border-border-light shadow-card">
          {message && (
            <p role="alert" className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg p-3 mb-4">
              {message}
            </p>
          )}
          <p className="text-sm text-text-muted mb-4">
            Use your VastuCart account to edit the library.
          </p>
          <Link
            href={href}
            prefetch={false}
            className="block w-full text-center bg-brand text-white font-medium py-3 rounded-lg hover:bg-brand-light transition-colors"
          >
            Continue with VastuCartOne
          </Link>
          <p className="text-xs text-text-muted mt-4">
            One account for every VastuCart service. We never see your password here.
          </p>
        </div>
      </div>
    </div>
  );
}
