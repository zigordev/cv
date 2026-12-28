export function stackLine(stack: string): string {
  return stack.replaceAll(' ·', '\u00a0·').replaceAll('-', '-\u2060');
}
