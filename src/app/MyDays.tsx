"use client";
import { daysOf, fullGram, partOf } from "@/lib/dose";
import { type Mine, useSaved } from "./store";

/** 위에서 짠 양이면 이 통이 며칠 가는지. 짠 적이 없으면 아무것도 적지 않는다. */
export function MyDays({ ml, end = "" }: { ml: number; end?: string }) {
  const mine = useSaved<Mine[]>("log")[0]?.at(-1);
  if (!mine || partOf(mine.mm) >= 0.95) return null;
  const days = daysOf(ml, fullGram("여성") * partOf(mine.mm));
  return <b>내 양이면 {days > 730 ? "2년 넘게" : `${days}일`}{end}</b>;
}
