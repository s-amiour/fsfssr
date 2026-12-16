"use client";

import Link from "next/link";
import { useState } from "react";
import type { DeckNode } from "@/lib/types";

export function DeckTree({ nodes }: { nodes: DeckNode[] }) {
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());

  const toggle = (path: string) =>
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(path)) next.delete(path);
      else next.add(path);
      return next;
    });

  return <Branch nodes={nodes} collapsed={collapsed} onToggle={toggle} depth={0} />;
}

function Branch({
  nodes,
  collapsed,
  onToggle,
  depth,
}: {
  nodes: DeckNode[];
  collapsed: Set<string>;
  onToggle: (path: string) => void;
  depth: number;
}) {
  return (
    <ul role={depth === 0 ? "tree" : "group"} className={depth > 0 ? "ml-5 border-l border-foreground/10 pl-2" : ""}>
      {nodes.map((node) => {
        const isParent = node.children.length > 0;
        const isOpen = isParent && !collapsed.has(node.path);
        return (
          <li key={node.path} role="treeitem" aria-expanded={isParent ? isOpen : undefined} aria-selected={false}>
            <div className="flex items-center gap-1 rounded-md py-1 pr-2 hover:bg-foreground/5">
              {isParent ? (
                <button
                  type="button"
                  onClick={() => onToggle(node.path)}
                  aria-label={`${isOpen ? "Collapse" : "Expand"} ${node.label}`}
                  className="flex size-6 shrink-0 items-center justify-center rounded font-mono text-sm text-foreground/60 hover:bg-foreground/10 hover:text-foreground"
                >
                  {isOpen ? "−" : "+"}
                </button>
              ) : (
                <span className="size-6 shrink-0" aria-hidden="true" />
              )}
              {node.deck ? (
                <Link
                  href={`/decks/${node.deck.id}`}
                  title={node.deck.description ?? undefined}
                  className="flex min-w-0 items-baseline gap-3 text-sm hover:underline"
                >
                  <span className="truncate">{node.label}</span>
                  {node.deck.subject && (
                    <span className="truncate text-xs text-foreground/50">{node.deck.subject}</span>
                  )}
                </Link>
              ) : (
                <span className="truncate text-sm text-foreground/70">{node.label}</span>
              )}
              {node.deck?.isPublic && (
                <span className="ml-auto rounded-full border border-foreground/15 px-2 text-xs text-foreground/60">public</span>
              )}
            </div>
            {isOpen && <Branch nodes={node.children} collapsed={collapsed} onToggle={onToggle} depth={depth + 1} />}
          </li>
        );
      })}
    </ul>
  );
}
