export default function Loading() {
  return (
    <div className="max-w-[1280px] mx-auto px-4 py-10 space-y-8 animate-fade-in">
      <div className="h-7 w-56 bg-neutral-100 animate-pulse" />
      <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
        {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
          <div key={i} className="space-y-3">
            <div className="aspect-square bg-neutral-100 animate-pulse" />
            <div className="h-3 w-2/3 bg-neutral-100 animate-pulse" />
            <div className="h-4 w-full bg-neutral-100 animate-pulse" />
            <div className="h-4 w-1/3 bg-neutral-100 animate-pulse" />
          </div>
        ))}
      </div>
    </div>
  );
}
