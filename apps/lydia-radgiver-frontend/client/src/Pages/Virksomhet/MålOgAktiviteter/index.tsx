import MålInnhold from "../Mål";
import { IASak } from "../../../domenetyper/domenetyper";
import { IaSakProsess } from "../../../domenetyper/iaSakProsess";
import Aktivitetsplan from "../Aktivitetsplan";

export default function MålOgAktiviteterFane({
    iaSak,
    samarbeid,
}: {
    iaSak: IASak;
    samarbeid: IaSakProsess;
}) {
    return (
        <>
            <MålInnhold iaSak={iaSak} samarbeid={samarbeid} />
            <Aktivitetsplan iaSak={iaSak} samarbeid={samarbeid} />
        </>
    );
}
