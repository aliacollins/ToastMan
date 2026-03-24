"use client";

import { useEffect, useState } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface Environment {
  id: string;
  name: string;
  variables: Record<string, string>;
}

interface EnvironmentSelectorProps {
  selectedId: string | null;
  onSelect: (id: string | null) => void;
}

const NO_ENVIRONMENT_VALUE = "__none__";

export function EnvironmentSelector({
  selectedId,
  onSelect,
}: EnvironmentSelectorProps) {
  const [environments, setEnvironments] = useState<Environment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchEnvironments() {
      try {
        const res = await fetch("/api/environments");
        if (res.ok) {
          const data = await res.json();
          setEnvironments(data);
        }
      } catch {
        // Silently handle fetch errors
      } finally {
        setLoading(false);
      }
    }

    fetchEnvironments();
  }, []);

  return (
    <Select
      value={selectedId ?? NO_ENVIRONMENT_VALUE}
      onValueChange={(value) =>
        onSelect(value === NO_ENVIRONMENT_VALUE ? null : value)
      }
      disabled={loading}
    >
      <SelectTrigger className="w-[220px]">
        <SelectValue placeholder="Select environment" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={NO_ENVIRONMENT_VALUE}>No Environment</SelectItem>
        {environments.map((env) => (
          <SelectItem key={env.id} value={env.id}>
            {env.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export type { Environment };
