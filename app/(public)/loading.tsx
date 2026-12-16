export default function PublicLoading() {
  return (
    <div className="route-loading-wrap" aria-busy="true" aria-live="polite">
      <div className="route-loading-bar" />
      <div className="wrap" style={{ paddingBlock: "28px 64px" }}>
        <div className="skeleton-banner" />
        <div className="skeleton-grid">
          <div className="skeleton-card" />
          <div className="skeleton-card" />
          <div className="skeleton-card" />
          <div className="skeleton-card" />
        </div>
      </div>
    </div>
  );
}
