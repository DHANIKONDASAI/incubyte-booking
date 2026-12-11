interface Props {
  rows?: number;
}

export default function SkeletonRows({ rows = 5 }: Props) {
  return (
    <div className="flex flex-col gap-2 mt-2">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="skeleton-row" />
      ))}
    </div>
  );
}
