"use client";

import { Search } from "lucide-react";
import type { FormEvent, ReactNode } from "react";
import { Input } from "@/components/ui/Input";
import { messages } from "@/messages/fa";
import { cn } from "@/utils/cn";

export interface SearchInputProps {
  value: string;
  onChange: (value: string) => void;
  onSearch?: (value: string) => void;
  placeholder?: string;
  label?: string;
  filterButton?: ReactNode;
  disabled?: boolean;
  className?: string;
}

export function SearchInput({
  value,
  onChange,
  onSearch,
  placeholder = messages.common.search,
  label,
  filterButton,
  disabled,
  className,
}: SearchInputProps) {
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSearch?.(value.trim());
  };

  return (
    <form
      role="search"
      onSubmit={handleSubmit}
      className={cn("flex items-center gap-2", className)}
    >
      <div className="min-w-0 flex-1">
        <Input
          type="search"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          aria-label={label ?? placeholder}
          startIcon={<Search className="size-4" />}
          disabled={disabled}
          className="rounded-full"
        />
      </div>
      {filterButton}
    </form>
  );
}
