import { useHentSalesforceAktiviteter } from "../../../api/lydia-api/nyFlyt";
import { IASak, Møtestatus } from "../../../domenetyper/domenetyper";
import { IaSakProsess } from "../../../domenetyper/iaSakProsess";
import { Box, Table, Tag } from "@navikt/ds-react";
import { lokalDato } from "../../../util/dato";
import styles from "./salesforceaktiviteter.module.scss";
import { useMemo } from "react";
import { sammenlignFlere, sammenlignPå } from "../../../util/sortering";

type SalesforceAktiviteterProps = {
    iaSak: IASak;
    samarbeid: IaSakProsess;
};

export default function SalesforceAktiviteter({
    iaSak,
    samarbeid,
}: SalesforceAktiviteterProps) {
    const { data: salesforceAktiviteter } = useHentSalesforceAktiviteter(
        iaSak.orgnr,
        iaSak.saksnummer,
        samarbeid.id,
    );
    if (!salesforceAktiviteter?.length) {
        return (
            <p>Ingen aktiviteter i Salesforce knyttet til dette samarbeidet.</p>
        );
    }
    const sorterteMøter = useMemo(
        () =>
            salesforceAktiviteter.toSorted(
                sammenlignFlere(
                    sammenlignPå((m) => m.møteStart, true),
                    sammenlignPå((m) => m.møteSlutt, true),
                ),
            ),
        [salesforceAktiviteter],
    );
    return (
        <Box
            className={styles.salesforceAktiviteterBoks}
            background={"default"}
            borderColor={"neutral-subtle"}
            borderWidth={"1"}
            borderRadius={"8"}
            padding={"space-24"}
        >
            <Table className={styles.aktiviteterTabell}>
                <Table.Header className={styles.noWrap}>
                    <Table.Row>
                        <Table.HeaderCell scope="col">Emne</Table.HeaderCell>
                        <Table.HeaderCell scope={"col"}>
                            Møtetid
                        </Table.HeaderCell>
                        <Table.HeaderCell scope={"col"}>
                            Status
                        </Table.HeaderCell>
                    </Table.Row>
                </Table.Header>
                <Table.Body>
                    {sorterteMøter?.map((møte) => (
                        <Table.Row key={møte.id}>
                            <Table.DataCell style={{ minWidth: "15rem" }}>
                                {møte.emne ?? "–"}
                            </Table.DataCell>
                            <Table.DataCell>
                                <span className={styles.noWrap}>
                                    {datoEllerDatoer(
                                        møte.møteStart,
                                        møte.møteSlutt,
                                    )}
                                </span>
                            </Table.DataCell>
                            <Table.DataCell>
                                {<StatusTag status={møte.møteStatus} />}
                            </Table.DataCell>
                        </Table.Row>
                    ))}
                </Table.Body>
            </Table>
        </Box>
    );
}

function StatusTag({ status }: { status: Møtestatus }) {
    const fellesProps = {
        variant: "strong",
        size: "xsmall",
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
    const MS_PER_DAG = 1000 * 60 * 60 * 24;
    const dagDiff = Math.floor(
        Math.abs(møteSlutt.getTime() - møteStart.getTime()) / MS_PER_DAG,
    );
    if (dagDiff === 0) return lokalDato(møteStart);
    return `${lokalDato(møteStart)} – ${lokalDato(møteSlutt)}`;
}
