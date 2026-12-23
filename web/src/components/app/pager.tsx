import Link from "next/link";

export default function Pager({ page, pages, href }: { page: number; pages: number; href: (page: number) => string }) {
  if (pages < 2) return null;
  return (
    <nav className="pager" aria-label="Pages">
      {page > 1 && (
        <Link href={href(page - 1)} rel="prev" className="btn btn-sm btn-line">
          Newer
        </Link>
      )}
      <span>
        Page {page} of {pages}
      </span>
      {page < pages && (
        <Link href={href(page + 1)} rel="next" className="btn btn-sm btn-line">
          Older
        </Link>
      )}
    </nav>
  );
}
