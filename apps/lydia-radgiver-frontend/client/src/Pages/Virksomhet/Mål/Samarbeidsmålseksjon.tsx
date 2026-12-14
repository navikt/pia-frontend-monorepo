import React from "react";
import { BodyShort, Box, Heading, VStack } from "@navikt/ds-react";
import { IASak } from "../../../domenetyper/domenetyper";
import { Lagringsfeil } from "./Lagringsfeil";
import { MålDialog } from "./MålDialog";
import {
    FEILMELDINGER,
    kiAdvarsel,
    lagIdPrefiks,
    nyttSamarbeidsmålFeltId,
    oppdaterSamarbeidsmålutkast,
    redigerKnappId,
    Samarbeidsmål,
    samarbeidsmålFeltId,
    Samarbeidsmålutkast,
    Sjekk,
    tilSamarbeidsmål,
    tilSamarbeidsmålutkast,
    tomtSamarbeidsmål,
} from "./målskjema";
import { NyttSamarbeidsmålSkjema } from "./NyttSamarbeidsmålSkjema";
import { Samarbeidsmålkort } from "./Samarbeidsmålkort";
import { Status, Statusmelding } from "./Statusmelding";
import { sjekkTekst } from "./tekstsjekk";

export function Samarbeidsmålseksjon({
    open,
    onOpenChange,
    lagret,
    onLagre,
    iaSak,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    lagret: Samarbeidsmål[];
    onLagre: (liste: Samarbeidsmål[]) => Promise<Samarbeidsmål[]>;
    iaSak: IASak;
}) {
    const idPrefiks = lagIdPrefiks(React.useId());
    const nyttSamarbeidsmålId = nyttSamarbeidsmålFeltId(idPrefiks);
    const samarbeidsmålListeRef = React.useRef<HTMLHeadingElement>(null);
    const nyttSamarbeidsmålRef = React.useRef<HTMLTextAreaElement>(null);

    const [samarbeidsmål, setSamarbeidsmål] = React.useState<
        Samarbeidsmålutkast[]
    >(() => lagret.map(tilSamarbeidsmålutkast));
    const nyesteSamarbeidsmål = React.useRef(samarbeidsmål);
    const [redigertKortLagres, setRedigertKortLagres] = React.useState(false);
    const [nyttSamarbeidsmål, setNyttSamarbeidsmål] = React.useState("");
    const [nyttSamarbeidsmålfeil, setNyttSamarbeidsmålfeil] =
        React.useState<string>();
    const [nyttSjekk, setNyttSjekk] = React.useState<Sjekk>();
    const [nyttBekreftet, setNyttBekreftet] = React.useState(false);
    const [samarbeidskort, setSamarbeidskort] = React.useState<{
        nøkkel: string;
        tekst: string;
        feil?: string;
        sjekk?: Sjekk;
        bekreftet: boolean;
    }>();

    const [statusmelding, setStatusmelding] = React.useState<Status>();
    const [fokusmål, setFokusmål] = React.useState<{ id: string }>();
    const [lagringFeilet, setLagringFeilet] = React.useState(false);
    const lagrer = React.useRef(false);
    const [venterPåLagring, setVenterPåLagring] = React.useState(false);

    React.useEffect(() => {
        if (fokusmål) document.getElementById(fokusmål.id)?.focus();
    }, [fokusmål]);

    const harUlagrede =
        nyttSamarbeidsmål.trim() !== "" || samarbeidskort !== undefined;
    const sjekker =
        nyttSjekk?.status === "sjekker" ||
        samarbeidskort?.sjekk?.status === "sjekker";

    // Én lagring om gangen, så et dobbeltklikk ikke lagrer samme mål to ganger.
    const lagreEnOmGangen = async (lagre: () => Promise<void>) => {
        if (lagrer.current) return false;
        lagrer.current = true;
        setVenterPåLagring(true);
        try {
            await lagre();
            setLagringFeilet(false);
            return true;
        } catch {
            setLagringFeilet(true);
            setStatusmelding(undefined);
            return false;
        } finally {
            lagrer.current = false;
            setVenterPåLagring(false);
        }
    };

    const lagreSamarbeidsmål = (
        endre: (liste: Samarbeidsmålutkast[]) => Samarbeidsmålutkast[],
    ) =>
        lagreEnOmGangen(async () => {
            const liste = endre(nyesteSamarbeidsmål.current);
            const svar = await onLagre(liste.map(tilSamarbeidsmål));
            const oppdatert = oppdaterSamarbeidsmålutkast(liste, svar);
            nyesteSamarbeidsmål.current = oppdatert;
            setSamarbeidsmål(oppdatert);
        });

    const startSamarbeidsredigering = (nøkkel: string) => {
        const mål = samarbeidsmål.find((m) => m.nøkkel === nøkkel);
        if (!mål) return;
        setSamarbeidskort({
            nøkkel,
            tekst: mål.mål,
            bekreftet: false,
        });
        setFokusmål({ id: samarbeidsmålFeltId(idPrefiks, nøkkel) });
    };

    const avsluttSamarbeidsredigering = (nøkkel: string) => {
        setSamarbeidskort(undefined);
        setFokusmål({
            id: redigerKnappId(samarbeidsmålFeltId(idPrefiks, nøkkel)),
        });
    };

    const endreSamarbeidskort = (tekst: string) =>
        setSamarbeidskort(
            (k) =>
                k && {
                    ...k,
                    tekst,
                    feil: undefined,
                    sjekk: undefined,
                    bekreftet: false,
                },
        );

    const bekreftSamarbeidskort = (bekreftet: boolean) =>
        setSamarbeidskort((k) => k && { ...k, bekreftet });

    const lagreRedigertSamarbeidsmål = async (
        nøkkel: string,
        likevel = false,
    ) => {
        if (!samarbeidskort) return;
        if (likevel && !samarbeidskort.bekreftet) return;
        const tekst = samarbeidskort.tekst.trim();
        if (tekst === "") {
            setSamarbeidskort(
                (k) => k && { ...k, feil: FEILMELDINGER.tomtSamarbeidsmål },
            );
            setFokusmål({ id: samarbeidsmålFeltId(idPrefiks, nøkkel) });
            return;
        }
        const uendret =
            samarbeidsmål.find((m) => m.nøkkel === nøkkel)?.mål === tekst;
        if (!uendret) {
            setRedigertKortLagres(true);
            try {
                if (!likevel) {
                    setSamarbeidskort(
                        (k) => k && { ...k, sjekk: { status: "sjekker" } },
                    );
                    const sjekk = await sjekkTekst(iaSak, tekst);
                    setSamarbeidskort((k) => k && { ...k, sjekk });
                    if (sjekk) {
                        setFokusmål({
                            id: samarbeidsmålFeltId(idPrefiks, nøkkel),
                        });
                        return;
                    }
                }
                const advarsel = kiAdvarsel(
                    likevel ? samarbeidskort.sjekk : undefined,
                );
                const lagret = await lagreSamarbeidsmål((liste) =>
                    liste.map((m) =>
                        m.nøkkel === nøkkel
                            ? { ...m, mål: tekst, ...advarsel }
                            : m,
                    ),
                );
                if (!lagret) return;
            } finally {
                setRedigertKortLagres(false);
            }
        }
        setStatusmelding("Lagret");
        avsluttSamarbeidsredigering(nøkkel);
    };

    const leggTilSamarbeidsmål = async (likevel = false) => {
        if (likevel && !nyttBekreftet) return;
        const tekst = nyttSamarbeidsmål.trim();
        if (tekst === "") {
            setNyttSamarbeidsmålfeil(FEILMELDINGER.tomtSamarbeidsmål);
            nyttSamarbeidsmålRef.current?.focus();
            return;
        }
        if (!likevel) {
            setNyttSjekk({ status: "sjekker" });
            const sjekk = await sjekkTekst(iaSak, tekst);
            setNyttSjekk(sjekk);
            if (sjekk) {
                setFokusmål({ id: nyttSamarbeidsmålId });
                return;
            }
        }
        const lagret = await lagreSamarbeidsmål((liste) => [
            ...liste,
            {
                ...tomtSamarbeidsmål(),
                mål: tekst,
                ...kiAdvarsel(likevel ? nyttSjekk : undefined),
            },
        ]);
        if (!lagret) return;
        setStatusmelding("Lagret");
        setNyttSamarbeidsmål("");
        setNyttSjekk(undefined);
        setNyttBekreftet(false);
        setNyttSamarbeidsmålfeil(undefined);
    };

    const slettSamarbeidsmål = async (nøkkel: string) => {
        const slettet = await lagreSamarbeidsmål((liste) =>
            liste.filter((m) => m.nøkkel !== nøkkel),
        );
        if (!slettet) return;
        setSamarbeidskort((k) => (k?.nøkkel === nøkkel ? undefined : k));
        setStatusmelding("Slettet");
        if (nyesteSamarbeidsmål.current.length === 0) {
            nyttSamarbeidsmålRef.current?.focus();
        } else {
            samarbeidsmålListeRef.current?.focus();
        }
    };

    const kort = samarbeidskort && {
        nøkkel: samarbeidskort.nøkkel,
        tekst: samarbeidskort.tekst,
        feil: samarbeidskort.feil,
        sjekk: samarbeidskort.sjekk,
        bekreftet: samarbeidskort.bekreftet,
    };

    return (
        <MålDialog
            tittel="Legg til mål for samarbeidet"
            beskrivelse="Her kan du beskrive hvilke mål dere ønsker å oppnå gjennom samarbeidet. Beskriv hvert mål så konkret som mulig og lag heller flere mål enn ett langt. Når du lagrer, bruker vi KI til å sjekke at teksten ikke inneholder personopplysninger eller annen informasjon som ikke bør lagres."
            open={open}
            onOpenChange={onOpenChange}
            harUlagrede={harUlagrede}
            kanLukkes={!sjekker && !venterPåLagring}
        >
            <VStack gap="space-16">
                <NyttSamarbeidsmålSkjema
                    feltId={nyttSamarbeidsmålId}
                    tekstfeltRef={nyttSamarbeidsmålRef}
                    tekst={nyttSamarbeidsmål}
                    feil={nyttSamarbeidsmålfeil}
                    sjekk={nyttSjekk}
                    bekreftet={nyttBekreftet}
                    onEndre={(tekst) => {
                        setNyttSamarbeidsmål(tekst);
                        setNyttSamarbeidsmålfeil(undefined);
                        setNyttSjekk(undefined);
                        setNyttBekreftet(false);
                    }}
                    onBekreft={setNyttBekreftet}
                    onLagre={() => leggTilSamarbeidsmål()}
                    onLagreLikevel={() => leggTilSamarbeidsmål(true)}
                />
                <Statusmelding status={statusmelding} />
                {samarbeidsmål.length > 0 && (
                    <Box paddingBlock="space-24 space-0">
                        <VStack gap="space-16">
                            <Heading
                                level="3"
                                size="small"
                                ref={samarbeidsmålListeRef}
                                tabIndex={-1}
                            >
                                Mål for samarbeidet
                                <BodyShort as="span" visuallyHidden>
                                    mål som er lagt til
                                </BodyShort>
                            </Heading>
                            <VStack gap="space-12">
                                {samarbeidsmål.map((m) => (
                                    <Samarbeidsmålkort
                                        key={m.nøkkel}
                                        feltId={samarbeidsmålFeltId(
                                            idPrefiks,
                                            m.nøkkel,
                                        )}
                                        mål={m.mål}
                                        flagget={m.lagretMedKiAdvarsel}
                                        funn={m.funn}
                                        redigerDeaktivert={redigertKortLagres}
                                        onRediger={() =>
                                            startSamarbeidsredigering(m.nøkkel)
                                        }
                                        onSlett={() =>
                                            slettSamarbeidsmål(m.nøkkel)
                                        }
                                        redigering={
                                            kort?.nøkkel === m.nøkkel
                                                ? {
                                                      ...kort,
                                                      onEndre:
                                                          endreSamarbeidskort,
                                                      onBekreft:
                                                          bekreftSamarbeidskort,
                                                      onLagre: () =>
                                                          lagreRedigertSamarbeidsmål(
                                                              m.nøkkel,
                                                          ),
                                                      onLagreLikevel: () =>
                                                          lagreRedigertSamarbeidsmål(
                                                              m.nøkkel,
                                                              true,
                                                          ),
                                                      onAvbryt: () =>
                                                          avsluttSamarbeidsredigering(
                                                              m.nøkkel,
                                                          ),
                                                  }
                                                : undefined
                                        }
                                    />
                                ))}
                            </VStack>
                        </VStack>
                    </Box>
                )}
                {lagringFeilet && <Lagringsfeil />}
            </VStack>
        </MålDialog>
    );
}
