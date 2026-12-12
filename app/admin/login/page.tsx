import { redirect } from "next/navigation";
import { adminSetupProblem, isAdmin } from "@/lib/auth";
import LoginForm from "./LoginForm";

export default async function Page() {
  if (await isAdmin()) redirect("/admin");
  return <LoginForm problem={adminSetupProblem()} />;
}
