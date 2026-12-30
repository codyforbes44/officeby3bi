import type { ComponentProps } from "react";
import { Link } from "@tanstack/react-router";
import type { NavEntry } from "./nav";

/** Renders a menu or footer entry as an in-app link or an outside link. */
export function NavLink({ entry, children, ...rest }: { entry: NavEntry } & Omit<ComponentProps<"a">, "href">) {
  if ("href" in entry) {
    return <a href={entry.href} {...(entry.newTab ? { target: "_blank", rel: "noopener" } : {})} {...rest}>{children}</a>;
  }
  return <Link {...entry.link} {...(rest as object)}>{children}</Link>;
}
