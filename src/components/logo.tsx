export function Logo() {
  return (
    <span className="flex items-center gap-1.5 text-brand">
      <svg viewBox="0 0 32 32" className="size-8" aria-hidden="true">
        <path
          d="M16 3 3.5 13.2V29h9.2v-8.3h6.6V29h9.2V13.2L16 3Z"
          fill="currentColor"
        />
        <path d="M12.5 13.5h5.2a2.4 2.4 0 0 1 0 4.8h-5.2v-4.8Z" fill="#fff" opacity=".95" />
      </svg>
      <span className="text-2xl font-bold tracking-tight">xbtbed</span>
    </span>
  );
}
