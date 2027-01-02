import type { Entry } from "@/types/Entry";
import { day, today } from "@/utils/journal";

export const samples: Entry[] = [
  "An evening in Gion",
  "First blossoms",
  "Dusk over Fuji",
  "A space of my own",
  "Before the world wakes",
  "Flowers on the way home",
  "Dear future me",
].map((title, i) => ({
  title,
  id: +today - [0, 1, 3, 5, 6, 9, 14][i] * day,
  body: [
    "The lanterns were just coming on as we turned down the little street. I could hear the soft clatter of dishes behind a curtain.",
    "The first sakura opened by the river this morning. We stood under the branches until our tea went cold.",
    "On the train home to Kyoto, the sky turned the softest shade of pink. We stayed until the last bit of light disappeared.",
    "Finally finished setting up my little corner by the window.",
    "I set my alarm early for our walk. Mugi had other plans and fell asleep beside my books.",
    "Stopped by the flower stand after class and picked up a bunch for Mom.",
    "I hope you still take the long way home.",
  ][i],
  mood: [0, 1, 2, 4, 0, 3, 2][i],
  photo: i === 6 ? "" : "assets/" + (i < 3 ? "jp" : "") + i + ".jpg",
  star: i === 1,
  finish: i === 6 ? 1 : undefined,
  unlock: i === 6 ? +today + 30 * day : undefined,
}));
samples.push({
  title: "A letter from spring",
  id: +today - 90 * day,
  body: "Remember the day we took the wrong train and found a whole riverbank in bloom? I hope you still leave room for little detours.",
  photo: "assets/jp1.jpg",
  mood: 3,
  finish: 0,
  unlock: +today - day,
  theme: "letters",
});
