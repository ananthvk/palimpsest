// The first and last year under a chart. Words in the page stay readable where words in a scaled drawing shrink.
export function Years({ from, to }: { from: number; to: number }) {
  return (
    <p className="yearspan">
      <span>Year {from}</span>
      <span>Year {to}</span>
    </p>
  );
}
