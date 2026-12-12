/* The main admin's invite at "/" (see app/invite-page.tsx) */
import type { Metadata } from "next";
import { MAIN_OWNER } from "@/lib/owner";
import { InvitePage, inviteMetadata, type Params } from "./invite-page";

type Props = { searchParams: Promise<Params> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  return inviteMetadata(MAIN_OWNER, await searchParams);
}

export default async function Page({ searchParams }: Props) {
  return <InvitePage owner={MAIN_OWNER} p={await searchParams} />;
}
