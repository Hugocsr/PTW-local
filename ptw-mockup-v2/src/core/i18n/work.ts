import type { Dict } from "./types"
import { mergeDicts } from "./translate"
import { workCommonDict } from "./work-common"
import { dashboardDict } from "./work-dashboard"
import { permitDict } from "./work-permit"
import { workFormDict } from "./work-form"
import { workDetailDict } from "./work-detail"
import { workElectricalDict } from "./work-electrical"
import { workDialogsDict } from "./work-dialogs"
import { workListsDict } from "./work-lists"

/**
 * Work area (Dashboard, Quadro, Wall, New permit, permit detail, dialogs, printed sheet). Split into
 * sub-files to stay under the size limit; merged here. Add a sub-dictionary to the list as you create one.
 */
export const workDict: Dict = mergeDicts([
  workCommonDict,
  dashboardDict,
  permitDict,
  workFormDict,
  workDetailDict,
  workElectricalDict,
  workDialogsDict,
  workListsDict,
])
