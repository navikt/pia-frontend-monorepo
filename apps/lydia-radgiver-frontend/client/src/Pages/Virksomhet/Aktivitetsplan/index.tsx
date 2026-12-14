import { useHentSalesforceAktiviteter } from "../../../api/lydia-api/nyFlyt";
import {
    IASak,
    Møtestatus,
    sfMøteStatusEnum,
} from "../../../domenetyper/domenetyper";
import { IaSakProsess } from "../../../domenetyper/iaSakProsess";
import {
    BodyLong,
    BodyShort,
    Box,
    Button,
    Heading,
    HStack,
    InfoCard,
    ProgressBar,
    Tag,
    Tooltip,
    VStack,
} from "@navikt/ds-react";
import { erSammeDato, lokalDato } from "../../../util/dato";
import styles from "./aktivitetsplan.module.scss";
import { useMemo } from "react";
import { sammenlignFlere, sammenlignPå } from "../../../util/sortering";
import { QuestionmarkCircleIcon } from "@navikt/aksel-icons";
import {
    erSaksbehandler,
    useHentBrukerinformasjon,
} from "../../../api/lydia-api/bruker";

type SalesforceAktiviteterProps = {
    iaSak: IASak;
    samarbeid: IaSakProsess;
};

const hvisFinnes = <U, T>(ting: U | null | undefined, f: (u: U) => T) =>
    ting === null || ting === undefined ? null : f(ting);

export default function Aktivitetsplan({
    iaSak,
    samarbeid,
}: SalesforceAktiviteterProps) {
    const { data: brukerInfo } = useHentBrukerinformasjon();
    const harTilgang = erSaksbehandler(brukerInfo);

    return (
        <Box paddingBlock={"space-16"}>
            <HStack gap={"space-4"}>
                <Heading
                    id={"aktivitetsplan-overskrift"}
                    level={"3"}
                    size={"medium"}
                >
                    Aktiviteter
                </Heading>
                <Tooltip content="Alle møter i samarbeidet importeres automatisk fra Salesforce">
                    <Button
                        size={"small"}
                        variant={"tertiary-neutral"}
                        icon={<QuestionmarkCircleIcon aria-hidden />}
                    />
                </Tooltip>
            </HStack>
            <BodyLong>
                Her vises alle planlagte og gjennomførte møter i samarbeidet
            </BodyLong>
            {harTilgang ? (
                <AktivitetsplanInnhold iaSak={iaSak} samarbeid={samarbeid} />
            ) : (
                <InfoCard style={{ marginTop: "16px" }}>
                    <InfoCard.Header>
                        <InfoCard.Title>Mangler tilgang</InfoCard.Title>
                    </InfoCard.Header>
                    <InfoCard.Content>
                        Lesebrukere har ikke tilgang til å se aktiviteter
                        importert fra Salesforce.
                    </InfoCard.Content>
                </InfoCard>
            )}
        </Box>
    );
}

function AktivitetsplanInnhold({
    iaSak,
    samarbeid,
}: {
    iaSak: IASak;
    samarbeid: IaSakProsess;
}) {
    const { data: salesforceAktiviteter } = useHentSalesforceAktiviteter(
        iaSak.orgnr,
        iaSak.saksnummer,
        samarbeid.id,
    );
    const sorterteMøter = useMemo(
        () =>
            salesforceAktiviteter?.toSorted(
                sammenlignFlere(
                    sammenlignPå((m) => m.møteStart, true),
                    sammenlignPå((m) => m.møteSlutt, true),
                ),
            ) ?? [],
        [salesforceAktiviteter],
    );

    const totaltAntallMøter = sorterteMøter.length;
    const gjennomførteMøter = sorterteMøter.filter(
        (møte) => møte.møteStatus === sfMøteStatusEnum.enum.GJENNOMFØRT,
    ).length;
    const planlagteMøter = totaltAntallMøter - gjennomførteMøter;

    const førsteMøte = sorterteMøter[sorterteMøter.length - 1];
    const sisteMøte = sorterteMøter[0];

    return (
        <Box
            as="section"
            aria-labelledby={"aktivitetsplan-overskrift"}
            tabIndex={sorterteMøter.length ? 0 : undefined}
            className={styles.salesforceAktiviteterBoks}
            background={"default"}
            borderColor={"neutral-subtle"}
            borderWidth={"1"}
            borderRadius={"8"}
            padding={"space-24"}
        >
            {" "}
            {!sorterteMøter.length ? (
                <>
                    <Heading size={"small"}>Aktivitetsplan</Heading>
                    <BodyShort style={{ marginBottom: "24px" }}>
                        Aktiviteter importeres automatisk fra Salesforce
                    </BodyShort>
                    <em>Ingen aktiviteter planlagt</em>
                </>
            ) : (
                <VStack gap={"space-48"}>
                    <div>
                        <HStack
                            id="progress-bar-label-small"
                            justify={"space-between"}
                        >
                            <p>Gjennomførte møter ({gjennomførteMøter})</p>
                            <p>Planlagte møter ({planlagteMøter})</p>
                        </HStack>
                        <ProgressBar
                            value={gjennomførteMøter}
                            valueMax={totaltAntallMøter}
                            size="large"
                            aria-labelledby="progress-bar-label-small"
                        />
                        <HStack justify={"space-between"}>
                            <p>{lokalDato(førsteMøte.møteStart)}</p>
                            <p>{lokalDato(sisteMøte.møteSlutt)}</p>
                        </HStack>
                    </div>
                    <table className={styles.aktiviteterTabell}>
                        <thead className={styles.noWrap}>
                            <tr>
                                <th scope="col">Emne</th>
                                <th scope={"col"}>Dato</th>
                                <th scope={"col"}>Status</th>
                                <th scope={"col"}>Rådgiver</th>
                            </tr>
                        </thead>
                        <tbody>
                            {sorterteMøter.map((møte) => (
                                <tr key={møte.id}>
                                    <td style={{ minWidth: "15rem" }}>
                                        {møte.emne ?? "–"}
                                    </td>
                                    <td>
                                        <span className={styles.noWrap}>
                                            {datoEllerDatoer(
                                                møte.møteStart,
                                                møte.møteSlutt,
                                            )}
                                        </span>
                                    </td>
                                    <td>
                                        <StatusTag status={møte.møteStatus} />
                                    </td>
                                    <td>
                                        {møte.rådgiver?.navn ??
                                            hvisFinnes(
                                                møte.rådgiver?.navIdent,
                                                (u) => `${u} (mangler navn)`,
                                            ) ??
                                            "–––"}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </VStack>
            )}
        </Box>
    );
}

function StatusTag({ status }: { status: Møtestatus }) {
    const fellesProps = {
        variant: "moderate",
        size: "small",
    } as const;
    if (status === "PLANLAGT") {
        return (
            <Tag data-color={"neutral"} {...fellesProps}>
                Planlagt
            </Tag>
        );
    }
    if (status === "GJENNOMFØRT") {
        return (
            <Tag data-color={"success"} {...fellesProps}>
                Gjennomført
            </Tag>
        );
    }
}

function datoEllerDatoer(møteStart: Date, møteSlutt: Date) {
    if (erSammeDato(møteStart, møteSlutt)) return lokalDato(møteStart);
    return `${lokalDato(møteStart)} – ${lokalDato(møteSlutt)}`;
}
