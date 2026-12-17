import { z } from "zod/v4";
import {
    MålSchema,
    Samarbeidsmål,
    SamarbeidsmålSchema,
    Sykefraværsmål,
    SykefraværsmålSchema,
} from "../../domenetyper/mål";
import { put, useSwrTemplate } from "./networkRequests";
import { nyFlytApiBasePath } from "./paths";

const målPath = (orgnummer: string, saksnummer: string, samarbeidId: number) =>
    `${nyFlytApiBasePath}/virksomhet/${orgnummer}/samarbeidsperiode/${saksnummer}/samarbeid/${samarbeidId}/maal`;

// Midlertidig: lydia-api svarer på PUT med begge listene (MålSchema) til lydia-api#367 er ute,
// og deretter med bare listen som ble lagret. Fjern MålSchema-delen når backend er deployet.
const LagredeSykefraværsmålSchema = z.union([
    SykefraværsmålSchema.array(),
    MålSchema.transform((mål) => mål.sykefraværsmål),
]);

const LagredeSamarbeidsmålSchema = z.union([
    SamarbeidsmålSchema.array(),
    MålSchema.transform((mål) => mål.samarbeidsmål),
]);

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
        LagredeSykefraværsmålSchema,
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
        LagredeSamarbeidsmålSchema,
        samarbeidsmål,
    );
