import { SparklesIcon } from "@navikt/aksel-icons";
import { BodyShort, HStack } from "@navikt/ds-react";

export function KiSjekkinformasjon({ id }: { id: string }) {
    return (
        <HStack align="center" gap="space-4" wrap={false}>
            <SparklesIcon aria-hidden />
            <BodyShort id={id} size="small" textColor="subtle">
                Teksten blir sjekket for personopplysninger med KI når du
                lagrer.
            </BodyShort>
        </HStack>
    );
}
