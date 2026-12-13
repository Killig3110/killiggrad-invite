/* The invite when the owner turned on their imported HTML design: the design fills the screen inside a sandboxed
   iframe (layer 3 of 3, see lib/custom-html.ts): never allow-same-origin, so it can't read this page or its cookies;
   allow-scripts only when the main admin kept the file's own JavaScript (then it runs in an opaque origin, offline). Links in it open in a new tab (allow-popups). The guest buttons stay on top. */
export default function CustomFrame({ src, title, scripts }: { src: string; title: string; scripts: boolean }) {
  return (
    <iframe
      src={src}
      title={title}
      sandbox={`${scripts ? "allow-scripts " : ""}allow-popups allow-popups-to-escape-sandbox`}
      referrerPolicy="no-referrer"
      style={{ position: "fixed", inset: 0, width: "100%", height: "100%", border: 0, display: "block", background: "#fff" }}
    />
  );
}
