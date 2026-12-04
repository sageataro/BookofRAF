// Cosmetic strip windows only. Stops and resolved cells always come from native math.
export const wrap = (n, length) => ((n % length) + length) % length;
export function stripAt(source, col) {
  const strips = source?.strips;
  return strips?.length ? strips[col % strips.length] : null;
}
export function stripCell(strip, index) { return { sym: strip[wrap(index, strip.length)], val: 0 }; }
export function windowTop(source, strip, column, stop) {
  const matches = top => column.every((cell, row) => cell.locked || cell.sym === strip[wrap(top + row, strip.length)]);
  const nativeTop = Number.isInteger(stop) ? wrap(stop - (source.anchor ?? 0), strip.length) : null;
  if (nativeTop !== null && matches(nativeTop)) return nativeTop;
  for (let top = 0; top < strip.length; top++) if (matches(top)) return top;
  return null;
}
// A native switch-reel-set currently emits no selected-set identifier. Only infer a source
// when stops AND every visible symbol identify it unambiguously; never draw its lottery here.
export function resolvedSource(mode, board, stops) {
  const sources = [mode?.presentationReels, ...(mode?.presentationReelSets ?? [])].filter(Boolean);
  const matches = sources.filter(source => board.every((column, col) => {
    const strip = stripAt(source, col);
    return strip?.length && Number.isInteger(stops?.[col]) && column.every((cell, row) =>
      !cell.locked && cell.sym === strip[wrap(stops[col] - (source.anchor ?? 0) + row, strip.length)]);
  }));
  return matches.length === 1 ? matches[0] : sources.length === 1 ? sources[0] : null;
}
