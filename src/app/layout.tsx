import { ReactNode } from "react";

type Props = {
  children: ReactNode;
};

// Next.js App Router requires a top-level root layout even when using localized routing
export default function RootLayout({ children }: Props) {
  return children;
}
