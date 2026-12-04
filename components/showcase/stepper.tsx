"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function Stepper({ steps, header, label }: {
  steps: { id: string; title: string; content: ReactNode }[];
  header: ReactNode;
  label: string;
}) {
  const [index, setIndex] = useState(0);

  return (
    <div className="rounded-card bg-surface p-5 min-[821px]:p-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {header}
        </div>
        <div className="flex gap-2">
          <Button disabled={index === 0} onClick={() => setIndex(index - 1)} size="sm" variant="outline">上一步</Button>
          <Button disabled={index === steps.length - 1} onClick={() => setIndex(index + 1)} size="sm">下一步</Button>
        </div>
      </div>

      <ol aria-label={label} className="mt-6 grid grid-cols-7 gap-1">
        {steps.map((item, position) => (
          <li key={item.id}>
            <button aria-current={position === index ? "step" : undefined} className="group flex w-full flex-col gap-2 text-left" onClick={() => setIndex(position)} type="button">
              <span className={cn("block h-1 w-full rounded-full transition-colors duration-500", position <= index ? "bg-foreground" : "bg-surface-muted")} />
              <span className={cn("hidden text-[.6875rem] leading-4 min-[821px]:block", position === index ? "text-foreground" : "text-muted-foreground")}>{item.title}</span>
            </button>
          </li>
        ))}
      </ol>

      {steps[index].content}
    </div>
  );
}
