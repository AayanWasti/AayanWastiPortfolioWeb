export default function CarouselControls({
  active,
  count,
  move,
}: {
  active: number;
  count: number;
  move: (by: number) => void;
}) {
  return (
    <div className="orbit-controls">
      <button aria-label="Previous project" onClick={() => move(-1)}>
        ←
      </button>
      <span aria-live="polite">
        {String(active + 1).padStart(2, "0")} / {String(count).padStart(2, "0")}
      </span>
      <button aria-label="Next project" onClick={() => move(1)}>
        →
      </button>
    </div>
  );
}
