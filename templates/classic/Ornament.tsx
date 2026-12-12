/** Hoạ tiết nhành nguyệt quế vàng, dùng làm đường phân cách. */
export default function Ornament({ className }: { className?: string }) {
  const leaf = (x: number, y: number, r: number) => (
    <ellipse key={`${x}-${y}`} cx={x} cy={y} rx="5" ry="2.2" transform={`rotate(${r} ${x} ${y})`} fill="currentColor" />
  );
  const left = [leaf(52, 12, -20), leaf(40, 9, -10), leaf(28, 9, 5), leaf(46, 18, 25), leaf(34, 17, 20), leaf(22, 15, 30)];
  return (
    <svg className={className} viewBox="0 0 160 24" aria-hidden="true">
      <path d="M14 14 Q40 20 66 13" stroke="currentColor" strokeWidth="1" fill="none" />
      {left}
      <g transform="translate(160 0) scale(-1 1)">
        <path d="M14 14 Q40 20 66 13" stroke="currentColor" strokeWidth="1" fill="none" />
        {left}
      </g>
      <path d="M80 6l3 6-3 6-3-6z" fill="currentColor" />
    </svg>
  );
}
