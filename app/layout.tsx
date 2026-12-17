import "./style.css";
import "katex/dist/katex.min.css";
import { Header } from "../components/site";
export const metadata = { title: "InferenceLab — LLM inference engineering" };
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Header />
        {children}
      </body>
    </html>
  );
}
