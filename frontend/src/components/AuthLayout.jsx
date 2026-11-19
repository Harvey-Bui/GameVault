// Two-column frame shared by the Login and Register pages.
import { LogoMark } from './Logo';

export default function AuthLayout({ title, subtitle, children }) {
  return (
    <div className="container-page grid min-h-[calc(100vh-4rem)] items-center gap-10 py-10 lg:grid-cols-2">
      <div className="relative hidden overflow-hidden rounded-3xl border border-vault-700/60 bg-gradient-to-br from-electric/20 via-vault-900 to-violet/20 p-10 lg:block lg:h-[560px]">
        <div className="absolute -right-20 -top-20 h-72 w-72 rounded-full bg-cyan/20 blur-3xl" />
        <div className="absolute -bottom-24 -left-10 h-72 w-72 rounded-full bg-violet/30 blur-3xl" />
        <div className="relative flex h-full flex-col justify-between">
          <LogoMark className="h-14 w-14" />
          <div>
            <h2 className="text-4xl font-extrabold leading-tight">
              Discover. <span className="text-gradient">Play.</span> Collect.
            </h2>
            <p className="mt-4 max-w-sm text-slate-300">
              Build your library, track your wishlist and review the games you love – all in one vault.
            </p>
          </div>
        </div>
      </div>
      <div className="mx-auto w-full max-w-md">
        <h1 className="text-3xl font-bold">{title}</h1>
        <p className="mt-2 text-slate-400">{subtitle}</p>
        <div className="mt-8">{children}</div>
      </div>
    </div>
  );
}
