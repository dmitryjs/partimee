const CYRILLIC_TO_LATIN: Record<string, string> = {
  а: "a",
  б: "b",
  в: "v",
  г: "g",
  д: "d",
  е: "e",
  ё: "e",
  ж: "zh",
  з: "z",
  и: "i",
  й: "y",
  к: "k",
  л: "l",
  м: "m",
  н: "n",
  о: "o",
  п: "p",
  р: "r",
  с: "s",
  т: "t",
  у: "u",
  ф: "f",
  х: "h",
  ц: "ts",
  ч: "ch",
  ш: "sh",
  щ: "sch",
  ъ: "",
  ы: "y",
  ь: "",
  э: "e",
  ю: "yu",
  я: "ya",
};

/**
 * Builds a URL-safe slug from a human title (supports Russian transliteration).
 */
export function createSlug(value: string): string {
  const lower = value.trim().toLowerCase();
  let slug = "";

  for (const char of lower) {
    if (char in CYRILLIC_TO_LATIN) {
      slug += CYRILLIC_TO_LATIN[char];
      continue;
    }

    if (/[a-z0-9]/.test(char)) {
      slug += char;
      continue;
    }

    if (/[\s_./\\]+/.test(char) || char === "-") {
      slug += "-";
    }
  }

  slug = slug.replace(/-+/g, "-").replace(/^-+|-+$/g, "").slice(0, 100);

  return slug.length > 0 ? slug : "job";
}
