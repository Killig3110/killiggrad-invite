/* The owner's invite (Thanh Duy). Friends' invites are at /<id> (app/[invite]/page.tsx). */
import type { Metadata } from "next";
import { MAIN } from "@/lib/owner";
import { InvitePage, inviteMetadata, type Params } from "./invite-page";

type Props = { searchParams: Promise<Params> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  return inviteMetadata(MAIN, await searchParams);
}

export default async function Page({ searchParams }: Props) {
  return <InvitePage owner={MAIN} params={await searchParams} />;
}
