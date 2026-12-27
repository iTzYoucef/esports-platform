/// <reference types="react/canary" />
import { ViewTransition } from "react";

/** The same thing on two pages: following a link turns one into the other. Names must be unique per page. */
export default function Shared({ name, children }: { name: string; children: React.ReactNode }) {
  return <ViewTransition name={name} share="shared" default="none">{children}</ViewTransition>;
}
