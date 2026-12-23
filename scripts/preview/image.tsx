// Preview shim for next/image: a plain image with a path relative to the page.
type Props = { src: string; alt: string; width: number; height: number; className?: string; unoptimized?: boolean };

export default function Image({ src, alt, width, height, className }: Props) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src.replace(/^\//, "")} alt={alt} width={width} height={height} className={className} />;
}
