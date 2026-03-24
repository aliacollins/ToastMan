"use client";

import Link from "next/link";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface CollectionItem {
  id: string;
  name: string;
  description?: string | null;
  _count?: { requests: number };
  requestCount?: number;
  createdAt: string;
}

interface CollectionListProps {
  collections: CollectionItem[];
}

export function CollectionList({ collections }: CollectionListProps) {
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
      {collections.map((collection) => {
        const count =
          collection.requestCount ??
          collection._count?.requests ??
          0;

        return (
          <Link
            key={collection.id}
            href={`/dashboard/collections/${collection.id}`}
          >
            <Card className="transition-colors hover:border-primary/50 hover:shadow-md">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <CardTitle className="text-lg">{collection.name}</CardTitle>
                  <Badge variant="secondary">
                    {count} {count === 1 ? "request" : "requests"}
                  </Badge>
                </div>
                {collection.description && (
                  <CardDescription className="line-clamp-2">
                    {collection.description}
                  </CardDescription>
                )}
              </CardHeader>
              <CardContent>
                <p className="text-xs text-muted-foreground">
                  Created{" "}
                  {new Date(collection.createdAt).toLocaleDateString()}
                </p>
              </CardContent>
            </Card>
          </Link>
        );
      })}
    </div>
  );
}
