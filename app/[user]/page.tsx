/* A friend's invite at "/<username>" (see app/invite-page.tsx). Unknown or locked accounts get a 404. */
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ownerActive } from "@/lib/accounts";
import { ownerFromSegment } from "@/lib/owner";
import { InvitePage, inviteMetadata, type Params } from "../invite-page";

type Props = { params: Promise<{ user: string }>; searchParams: Promise<Params> };

async function ownerOf(params: Props["params"]) {
  const owner = ownerFromSegment((await params).user);
  if (!owner || !(await ownerActive(owner))) notFound();
  return owner;
}

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  return inviteMetadata(await ownerOf(params), await searchParams);
}

export default async function Page({ params, searchParams }: Props) {
  return <InvitePage owner={await ownerOf(params)} p={await searchParams} />;
}
