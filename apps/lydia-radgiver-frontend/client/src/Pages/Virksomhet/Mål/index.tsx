import React from "react";
import { Box } from "@navikt/ds-react";
import { IASak } from "../../../domenetyper/domenetyper";
import { IaSakProsess } from "../../../domenetyper/iaSakProsess";
import {
    lagreSamarbeidsmål,
    lagreSykefraværsmål,
    useHentSamarbeidsmål,
    useHentSykefraværsmål,
} from "../../../api/lydia-api/mål";
import {
    erSaksbehandler,
    useHentBrukerinformasjon,
} from "../../../api/lydia-api/bruker";
import { useHentTeam } from "../../../api/lydia-api/team";
import { Måloversikt } from "./Måloversikt";
import { Sykefraværsmåloversikt } from "./Sykefraværsmåloversikt";
import { Samarbeidsmåloversikt } from "./Samarbeidsmåloversikt";
import { Sykefraværsmåldialog } from "./Sykefraværsmåldialog";
import { Samarbeidsmåldialog } from "./Samarbeidsmåldialog";
import { Samarbeidsmål, Sykefraværsmål } from "./målskjema";

type Måldialog = "sykefravær" | "samarbeid";

export default function MålInnhold({
    iaSak,
    samarbeid,
}: {
    iaSak: IASak;
    samarbeid: IaSakProsess;
}) {
    const { data: brukerinformasjon } = useHentBrukerinformasjon();
    const { data: følgere = [] } = useHentTeam(iaSak.saksnummer);
    // Lesebrukere har ikke tilgang til mål for samarbeidet, og ser ikke kortet.
    const kanSeSamarbeidsmål = !!erSaksbehandler(brukerinformasjon);
    const {
        data: sykefraværsmål,
        loading: lasterSykefraværsmål,
        error: feilSykefraværsmål,
        mutate: mutateSykefraværsmål,
    } = useHentSykefraværsmål(iaSak.orgnr, iaSak.saksnummer, samarbeid.id);
    const {
        data: samarbeidsmål,
        loading: lasterSamarbeidsmål,
        error: feilSamarbeidsmål,
        mutate: mutateSamarbeidsmål,
    } = useHentSamarbeidsmål(
        iaSak.orgnr,
        iaSak.saksnummer,
        samarbeid.id,
        kanSeSamarbeidsmål,
    );

    // Dialogen blir stående etter lukking, så lukkeanimasjonen får kjøre.
    const [valgtDialog, setValgtDialog] = React.useState<Måldialog>();
    const [dialogÅpen, setDialogÅpen] = React.useState(false);
    const [dialogversjon, setDialogversjon] = React.useState(0);

    const erEier = iaSak.eidAv === brukerinformasjon?.ident;
    const erFølger =
        erSaksbehandler(brukerinformasjon) &&
        følgere.some((følger) => følger === brukerinformasjon?.ident);
    const eierEllerFølger = erEier || erFølger;
    const samarbeidErAktivt = samarbeid.status === "AKTIV";

    const åpneDialog = (dialog: Måldialog) => {
        setValgtDialog(dialog);
        setDialogversjon((n) => n + 1);
        setDialogÅpen(true);
    };
    // Knappene vises bare i aktive samarbeid, og er deaktivert uten tilgang.
    const åpneSykefraværsdialog = samarbeidErAktivt
        ? () => åpneDialog("sykefravær")
        : undefined;
    const åpneSamarbeidsdialog = samarbeidErAktivt
        ? () => åpneDialog("samarbeid")
        : undefined;

    const lagreSykefravær = async (liste: Sykefraværsmål[]) => {
        const lagret = (
            await lagreSykefraværsmål(
                iaSak.orgnr,
                iaSak.saksnummer,
                samarbeid.id,
                liste,
            )
        ).sykefraværsmål;
        await mutateSykefraværsmål(lagret, { revalidate: false });
        return lagret;
    };

    const lagreSamarbeid = async (liste: Samarbeidsmål[]) => {
        const lagret = (
            await lagreSamarbeidsmål(
                iaSak.orgnr,
                iaSak.saksnummer,
                samarbeid.id,
                liste,
            )
        ).samarbeidsmål;
        await mutateSamarbeidsmål(lagret, { revalidate: false });
        return lagret;
    };

    return (
        <Box paddingBlock="space-24">
            <Måloversikt>
                <Sykefraværsmåloversikt
                    sykefraværsmål={sykefraværsmål ?? []}
                    onÅpneDialog={åpneSykefraværsdialog}
                    deaktivert={!eierEllerFølger}
                    laster={lasterSykefraværsmål}
                    feilmelding={
                        feilSykefraværsmål
                            ? "Kunne ikke hente målene for sykefraværet."
                            : undefined
                    }
                />
                {kanSeSamarbeidsmål && (
                    <Samarbeidsmåloversikt
                        samarbeidsmål={samarbeidsmål ?? []}
                        onÅpneDialog={åpneSamarbeidsdialog}
                        deaktivert={!eierEllerFølger}
                        laster={lasterSamarbeidsmål}
                        feilmelding={
                            feilSamarbeidsmål
                                ? "Kunne ikke hente målene for samarbeidet."
                                : undefined
                        }
                    />
                )}
            </Måloversikt>
            {valgtDialog === "sykefravær" && (
                <Sykefraværsmåldialog
                    key={dialogversjon}
                    open={dialogÅpen}
                    onOpenChange={setDialogÅpen}
                    lagret={sykefraværsmål ?? []}
                    onLagre={lagreSykefravær}
                />
            )}
            {valgtDialog === "samarbeid" && kanSeSamarbeidsmål && (
                <Samarbeidsmåldialog
                    key={dialogversjon}
                    open={dialogÅpen}
                    onOpenChange={setDialogÅpen}
                    lagret={samarbeidsmål ?? []}
                    onLagre={lagreSamarbeid}
                    iaSak={iaSak}
                />
            )}
        </Box>
    );
}
