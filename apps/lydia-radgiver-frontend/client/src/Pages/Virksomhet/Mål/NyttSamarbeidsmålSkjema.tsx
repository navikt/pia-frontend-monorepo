import React from "react";
import {
    Box,
    Button,
    Heading,
    HStack,
    Textarea,
    VStack,
} from "@navikt/ds-react";
import {
    kreverBekreftelse,
    lagreLikevelId,
    MAKS_ANTALL_TEGN_I_MÅL,
    Sjekk,
} from "./målskjema";
import {
    BekreftPersonopplysninger,
    Personopplysningsadvarsel,
    Sjekkfeil,
} from "./Personopplysningsadvarsel";

export function NyttSamarbeidsmålSkjema({
    feltId,
    tekstfeltRef,
    tekst,
    feil,
    sjekk,
    bekreftet,
    onEndre,
    onBekreft,
    onLagre,
    onLagreLikevel,
}: {
    feltId: string;
    tekstfeltRef: React.Ref<HTMLTextAreaElement>;
    tekst: string;
    feil?: string;
    sjekk?: Sjekk;
    bekreftet: boolean;
    onEndre: (tekst: string) => void;
    onBekreft: (bekreftet: boolean) => void;
    onLagre: () => void;
    onLagreLikevel: () => void;
}) {
    const overskriftId = `${feltId}-overskrift`;
    const sjekker = sjekk?.status === "sjekker";
    const visLagreLikevel = kreverBekreftelse(sjekk);
    return (
        <Box
            background="neutral-soft"
            borderRadius="12"
            padding={{ xs: "space-16", md: "space-24" }}
        >
            <VStack gap="space-16">
                <Heading
                    level="2"
                    size="small"
                    id={overskriftId}
                    visuallyHidden
                >
                    Nytt mål for samarbeidet
                </Heading>
                <Textarea
                    ref={tekstfeltRef}
                    id={feltId}
                    label="Beskriv målet"
                    minRows={1}
                    maxLength={MAKS_ANTALL_TEGN_I_MÅL}
                    value={tekst}
                    error={feil}
                    readOnly={sjekker}
                    onChange={(e) => onEndre(e.target.value)}
                />
                {sjekk?.status === "funn" && (
                    <Personopplysningsadvarsel resultat={sjekk.resultat} />
                )}
                {sjekk?.status === "feilet" && <Sjekkfeil />}
                {visLagreLikevel && (
                    <BekreftPersonopplysninger
                        feltId={feltId}
                        bekreftet={bekreftet}
                        onBekreft={onBekreft}
                    />
                )}
                <HStack gap="space-8" align="center" wrap>
                    {!visLagreLikevel && (
                        <Button
                            type="button"
                            size="small"
                            onClick={onLagre}
                            loading={sjekker}
                            aria-describedby={overskriftId}
                        >
                            Lagre
                        </Button>
                    )}
                    {visLagreLikevel && (
                        <Button
                            id={lagreLikevelId(feltId)}
                            type="button"
                            disabled={!bekreftet}
                            size="small"
                            onClick={onLagreLikevel}
                            aria-describedby={overskriftId}
                        >
                            Lagre likevel
                        </Button>
                    )}
                </HStack>
            </VStack>
        </Box>
    );
}
