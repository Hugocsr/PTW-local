import { ChevronDownIcon } from "lucide-react"
import { LANGS, type Lang } from "@/core/i18n"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Flag } from "./Flag"
import { useT } from "./i18n"

/** The two-letter code shown on the trigger. */
const CODE: Record<Lang, string> = { pt: "PT", en: "EN" }
/** Each language in its own name (endonym), so a choice reads the same whatever the current language is. */
const NAME: Record<Lang, string> = { pt: "Português", en: "English" }

/**
 * Language switch for the header, right of the person menu: a globe with the current code and a
 * chevron, opening a menu to pick Português or English. The choice persists via the provider
 * (localStorage), so the whole app stays in the chosen language across reloads.
 */
export function LanguageToggle() {
  const { lang, setLang, t } = useT()
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" className="h-10 shrink-0 gap-1.5 px-2.5 text-xs font-semibold" aria-label={t("app.language")}>
          <Flag lang={lang} />
          {CODE[lang]}
          <ChevronDownIcon className="size-3.5 text-muted-foreground" aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-40">
        <DropdownMenuRadioGroup value={lang} onValueChange={(v) => setLang(v as Lang)}>
          {LANGS.map((option) => (
            <DropdownMenuRadioItem key={option} value={option} className="min-h-11 gap-2 md:min-h-9">
              <Flag lang={option} />
              {NAME[option]}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
