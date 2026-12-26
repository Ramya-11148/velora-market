export function CardSkeletonGrid({ count = 4, columns = "grid-4" }) {
  return (
    <div className={columns}>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="card" style={{ pointerEvents: "none" }}>
          <div className="skeleton" style={{ aspectRatio: "4 / 3", borderRadius: 0 }} />
          <div className="card-body">
            <div className="skeleton" style={{ height: 12, width: "45%" }} />
            <div className="skeleton" style={{ height: 18, width: "85%" }} />
            <div className="skeleton" style={{ height: 14, width: "100%" }} />
            <div className="row-between" style={{ marginTop: 8 }}>
              <div className="skeleton" style={{ height: 22, width: 72 }} />
              <div className="skeleton" style={{ height: 34, width: 92, borderRadius: 999 }} />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function PageLoader({ label = "Loading Velora..." }) {
  return (
    <div
      style={{
        minHeight: "52vh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 14,
      }}
    >
      <div
        style={{
          width: 38,
          height: 38,
          borderRadius: "50%",
          border: "3px solid var(--border)",
          borderTopColor: "var(--primary)",
          animation: "spin 700ms linear infinite",
        }}
      />
      <span className="muted text-sm" style={{ fontWeight: 600 }}>
        {label}
      </span>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
