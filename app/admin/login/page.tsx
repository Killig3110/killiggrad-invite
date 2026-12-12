import { redirect } from "next/navigation";
import { adminSetupProblem, isAdmin } from "@/lib/auth";
import { adminLang } from "@/lib/admin-lang";
import LoginForm from "./LoginForm";

export default async function Page() {
  if (await isAdmin()) redirect("/admin");
  const lang = await adminLang();
  return <LoginForm problem={adminSetupProblem(lang)} lang={lang} />;
}
