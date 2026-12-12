/* Admin stats: one row per guest (opens, reply, guestbook, photos) and the totals above. */
import { adminText } from "@/lib/admin-dict";
import { adminLang } from "@/lib/admin-lang";
import { requireAdmin } from "@/lib/auth";
import { guestLabel } from "@/lib/guest";
import { locale } from "@/lib/i18n";
import { canStore, listCheckins, listGuests, listMessages, listOpens, listRsvps } from "@/lib/store";
import g from "../../generator.module.css";
import s from "./stats.module.css";

export const dynamic = "force-dynamic";

async function load(owner: string) {
  const [guests, opens, rsvps, messages, checkins] = await Promise.all([
    listGuests(owner),
    listOpens(owner),
    listRsvps(owner),
    listMessages({ owner }),
    listCheckins({ owner }),
  ]);
  const count = (ids: string[]) => ids.reduce((m, id) => m.set(id, (m.get(id) ?? 0) + 1), new Map<string, number>());
  const msgs = count(messages.map((m) => m.guest_id));
  const pics = count(checkins.map((c) => c.guest_id));
  const openBy = new Map(opens.map((o) => [o.guest_id, o]));
  const rsvpBy = new Map(rsvps.map((r) => [r.guest_id, r]));
  const rows = guests.map((guest) => ({
    id: guest.id,
    name: guestLabel({ prefix: guest.prefix, name: guest.name }),
    open: openBy.get(guest.id),
    rsvp: rsvpBy.get(guest.id),
    msgs: msgs.get(guest.id) ?? 0,
    pics: pics.get(guest.id) ?? 0,
  }));
  // Replies first, then opened, then the rest; each group newest activity first
  const rank = (r: (typeof rows)[number]) => (r.rsvp ? 2 : r.open ? 1 : 0);
  const when = (r: (typeof rows)[number]) => r.rsvp?.updated_at ?? r.open?.last_at ?? "";
  rows.sort((a, b) => rank(b) - rank(a) || when(b).localeCompare(when(a)));
  const coming = rows.filter((r) => r.rsvp?.attending);
  return {
    rows,
    totals: {
      guests: rows.length,
      opened: rows.filter((r) => r.open).length,
      coming: coming.length,
      notComing: rows.filter((r) => r.rsvp && !r.rsvp.attending).length,
      headcount: coming.reduce((n, r) => n + 1 + (r.rsvp?.companions ?? 0), 0),
    },
  };
}

export default async function Page() {
  const [me, lang] = await Promise.all([requireAdmin(), adminLang()]);
  const t = adminText[lang].stats;
  let data: Awaited<ReturnType<typeof load>> | null = null;
  let failed = false;
  if (canStore()) {
    try {
      data = await load(me.id);
    } catch {
      failed = true;
    }
  }
  const fmt = new Intl.DateTimeFormat(locale(lang), { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" });
  const at = (iso: string) => fmt.format(new Date(iso));

  return (
    <>
      <header className={g.header}>
        <div>
          <h1>{t.title}</h1>
          <p>{t.intro}</p>
        </div>
      </header>
      <main className={g.main}>
        {!data ? (
          <section className={`${g.section} ${g.warn}`}>
            <p>{failed ? t.failed : t.noStore}</p>
          </section>
        ) : (
          <>
            <section className={g.section} aria-labelledby="h-totals">
              <h2 id="h-totals">{t.totals}</h2>
              <dl className={s.totals}>
                {(["guests", "opened", "coming", "notComing", "headcount"] as const).map((k) => (
                  <div key={k}>
                    <dt>{t[k]}</dt>
                    <dd>{data.totals[k]}</dd>
                  </div>
                ))}
              </dl>
              <p className={g.hint}>{t.headHint}</p>
            </section>
            <section className={g.section} aria-labelledby="h-list">
              <h2 id="h-list">{t.list}</h2>
              {data.rows.length ? (
                <div className={s.scroll}>
                  <table className={s.table}>
                    <thead>
                      <tr>
                        <th scope="col">{t.colGuest}</th>
                        <th scope="col">{t.colOpen}</th>
                        <th scope="col">{t.colRsvp}</th>
                        <th scope="col">{t.colMore}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.rows.map((r) => (
                        <tr key={r.id}>
                          <th scope="row">{r.name}</th>
                          <td>
                            {r.open ? (
                              <>
                                <span className={s.ok}>{t.times(r.open.count)}</span>
                                <small>
                                  {t.first} {at(r.open.first_at)}
                                </small>
                                {r.open.count > 1 && (
                                  <small>
                                    {t.last} {at(r.open.last_at)}
                                  </small>
                                )}
                              </>
                            ) : (
                              <span className={s.dim}>{t.notOpened}</span>
                            )}
                          </td>
                          <td>
                            {r.rsvp ? (
                              <>
                                <span className={r.rsvp.attending ? s.ok : s.no}>{r.rsvp.attending ? t.yes(r.rsvp.companions) : t.no}</span>
                                <small>{at(r.rsvp.updated_at)}</small>
                              </>
                            ) : (
                              <span className={s.dim}>{t.noReply}</span>
                            )}
                          </td>
                          <td>
                            <span className={r.msgs ? undefined : s.dim}>{t.msgs(r.msgs)}</span>
                            <small>{t.photos(r.pics)}</small>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className={g.hint}>{t.none}</p>
              )}
            </section>
          </>
        )}
      </main>
    </>
  );
}
