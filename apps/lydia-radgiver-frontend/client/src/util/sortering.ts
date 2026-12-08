import { Kvartal } from "../domenetyper/kvartal";

export const sammenlignPå = <T, U>(
    hentFelt: (el: T) => U,
    desc: boolean = false,
) => {
    const faktor = desc ? -1 : 1;

    return (a: T, b: T): number => {
        const left = hentFelt(a);
        const right = hentFelt(b);

        if (left < right) return -1 * faktor;
        if (left === right) return 0;
        return faktor;
    };
};

/**
 * Gitt flere sammenligningsfunksjoner, prioriterer den den første og går videre til den neste
 * kun hvis de ble like under sammenligning
 * @param sammenligninger
 * @return en kombinert sammenligningsfunksjon
 */
export const sammenlignFlere = <T>(
    ...sammenligninger: Array<(a: T, b: T) => number>
): (a: T, b: T) => number => (a: T, b: T) => {
    let res = 0;
    for (const sammenligning of sammenligninger) {
        res = sammenligning(a, b)
        if (res !== 0) return res
    }
    return res
}

export const sortertPå = <T, U>(
    liste: T[],
    hentFelt: (el: T) => U,
    desc: boolean = false,
) => liste.toSorted(sammenlignPå(hentFelt, desc));

export const sorterAlfabetisk = (a: string, b: string) =>
    a.toLocaleLowerCase().localeCompare(b.toLocaleLowerCase(), "no");

export const sorterKvartalStigende = (a: Kvartal, b: Kvartal) =>
    a.årstall !== b.årstall ? a.årstall - b.årstall : a.kvartal - b.kvartal;

export const sorterPåDatoStigende = sammenlignPå((dato: Date) =>
    dato.getTime(),
);

export const sorterPåDatoSynkende = sammenlignPå(
    (dato: Date) => dato.getTime(),
    true,
);
