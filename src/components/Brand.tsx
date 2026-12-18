/** Shared ABB Help Me Admin Console brand header with the official ABB mark. */
export function Brand({ flush = false }: { flush?: boolean }) {
  return (
    <div className="brand" style={flush ? { padding: 0 } : undefined}>
      <span className="brand-logo" aria-hidden="true">
        <img src="/abb-logo.svg" alt="" width={55} height={22} />
      </span>
      <div>
        <b>ABB Help Me</b>
        <span>Admin console</span>
      </div>
    </div>
  );
}
