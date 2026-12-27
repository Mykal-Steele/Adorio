export interface Place {
  top: number;
  // Where the paragraphs that come with a photo start
  slides?: number[];
}

// Which part of the page is at this height, and which of its photos belongs there
export function reading(places: Place[], y: number) {
  const stop = Math.max(
    0,
    places.findLastIndex((place) => place.top <= y),
  );
  const slide = places[stop].slides?.findLastIndex((top) => top <= y) ?? -1;
  return { stop, slide: slide < 0 ? null : slide };
}
