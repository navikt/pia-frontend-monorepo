import { z } from "zod/v4";
import { nyFlytApiBasePath } from "./paths";
import { post } from "./networkRequests";

const personopplysningssjekkResultatSchema = z.object({
    kanInneholdePersonopplysninger: z.boolean(),
    inneholderTall: z.boolean(),
    inneholderEpost: z.boolean(),
    kiStatus: z.enum([
        "FLAGGET",
        "IKKE_FLAGGET",
        "STOPPET_AV_INNHOLDSFILTER",
        "IKKE_VURDERT_AV_KI",
    ]),
});

export type PersonopplysningssjekkResultat = z.infer<
    typeof personopplysningssjekkResultatSchema
>;

export const sjekkPersonopplysninger = (
    orgnummer: string,
    saksnummer: string,
    tekst: string,
) =>
    post(
        `${nyFlytApiBasePath}/virksomhet/${orgnummer}/samarbeidsperiode/${saksnummer}/personopplysningssjekk`,
        personopplysningssjekkResultatSchema,
        { tekst },
    );
