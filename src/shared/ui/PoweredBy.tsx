/** Small "Powered by RAG IT Solutions" credit shown at the foot of auth screens. */
export function PoweredBy() {
  return (
    <div className="mt-6 flex items-center justify-center gap-2 animate-fade-up [animation-delay:1120ms]">
      <span className="text-[10px] font-medium uppercase tracking-[0.16em] text-muted-foreground/70">
        Powered by
      </span>
      <img src="/images/rag.png" alt="RAG IT Solutions" className="h-6 w-auto" />
    </div>
  );
}
