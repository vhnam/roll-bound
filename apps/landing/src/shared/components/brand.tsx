import Image from 'next/image';

export function Brand({ nameClassName }: { nameClassName?: string }) {
  return (
    <span className="flex items-center gap-2 font-heading font-bold">
      {/* Decorative: the name is beside it. */}
      <Image src="/logo.png" alt="" width={32} height={32} />
      <span className={nameClassName}>Rollbound</span>
    </span>
  );
}
