export const moods = [
  "Happy",
  "Calm",
  "Grateful",
  "Excited",
  "Sad",
  "Reflective",
];
export const faces = ["😊", "😌", "🥰", "🤩", "😔", "💭"];
export const themes = [
  "Polaroid Stories",
  "Letters to Tomorrow",
  "Retro Slambook",
];
export type Entry = {
  category: string;
  id: string;
  created: number;
  title: string;
  body: string;
  mood: string;
  theme: number;
  media: string[];
  sticker: string;
  unlock: number;
  locked?: boolean;
  favorite: boolean;
};
export const blank: Entry = {
  category: "Personal",
  id: "",
  created: 0,
  title: "",
  body: "",
  mood: "Happy",
  theme: 0,
  media: [],
  sticker: "",
  unlock: 0,
  favorite: false,
};
export function day(ms: number) {
  let d = new Date(ms);
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
}
export function samples(): Entry[] {
  let now = Date.now();
  return [
    {
      ...blank,
      id: "shore",
      created: now - 86400000,
      title: "Golden hour by the sea",
      body: "We stayed until the sun disappeared. I want to remember the sound of the waves and how light everything felt.",
      mood: "Calm",
      media: ["/sea.jpg"],
    },
    {
      ...blank,
      id: "small",
      created: now - 3 * 86400000,
      title: "Little things lately",
      body: "Fresh coffee in my favorite mug, a song I forgot I loved, and a long walk home with no rush at all.\n\nMore days like this, please.",
      mood: "Grateful",
      theme: 1,
      sticker: "🌼",
      favorite: true,
    },
    {
      ...blank,
      id: "mountains",
      created: now - 5 * 86400000,
      title: "A weekend away",
      body: "That tiny cabin by the lake looked like something from a postcard. Worth every step up the trail.",
      media: ["/lake.jpg"],
    },
    {
      ...blank,
      id: "future",
      created: now - 7 * 86400000,
      title: "To my future self",
      body: "I hope you still find time for the little things. Take a walk today and call someone you miss.",
      unlock: now + 30 * 86400000,
      theme: 1,
      mood: "Reflective",
    },
  ];
}
