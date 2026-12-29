// The six painted scenes share one asset. Clip each panel without changing user uploads.
export function Scene({ index }: { index: number }) {
  return (
    <span aria-hidden className={"painting panel" + index}>
      <span />
    </span>
  );
}
export function MemoryArt({
  src,
  variant = "",
}: {
  src: string;
  variant?: string;
}) {
  const match = src.match(/^assets\/(?:jp)?([0-5])\.jpg$/);
  return match ? (
    <span className={"illustration " + variant}>
      <Scene index={Number(match[1])} />
    </span>
  ) : (
    <img alt="" src={src} className={variant} />
  );
}
export function Cover({ page }: { page: number }) {
  return (
    <div className="frontispiece">
      {page === 0 ? (
        <img
          src="assets/spring-diary.png"
          alt="Writing in a diary by a window overlooking the mountains"
        />
      ) : page === 2 ? (
        <img
          src="assets/spring-letters.png"
          alt="A wooden time capsule filled with sealed letters"
        />
      ) : (
        <Scene index={page === 1 ? 3 : 4} />
      )}
    </div>
  );
}
