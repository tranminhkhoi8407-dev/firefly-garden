import type { Book } from "./types";
import { r2Story } from "./r2Story";

// Presentation-only registrations never replace a live or differently colored input.
const registrations = [
  {
    id: "authored-ribbon-r2",
    matches: (book: Book) => {
      const story = book.stories.en;
      if (
        !book.id.startsWith("sample-") ||
        book.result.mode !== "demo" ||
        book.result.scan.species !== "dog" ||
        book.result.scan.color !== "brown" ||
        story?.main_id !== "bobo" ||
        story.supporting_id !== "pip"
      ) {
        return false;
      }
      if (story.pages.length === 11 && book.id.includes("dog-brown")) {
        return true;
      }
      return (
        story.pages.length === 8 &&
        r2Story.en.pages.every((expected) => {
          const page = story.pages.find((p) => p.number === expected.number);
          return (
            page?.area_id === expected.area_id &&
            page.segments.length === expected.segments.length &&
            expected.segments.every(
              (s, i) =>
                page.segments[i].id === s.id &&
                page.segments[i].speaker === s.speaker &&
                page.segments[i].text === s.text,
            )
          );
        })
      );
    },
  },
];
export function presentationFor(book: Book) {
  return (
    registrations.find((registration) => registration.matches(book))?.id ?? null
  );
}
export const sprite = (name: string) => `/art/r3/${name}.webp`;
export const sceneBackdrop = (name: string) => `/art/scenes/${name}.webp`;
export const friendSprite = (id: string, greet = false) =>
  sprite(`${id}-${greet ? 2 : 1}`);
