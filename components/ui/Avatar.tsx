import Image from "next/image";

/** Round profile picture; shows initials for people without a photo. */
export default function Avatar({ name, photo }: { name: string; photo?: string }) {
  const frame = "h-16 w-16 shrink-0 rounded-full border border-line";
  if (photo) {
    return (
      <Image src={photo} alt={`Portrait of ${name}`} width={64} height={64} unoptimized className={`${frame} object-cover`} />
    );
  }
  const words = name.split(" ");
  return (
    <span aria-hidden="true" className={`${frame} t-label flex items-center justify-center bg-bg text-fg-muted`}>
      {words[0][0]}
      {words[words.length - 1][0]}
    </span>
  );
}
