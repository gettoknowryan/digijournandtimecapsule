import "@fontsource-variable/dm-sans/index.css";
import "@fontsource-variable/lora/index.css";
import "@fontsource/caveat/latin-500.css";
import "./style.css";

export const metadata = {
  title: "Tomoni · Digital Journal & Time Capsules",
  description: "Memories made together.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
