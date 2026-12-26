import { Star } from "lucide-react";

export function RatingPill({ rating, count }) {
  const num = Number(rating || 0).toFixed(1);
  return (
    <span className="rating-pill">
      <Star size={12} fill="#EAB308" color="#EAB308" />
      {num}
      {typeof count === "number" && count > 0 && (
        <span className="muted" style={{ fontWeight: 500 }}>
          ({count})
        </span>
      )}
    </span>
  );
}
