import { AREA_OF, NEAR_OF, region, REGION_OF } from "../core/regions.ts";
import { t } from "../i18n.ts";
import { placeName } from "./names.ts";
/** "Sahara" or "near Paris", and the region */
export const whereIs = (pos: number): [string, string] => { const a = AREA_OF[pos]; return [a ? t(a.name) : t("near {n}", { n: placeName(NEAR_OF[pos]) }), t(region(REGION_OF[pos]).name)]; };
