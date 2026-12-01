"use client";

import { useEffect, useId, useRef, useState } from "react";
import { searchCities, type CityRecord } from "@/lib/cities";
import { CloseIcon, MapPinIcon } from "@/components/ui/Icons";

interface CityAutocompleteProps {
  value: string;
  onSelect: (city: CityRecord | null) => void;
  placeholder?: string;
  label?: string;
}

export default function CityAutocomplete({
  value,
  onSelect,
  placeholder = "Search city (e.g. Toronto, Ottawa)...",
  label = "City",
}: CityAutocompleteProps) {
  const inputId = useId();
  const hintId = `${inputId}-hint`;
  const containerRef = useRef<HTMLDivElement>(null);

  const [inputValue, setInputValue] = useState(value);
  const [isOpen, setIsOpen] = useState(false);
  const [unmatchedHint, setUnmatchedHint] = useState(false);

  const displayValue = isOpen ? inputValue : value;
  const results = displayValue ? searchCities(displayValue, 12) : [];

  const findExactCityMatch = (raw: string): CityRecord | undefined => {
    const normalized = raw.trim().toLowerCase();
    if (!normalized) return undefined;
    return searchCities(normalized, 12).find(
      (item) => item.name.toLowerCase() === normalized,
    );
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const selectResult = (item: CityRecord) => {
    setInputValue(item.name);
    setIsOpen(false);
    setUnmatchedHint(false);
    onSelect(item);
  };

  const handleClear = () => {
    setInputValue("");
    setIsOpen(false);
    setUnmatchedHint(false);
    onSelect(null);
  };

  const showDropdown = isOpen && displayValue.length > 0;

  return (
    <div ref={containerRef} className="relative">
      <label
        htmlFor={inputId}
        className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-[#444655] mb-1.5"
      >
        {label}
      </label>

      <div className="relative flex items-center">
        <MapPinIcon className="w-4 h-4 text-[#747687] absolute left-3.5 pointer-events-none" />
        <input
          id={inputId}
          type="text"
          value={displayValue}
          aria-describedby={unmatchedHint ? hintId : undefined}
          onChange={(e) => {
            const next = e.target.value;
            setInputValue(next);
            setIsOpen(true);
            setUnmatchedHint(false);
            if (value) {
              onSelect(null);
            }
          }}
          onFocus={() => {
            setInputValue(value);
            setUnmatchedHint(false);
            if ((value || inputValue).trim().length > 0) {
              setIsOpen(true);
            }
          }}
          onBlur={() => {
            const exact = findExactCityMatch(inputValue);
            if (exact) {
              selectResult(exact);
            } else if (inputValue.trim().length > 0 && !value) {
              setUnmatchedHint(true);
            }
            setIsOpen(false);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && isOpen) {
              const exact = findExactCityMatch(inputValue) ?? results[0];
              if (exact) {
                e.preventDefault();
                selectResult(exact);
              }
            }
          }}
          placeholder={placeholder}
          autoComplete="off"
          className="w-full pl-10 pr-9 py-2.5 text-sm rounded-xl border border-[#EAE5DE] bg-[#F9F2ED] text-[#1D1B18] placeholder:text-[#747687] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0038C4]/20 focus:border-[#0038C4] transition-all"
        />

        {displayValue && (
          <button
            type="button"
            onClick={handleClear}
            aria-label="Clear city selection"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#747687] hover:text-[#1D1B18] p-1 rounded-full hover:bg-[#EAE5DE]/60 transition-colors"
          >
            <CloseIcon className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {unmatchedHint && (
        <p id={hintId} className="mt-1 text-[11px] text-[#B45309]">
          Please select a matching city from the dropdown list.
        </p>
      )}

      {showDropdown && (
        <ul className="absolute z-30 mt-1.5 max-h-60 w-full overflow-auto rounded-2xl border border-[#EAE5DE] bg-white shadow-xl py-1.5 text-sm">
          {results.length === 0 ? (
            <li className="px-4 py-2.5 text-[#747687] font-mono text-xs">
              No matching cities
            </li>
          ) : (
            results.map((item) => (
              <li
                key={item.geonameid}
                onMouseDown={(e) => {
                  e.preventDefault();
                  selectResult(item);
                }}
                className="cursor-pointer px-4 py-2 text-[#1D1B18] hover:bg-[#F9F2ED] hover:text-[#0038C4] font-medium transition-colors flex items-center justify-between"
              >
                <span>{item.name}</span>
                {item.subcountry && (
                  <span className="font-mono text-[11px] text-[#747687]">
                    {item.subcountry}
                  </span>
                )}
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
}
