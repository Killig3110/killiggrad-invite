import { getInvite } from "@/lib/content";
import Generator from "../Generator";

export default async function Page() {
  const invite = await getInvite();
  return <Generator shareTemplate={invite.shareTemplate} />;
}
