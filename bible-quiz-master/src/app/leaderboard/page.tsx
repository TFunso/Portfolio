import type { Metadata } from "next";
import { Leaderboard } from "@/components/Leaderboard";

export const metadata: Metadata = {
  title: "Weekly Leaderboard",
  description: "One quiz a day, ten questions, the same for everyone. Add up your points and top this week's Bible quiz leaderboard.",
};

export default function LeaderboardPage() {
  return <Leaderboard />;
}
