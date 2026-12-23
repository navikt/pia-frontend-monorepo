import MålInnhold from "../Mål";
import Aktivitetsplan from "../Aktivitetsplan";
import React from "react";
import { IaSakProsess } from "../../../domenetyper/iaSakProsess";
import { IASak } from "../../../domenetyper/domenetyper";
import { LocalAlert, VStack } from "@navikt/ds-react";

export default function MålOgAktiviteter({
    iaSak,
    samarbeid,
}: {
    iaSak: IASak;
    samarbeid: IaSakProsess;
}) {
    return (
        <VStack marginBlock={"space-24"}>
            <LocalAlert status={"announcement"}>
                <LocalAlert.Header>
                    <LocalAlert.Title>Plassholder</LocalAlert.Title>
                </LocalAlert.Header>
                <LocalAlert.Content>
                    Arbeid pågår på denne siden. Forvent endringer. 🪄
                </LocalAlert.Content>
            </LocalAlert>
            <MålInnhold iaSak={iaSak} samarbeid={samarbeid} />
            <Aktivitetsplan iaSak={iaSak} samarbeid={samarbeid} />
        </VStack>
    );
}
