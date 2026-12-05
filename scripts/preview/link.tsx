// Preview shim for next/link: internal routes become in-page hash routes.
import type { AnchorHTMLAttributes, ReactNode } from "react";
import { toHash } from "./router";

type Props = AnchorHTMLAttributes<HTMLAnchorElement> & { href: string; children?: ReactNode };

export default function Link({ href, children, ...rest }: Props) {
  return (
    <a href={toHash(href)} {...rest}>
      {children}
    </a>
  );
}
