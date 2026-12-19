import React from "react";
import { HGrid } from "@navikt/ds-react";
import { Sykefraværsmål } from "./målskjema";
import { Måltypekort } from "./Måloversikt";
import { Sykefraværsmålkort } from "./Sykefraværsmålkort";

export function Sykefraværsmåloversikt({
    sykefraværsmål,
    onÅpneDialog,
    deaktivert,
    laster,
    feilmelding,
}: {
    sykefraværsmål: Sykefraværsmål[];
    onÅpneDialog?: () => void;
    deaktivert: boolean;
    laster?: boolean;
    feilmelding?: string;
}) {
    const idPrefiks = React.useId();
    return (
        <Måltypekort
            tittel="Mål for sykefraværet"
            beskrivelse="Her kan du legge til ulike sykefraværsmål partene i samarbeidet ønsker å jobbe mot"
            leggTilTekst="Mål for sykefraværet"
            harMål={sykefraværsmål.length > 0}
            onÅpneDialog={onÅpneDialog}
            deaktivert={deaktivert}
            laster={laster}
            feilmelding={feilmelding}
        >
            <HGrid columns={{ xs: 1, md: 2, lg: 3 }} gap="space-16">
                {sykefraværsmål.map((m) => (
                    <Sykefraværsmålkort
                        key={m.type}
                        idPrefiks={`${idPrefiks}-${m.type}`}
                        mål={m}
                    />
                ))}
            </HGrid>
        </Måltypekort>
    );
}
