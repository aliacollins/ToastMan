"use client";

import { Trash2, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface KeyValuePair {
  key: string;
  value: string;
}

interface KeyValueEditorProps {
  pairs: KeyValuePair[];
  onChange: (pairs: KeyValuePair[]) => void;
  addLabel?: string;
}

export function KeyValueEditor({
  pairs,
  onChange,
  addLabel = "Add",
}: KeyValueEditorProps) {
  function handleKeyChange(index: number, newKey: string) {
    const updated = pairs.map((pair, i) =>
      i === index ? { ...pair, key: newKey } : pair
    );
    onChange(updated);
  }

  function handleValueChange(index: number, newValue: string) {
    const updated = pairs.map((pair, i) =>
      i === index ? { ...pair, value: newValue } : pair
    );
    onChange(updated);
  }

  function handleRemove(index: number) {
    const updated = pairs.filter((_, i) => i !== index);
    onChange(updated);
  }

  function handleAdd() {
    onChange([...pairs, { key: "", value: "" }]);
  }

  return (
    <div className="flex flex-col gap-2">
      {pairs.map((pair, index) => (
        <div key={index} className="flex items-center gap-2">
          <Input
            placeholder="Key"
            value={pair.key}
            onChange={(e) => handleKeyChange(index, e.target.value)}
            className="flex-1"
          />
          <Input
            placeholder="Value"
            value={pair.value}
            onChange={(e) => handleValueChange(index, e.target.value)}
            className="flex-1"
          />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => handleRemove(index)}
          >
            <Trash2 className="size-4 text-muted-foreground" />
          </Button>
        </div>
      ))}
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={handleAdd}
        className="w-fit"
      >
        <Plus className="size-4" />
        {addLabel}
      </Button>
    </div>
  );
}
