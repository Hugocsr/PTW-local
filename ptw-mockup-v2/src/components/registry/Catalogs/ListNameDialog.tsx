import { useState } from "react"
import { useRegistry } from "@/registry/store"
import type { OptionList } from "@/registry/types"
import { useT } from "@/components/shell/i18n"
import { FormDialog, TextField } from "../forms"

/** Database size of a list name: 1–120, unique ignoring case. */
const MAX_NAME = 120

/** "Nova lista" (list = null) or "Renomear lista": the name is asked first, so no unnamed list is left behind. */
export function ListNameDialog({ list, onClose, onSave }: { list: OptionList | null; onClose: () => void; onSave: (name: string) => void }) {
  const { t } = useT()
  const { state } = useRegistry()
  const [name, setName] = useState(list?.name ?? "")
  const v = name.trim()
  const problem = !v ? null : v.length > MAX_NAME ? t("cat.maxChars", { n: MAX_NAME })
    : state.optionLists.some((l) => l.id !== list?.id && l.name.trim().toLowerCase() === v.toLowerCase()) ? t("cat.listDup") : null
  return (
    <FormDialog open onOpenChange={(o) => !o && onClose()} title={list ? t("cat.renameListTitle") : t("cat.newListTitle")} description={t("cat.listDialogDesc")}
      valid={!!v && !problem} missing={v ? [] : [t("cat.nameField")]} submitLabel={list ? t("common.save") : t("cat.createList")} onSubmit={() => onSave(v)}>
      <TextField label={t("cat.nameField")} value={name} onChange={setName} placeholder={t("cat.listNamePlaceholder")} error={problem ?? undefined} />
    </FormDialog>
  )
}
