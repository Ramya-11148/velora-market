const STEPS = ["Pending", "Confirmed", "Preparing", "Out for Delivery", "Delivered"];

export function OrderStatusTimeline({ status }) {
  if (status === "Cancelled") {
    return (
      <div className="alert alert-error" style={{ marginTop: 14 }}>
        This order has been cancelled.
      </div>
    );
  }
  const activeIdx = STEPS.indexOf(status);

  return (
    <div className="timeline">
      {STEPS.map((step, idx) => {
        const isDone = idx < activeIdx || status === "Delivered";
        const isCurrent = idx === activeIdx && status !== "Delivered";
        return (
          <div
            key={step}
            className={`timeline-step ${isDone ? "done" : ""} ${isCurrent ? "current" : ""}`}
          >
            {step === "Shipped / Out for Delivery" ? "Out for Delivery" : step}
          </div>
        );
      })}
    </div>
  );
}
