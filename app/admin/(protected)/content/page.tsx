import { canSave, getInvite, hasBlob } from "@/lib/content";
import Editor from "./Editor";

export default async function Page() {
  const invite = await getInvite();
  return <Editor initial={invite} store={hasBlob() ? "blob" : canSave() ? "local" : "none"} />;
}
