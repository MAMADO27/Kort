export default function Sparkline({
  values,
  width,
  height,
  inset = 0,
  className = "",
  pointClassName = "",
  baselineClassName = "",
  strokeWidth = 1.5,
  pointRadius = 4,
}) {
  const maxValue = Math.max(...values, 1);
  const coordinates = values.map((value, index) => {
    const x = inset + (index / Math.max(values.length - 1, 1)) * (width - inset * 2);
    const y = height - inset - (value / maxValue) * (height - inset * 2);
    return `${x},${y}`;
  });

  return (
    <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" aria-hidden="true" className={className}>
      {baselineClassName && (
        <line
          className={baselineClassName}
          x1={inset}
          y1={height - inset}
          x2={width - inset}
          y2={height - inset}
        />
      )}
      {values.length === 1 ? (
        <circle
          className={pointClassName}
          cx={coordinates[0].split(",")[0]}
          cy={coordinates[0].split(",")[1]}
          r={pointRadius}
          fill="currentColor"
        />
      ) : (
        <polyline
          className={pointClassName}
          points={coordinates.join(" ")}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
}
