import Snowfall from "react-snowfall";

export default function SnowLayer({ count = 40, color = "#FDFBF7" }) {
  return (
    <div className="pointer-events-none fixed inset-0 z-0">
      <Snowfall
        snowflakeCount={count}
        color={color}
        radius={[0.5, 2.2]}
        speed={[0.3, 1.2]}
        wind={[-0.3, 0.6]}
      />
    </div>
  );
}
