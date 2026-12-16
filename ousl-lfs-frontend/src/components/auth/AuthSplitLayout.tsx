import Image from "next/image";
import Link from "next/link";
import { ROUTES } from "@/constants/routes";

interface AuthSplitLayoutProps {
  title: string;
  subtitle: string;
  heroTitle: string;
  heroSubtitle: string;
  children: React.ReactNode;
}

// Split-screen card layout matching OUSL Lost & Found UI design
export function AuthSplitLayout({
  title,
  subtitle,
  heroTitle,
  heroSubtitle,
  children,
}: AuthSplitLayoutProps) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 px-4 py-8 sm:px-6">
      <div className="grid w-full max-w-4xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl md:grid-cols-2">
        {/* Left Form Panel */}
        <div className="flex flex-col justify-center p-6 sm:p-10">
          <Link href={ROUTES.home} className="mb-6 inline-flex items-center gap-2.5">
            <Image
              src="/images/ousl-logo.png"
              alt="OUSL Crest"
              width={32}
              height={32}
              className="h-8 w-auto object-contain"
              priority
            />
            <span className="text-sm font-bold text-slate-900">
              OUSL Lost &amp; Found System
            </span>
          </Link>

          <h1 className="text-2xl font-bold tracking-tight text-slate-900">{title}</h1>
          <p className="mt-1 text-xs text-slate-500 sm:text-sm">{subtitle}</p>

          <div className="mt-6">{children}</div>
        </div>

        {/* Right Campus Image Panel */}
        <div className="relative hidden min-h-[520px] flex-col items-center justify-center p-8 text-center text-white md:flex">
          <Image
            src="/images/ousl-campus.jpg"
            alt="OUSL Library & Campus"
            fill
            priority
            className="object-cover object-center"
          />
          <div className="absolute inset-0 bg-[#0b3b6e]/75 backdrop-blur-[1px]" />

          <div className="relative z-10 max-w-xs">
            <h2 className="text-2xl font-bold tracking-tight">{heroTitle}</h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-100">
              {heroSubtitle}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}