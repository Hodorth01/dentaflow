import Link from "next/link";

import { logoutAction } from "@/actions/auth";

export function RoleNav({
  links,
  right,
}: {
  links: { href: string; label: string }[];
  right: string;
}) {
  return (
    <header className="border-b border-black">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
        <span className="text-lg font-bold">Dentaflow</span>
        <nav className="flex flex-wrap gap-4 text-sm">
          {links.map((link) => (
            <Link key={link.href} href={link.href} className="hover:underline">
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-4 text-sm">
          <span className="text-neutral-600">{right}</span>
          <form action={logoutAction}>
            <button type="submit" className="underline">
              Log out
            </button>
          </form>
        </div>
      </div>
    </header>
  );
}
