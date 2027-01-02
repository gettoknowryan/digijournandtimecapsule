export const Page = {
  Diary: 0,
  Calendar: 1,
  Capsules: 2,
  Bookmarks: 3,
} as const;

export const pages = [
  {
    id: Page.Diary,
    section: "journal",
    label: "My Diary",
    japanese: "日記",
    heading: "Recent entries",
  },
  {
    id: Page.Calendar,
    section: "calendar",
    label: "Calendar",
    japanese: "暦",
    heading: "Month entries",
  },
  {
    id: Page.Capsules,
    section: "capsules",
    label: "Time Capsules",
    japanese: "タイムカプセル",
    heading: "My letters",
  },
  {
    id: Page.Bookmarks,
    section: "bookmarks",
    label: "Bookmarks",
    japanese: "しおり",
    heading: "Saved entries",
  },
];
