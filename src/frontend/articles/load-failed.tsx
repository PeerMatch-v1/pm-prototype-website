export function LoadFailed({ what, retry }: { what: string; retry: () => void }) {
  return (
    <div className="ar-none" role="alert">
      <p className="pm-strong">{what} couldn&apos;t be loaded.</p>
      <button type="button" className="pm-btn" onClick={retry}>
        Try again
      </button>
    </div>
  );
}
