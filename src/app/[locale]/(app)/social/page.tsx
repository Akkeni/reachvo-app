import { redirect } from "next/navigation";

interface SocialRootPageProps {
  params: {
    locale: string;
  };
}

export default function SocialRootPage({ params }: SocialRootPageProps) {
  redirect(`/${params.locale}/social/compose`);
}
