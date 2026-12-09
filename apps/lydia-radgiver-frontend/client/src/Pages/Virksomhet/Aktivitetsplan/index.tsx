import { useHentSalesforceAktiviteter } from "../../../api/lydia-api/nyFlyt";
import { IASak, Møtestatus } from "../../../domenetyper/domenetyper";
import { IaSakProsess } from "../../../domenetyper/iaSakProsess";
import {
    BodyLong,
    BodyShort,
    Box,
    Heading,
    Tag,
} from "@navikt/ds-react";
import { erSammeDato, lokalDato } from "../../../util/dato";
import styles from "./aktivitetsplan.module.scss";
import { useId, useMemo } from "react";
import { sammenlignFlere, sammenlignPå } from "../../../util/sortering";

type SalesforceAktiviteterProps = {
    iaSak: IASak;
    samarbeid: IaSakProsess;
};

export default function Aktivitetsplan({
    iaSak,
    samarbeid,
}: SalesforceAktiviteterProps) {
    const aktivitetsoverskriftId = useId();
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

    return (
        <Box paddingBlock={"space-24"}>
            <Heading id={aktivitetsoverskriftId} level={"3"} size={"medium"}>
                Aktiviteter
            </Heading>
            <BodyLong>
                Her er en oversikt over alle registrerte møter i Salesforce
            </BodyLong>
            <Box
                as="section"
                aria-labelledby={aktivitetsoverskriftId}
                tabIndex={sorterteMøter.length ? 0 : undefined}
                className={styles.salesforceAktiviteterBoks}
                background={"default"}
                borderColor={"neutral-subtle"}
                borderWidth={"1"}
                borderRadius={"8"}
                padding={"space-24"}
            >
                {!sorterteMøter.length ? (
                    <>
                        <Heading size={"small"}>Aktivitetsplan</Heading>
                        <BodyShort style={{ marginBottom: "24px" }}>
                            Aktiviteter importeres automatisk fra Salesforce
                        </BodyShort>
                        <em>Ingen aktiviteter planlagt</em>
                    </>
                ) : (
                    <table className={styles.aktiviteterTabell}>
                        <thead className={styles.noWrap}>
                            <tr>
                                <th scope="col">Emne</th>
                                <th scope={"col"}>Møtetid</th>
                                <th scope={"col"}>Status</th>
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
                                        {<StatusTag status={møte.møteStatus} />}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </Box>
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
