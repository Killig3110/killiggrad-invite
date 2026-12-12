/* Language of the admin pages. The admin follows the same "lang" cookie as the invite,
   switched with the language button in the admin menu. Strings are in lib/admin-dict.ts. */
import { cookies } from "next/headers";
import { LANG_COOKIE, pickLang } from "./i18n";

/** Language of the admin pages (server only): the "lang" cookie, else Vietnamese */
export async function adminLang() {
  return pickLang((await cookies()).get(LANG_COOKIE)?.value);
}
