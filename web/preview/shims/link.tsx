import type { AnchorHTMLAttributes, ReactNode } from "react";

/** Pengganti next/link: rute jadi #nama supaya jalan di satu file. */
export default function Link({ href, children, ...rest }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string; children?: ReactNode }) {
  return (
    <a href={`#${href.replace(/^\//, "")}`} {...rest}>
      {children}
    </a>
  );
}
