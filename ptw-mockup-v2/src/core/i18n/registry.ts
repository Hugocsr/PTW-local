import type { Dict } from "./types"
import { mergeDicts } from "./translate"
import { appearanceDict } from "./registry-appearance"
import { templatesDict } from "./registry-templates"
import { templatesDetailDict } from "./registry-templates-detail"
import { groupsDict } from "./registry-groups"
import { profilesDict } from "./registry-profiles"
import { delegationsDict } from "./registry-delegations"
import { catalogsDict } from "./registry-catalogs"
import { assetsDict } from "./registry-assets"
import { usersDict } from "./registry-users"
import { inputsDict } from "./registry-inputs"
import { flowDict } from "./registry-flow"
import { importDict } from "./registry-import"

/**
 * Registry area (assets, people, templates, catalogs, groups, profiles, delegations, integrations,
 * company). Split into sub-files to stay under the size limit; merged here. Add a sub-dictionary to
 * the list as you create one.
 */
export const registryDict: Dict = mergeDicts([
  appearanceDict,
  templatesDict,
  templatesDetailDict,
  groupsDict,
  profilesDict,
  delegationsDict,
  catalogsDict,
  assetsDict,
  usersDict,
  inputsDict,
  flowDict,
  importDict,
])
