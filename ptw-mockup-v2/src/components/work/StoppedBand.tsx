import { OctagonXIcon } from "lucide-react"
import { awaitsResume } from "@/core/stopResume"
import { dayOf, dmHms, hms } from "@/core/time"
import type { Permit } from "@/permit/types"

/** Stopped work, said first and edge to edge (red, icon + words): a Parar not yet resumed. After the Retomada
 *  the work is no longer stopped: the state block says it waits for the new Aceite no campo. */
export function isStopped(permit: Permit, serverDown: boolean) {
  return !serverDown && awaitsResume(permit)
}

export function StoppedBand({ permit, today }: { permit: Pick<Permit, "holdReason" | "holdAt">; /** The unit's day (YYYY-MM-DD). */ today: string }) {
  // The time alone when it stopped today; with the date when it was another day.
  const when = permit.holdAt ? (dayOf(permit.holdAt) === today ? hms(permit.holdAt) : dmHms(permit.holdAt)) : ""
  return (
    <div role="alert" className="-mx-4 -mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 bg-st-stop-solid px-4 py-3 text-white md:-mx-6 md:-mt-6 md:px-6 lg:-mx-8 lg:px-8">
      <OctagonXIcon className="size-6 shrink-0" aria-hidden />
      <strong className="type-alarm">Trabalho parado</strong>
      <span className="type-body">{permit.holdReason ?? "Aguarda Retomada."}{when ? ` · ${when}` : ""}</span>
    </div>
  )
}
