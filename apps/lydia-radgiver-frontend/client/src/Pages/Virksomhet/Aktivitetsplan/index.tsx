import { useHentSalesforceAktiviteter } from "../../../api/lydia-api/nyFlyt";
import {
    IASak,
    Møtestatus,
    SalesforceMøteAktivitet,
} from "../../../domenetyper/domenetyper";
import { IaSakProsess } from "../../../domenetyper/iaSakProsess";
import { BodyLong, BodyShort, Box, Heading, Tag } from "@navikt/ds-react";
import { erSammeDato, lokalDato } from "../../../util/dato";
import styles from "./aktivitetsplan.module.scss";
import { useMemo } from "react";
import { sammenlignFlere, sammenlignPå } from "../../../util/sortering";
import { DataGrid } from "@navikt/ds-react/PREVIEW";

type SalesforceAktiviteterProps = {
    iaSak: IASak;
    samarbeid: IaSakProsess;
};

export default function Aktivitetsplan({
    iaSak,
    samarbeid,
}: SalesforceAktiviteterProps) {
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

    const columns: DataGrid.Columns<SalesforceMøteAktivitet> = useMemo(
        () => [
            {
                id: "emne",
                header: "Emne",
                bodyCell: ({ emne }) => emne ?? "–",
            },
            {
                id: "dato",
                header: "Dato",
                bodyCell: ({ møteSlutt, møteStart }) => (
                    <span className={styles.noWrap}>
                        {datoEllerDatoer(møteStart, møteSlutt)}
                    </span>
                ),
            },
            {
                id: "status",
                header: "Status",
                bodyCell: ({ møteStatus }) => <StatusTag status={møteStatus} />,
            },
        ],
        [],
    );

    return (
        <Box paddingBlock={"space-24"}>
            <Heading level={"3"} size={"medium"}>
                Aktiviteter
            </Heading>
            <BodyLong>
                Her er en oversikt over alle registrerte møter i Salesforce
            </BodyLong>
            <Box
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
                    <DataGrid
                        columns={columns}
                        data={sorterteMøter}
                        className={styles.dataGrid}
                        getRowId={({ id }) => id}
                    >
                        <DataGrid.Table
                            layout={"auto"}
                            className={styles.aktiviteterTabell}
                        />
                    </DataGrid>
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
