import {
    Samarbeidsmål,
    SamarbeidsmålSchema,
    Sykefraværsmål,
    SykefraværsmålSchema,
} from "../../domenetyper/mål";
import { put, useSwrTemplate } from "./networkRequests";
import { nyFlytApiBasePath } from "./paths";

const målPath = (orgnummer: string, saksnummer: string, samarbeidId: number) =>
    `${nyFlytApiBasePath}/virksomhet/${orgnummer}/samarbeidsperiode/${saksnummer}/samarbeid/${samarbeidId}/maal`;

export const useHentSykefraværsmål = (
    orgnummer: string,
    saksnummer: string,
    samarbeidId: number,
) =>
    useSwrTemplate<Sykefraværsmål[]>(
        `${målPath(orgnummer, saksnummer, samarbeidId)}/sykefravaersmaal`,
        SykefraværsmålSchema.array(),
    );

// Bare saksbehandlere og superbrukere har tilgang. Uten tilgang hentes ingenting.
export const useHentSamarbeidsmål = (
    orgnummer: string,
    saksnummer: string,
    samarbeidId: number,
    harTilgang: boolean,
) =>
    useSwrTemplate<Samarbeidsmål[]>(
        harTilgang
            ? `${målPath(orgnummer, saksnummer, samarbeidId)}/samarbeidsmaal`
            : null,
        SamarbeidsmålSchema.array(),
    );

export const lagreSykefraværsmål = (
    orgnummer: string,
    saksnummer: string,
    samarbeidId: number,
    sykefraværsmål: Sykefraværsmål[],
): Promise<Sykefraværsmål[]> =>
    put(
        `${målPath(orgnummer, saksnummer, samarbeidId)}/sykefravaersmaal`,
        SykefraværsmålSchema.array(),
        sykefraværsmål,
    );

export const lagreSamarbeidsmål = (
    orgnummer: string,
    saksnummer: string,
    samarbeidId: number,
    samarbeidsmål: Samarbeidsmål[],
): Promise<Samarbeidsmål[]> =>
    put(
        `${målPath(orgnummer, saksnummer, samarbeidId)}/samarbeidsmaal`,
        SamarbeidsmålSchema.array(),
        samarbeidsmål,
    );
