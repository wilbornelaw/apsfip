"use client";

import * as React from "react";
import { Check, ChevronsUpDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import type { WorkRow } from "@/lib/db/types";
import { formatWorkTypeLabel } from "@/lib/works";

export function WorkMultiSelect(props: {
  works: WorkRow[];
  value: string[];
  onChange: (value: string[]) => void;
}) {
  const [open, setOpen] = React.useState(false);

  const selectedTitles = props.works
    .filter((w) => props.value.includes(w.id))
    .map((w) => w.title);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" className="w-full justify-between">
          {selectedTitles.length ? (
            <span className="truncate">{selectedTitles.join(", ")}</span>
          ) : (
            <span className="text-muted-foreground">Select work(s) (optional)...</span>
          )}
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
        <Command>
          <CommandInput placeholder="Search works..." />
          <CommandList>
            <CommandEmpty>No work found.</CommandEmpty>
            <CommandGroup>
              {props.works.map((w) => {
                const checked = props.value.includes(w.id);
                return (
                  <CommandItem
                    key={w.id}
                    value={`${w.title} ${w.work_type} ${w.author ?? ""}`}
                    onSelect={() => {
                      const next = checked
                        ? props.value.filter((id) => id !== w.id)
                        : [...props.value, w.id];
                      props.onChange(next);
                    }}
                  >
                    <Check className={cn("mr-2 h-4 w-4", checked ? "opacity-100" : "opacity-0")} />
                    <span className="truncate">{w.title}</span>
                    <span className="ml-auto text-xs text-muted-foreground">
                      {formatWorkTypeLabel(w.work_type)}
                    </span>
                  </CommandItem>
                );
              })}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
