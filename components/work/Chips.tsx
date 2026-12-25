/** A row of short labels, such as a project's stack. */
export default function Chips({ items, on = 'surface' }: { items: string[]; on?: 'surface' | 'background' }) {
  return (
    <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
      {items.map((item) => (
        <li key={item} className={`rounded-full px-3 py-1 text-caption text-label ${on === 'surface' ? 'bg-elevated' : 'bg-surface'}`}>
          {item}
        </li>
      ))}
    </ul>
  );
}
