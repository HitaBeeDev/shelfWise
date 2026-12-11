export function coverWidth(count: number) {
  if (count <= 2) return "w-[clamp(6.5rem,19cqw,10rem)]";
  if (count <= 4) return "w-[clamp(6rem,15cqw,8.75rem)]";
  return "w-[clamp(5.25rem,13cqw,7.75rem)]";
}
