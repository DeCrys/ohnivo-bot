"use client";

import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Search, X } from "lucide-react";
import { serverMatchesQuery, type ServerCardData } from "@/lib/server-list";
import { Input } from "@/components/ui/field";
import { GuildCard } from "./guild-card";

export function ServersBrowser({ servers }: { servers: ServerCardData[] }) {
  const t = useTranslations("dashboard");
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const filtered = servers.filter((server) => serverMatchesQuery(server.name, query));

  function clearSearch() {
    setQuery("");
    inputRef.current?.focus();
  }

  return (
    <div className="space-y-4">
      <div className="relative max-w-md">
        <Search
          className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-chalk-500"
          aria-hidden="true"
        />
        <Input
          ref={inputRef}
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t("searchPlaceholder")}
          aria-label={t("searchLabel")}
          className="h-11 rounded-control py-0 pl-10 pr-11 text-[14px] [&::-webkit-search-cancel-button]:hidden"
        />
        {query.length > 0 ? (
          <button
            type="button"
            aria-label={t("searchClear")}
            title={t("searchClear")}
            onClick={clearSearch}
            className="focus-ring absolute right-2 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-control text-chalk-400 transition-colors hover:bg-white/[0.04] hover:text-chalk motion-reduce:transition-none"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        ) : null}
      </div>

      {filtered.length === 0 ? (
        <div className="panel flex flex-col items-center gap-2 px-6 py-12 text-center">
          <Search className="h-5 w-5 text-chalk-500" aria-hidden="true" />
          <h3 className="text-[16px] font-medium text-white">{t("searchEmptyTitle")}</h3>
          <p className="max-w-sm text-[14px] leading-relaxed text-chalk-400">
            {t("searchEmptyBody")}
          </p>
          <button
            type="button"
            onClick={clearSearch}
            className="focus-ring mt-2 inline-flex min-h-11 items-center rounded-control px-3 text-[13px] text-chalk-300 transition-colors hover:text-white motion-reduce:transition-none"
          >
            {t("searchClear")}
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((server) => (
            <GuildCard key={server.id} server={server} />
          ))}
        </div>
      )}

      <p className="pt-1 text-[13px] text-chalk-500" aria-live="polite">
        {t("serversCount", { count: filtered.length })}
      </p>
    </div>
  );
}
