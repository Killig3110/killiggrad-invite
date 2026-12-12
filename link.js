/* Mã hoá / giải mã tên khách trong link. Không cần sửa. */
(function () {
  function toB64Url(str) {
    const bytes = new TextEncoder().encode(str);
    let bin = "";
    bytes.forEach(b => (bin += String.fromCharCode(b)));
    return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function fromB64Url(tok) {
    const b64 = tok.replace(/-/g, "+").replace(/_/g, "/");
    const bin = atob(b64 + "===".slice((b64.length + 3) % 4));
    return new TextDecoder().decode(Uint8Array.from(bin, c => c.charCodeAt(0)));
  }
  const clean = s => String(s || "").normalize("NFC").replace(/[|\u0000-\u001f]/g, " ").replace(/\s+/g, " ").trim().slice(0, 60);

  window.GuestLink = {
    encode(prefix, name) {
      return toB64Url(clean(prefix) + "|" + clean(name));
    },
    decode(token) {
      try {
        const raw = fromB64Url(token);
        const i = raw.indexOf("|");
        if (i < 0) return { prefix: "", name: clean(raw) };
        return { prefix: clean(raw.slice(0, i)), name: clean(raw.slice(i + 1)) };
      } catch (e) {
        return null;
      }
    },
    // Đọc khách từ URL hiện tại: ?to=<mã> (chính), hoặc ?ten=Tuấn&xh=anh (gõ tay)
    fromLocation(loc) {
      const q = new URLSearchParams(loc.search);
      if (q.get("to")) return this.decode(q.get("to"));
      if (q.get("ten")) return { prefix: clean(q.get("xh")), name: clean(q.get("ten")) };
      return null;
    },
    label(g) {
      return g ? [g.prefix, g.name].filter(Boolean).join(" ") : "";
    }
  };
})();
