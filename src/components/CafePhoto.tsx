export default function CafePhoto({ src, name }: { src: string | null; name: string }) {
  if (src) return <img src={src} alt={`Exterior of ${name}`} className="h-56 w-full rounded-xl object-cover" />;
  return (
    <div className="flex h-56 items-center justify-center rounded-xl bg-beige text-roast">
      Sample placeholder: exterior photo not added yet
    </div>
  );
}
