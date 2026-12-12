/* A friend's invite at /<account id>. Unknown or locked accounts get a 404. */
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { inviteOwner } from "@/lib/invite-owner";
import { MAIN } from "@/lib/owner";
import { InvitePage, inviteMetadata, type Params } from "../invite-page";

type Props = { params: Promise<{ invite: string }>; searchParams: Promise<Params> };

async function ownerOf(params: Props["params"]) {
  const { invite } = await params;
  const owner = await inviteOwner(invite);
  if (!owner || owner === MAIN) notFound(); // /main would duplicate the home page
  return owner;
}

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  return inviteMetadata(await ownerOf(params), await searchParams);
}

export default async function Page({ params, searchParams }: Props) {
  return <InvitePage owner={await ownerOf(params)} params={await searchParams} />;
}
