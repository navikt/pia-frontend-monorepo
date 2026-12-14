import React from "react";
import {
    BodyShort,
    Button,
    ExpansionCard,
    Heading,
    HStack,
    Loader,
    Tooltip,
    VStack,
} from "@navikt/ds-react";
import { PencilIcon, PlusIcon } from "@navikt/aksel-icons";
import styles from "./mål.module.scss";

export function Måloversikt({ children }: { children: React.ReactNode }) {
    return (
        <VStack gap="space-16">
            <Heading level="2" size="medium">
                Mål
            </Heading>
            {children}
        </VStack>
    );
}

// Starter åpent hver gang fanen vises. Uten onÅpneDialog vises ingen knapper.
// «Rediger» ligger i headeren og vises bare når måltypen har mål.
// Mens målene lastes eller ikke kunne hentes, vises ingen knapper.
export function Måltypekort({
    tittel,
    beskrivelse,
    leggTilTekst,
    harMål,
    onÅpneDialog,
    deaktivert,
    laster = false,
    feilmelding,
    children,
}: {
    tittel: string;
    beskrivelse: string;
    leggTilTekst: string;
    harMål: boolean;
    onÅpneDialog?: () => void;
    deaktivert: boolean;
    laster?: boolean;
    feilmelding?: string;
    children: React.ReactNode;
}) {
    const tittelId = React.useId();
    const visKnapper = !laster && !feilmelding && onÅpneDialog;
    return (
        <ExpansionCard aria-label={tittel} defaultOpen>
            <ExpansionCard.Header className={styles.maaltypeheader}>
                <HStack
                    justify="space-between"
                    align="start"
                    gap="space-16"
                    wrap
                >
                    <div>
                        <ExpansionCard.Title as="h3" size="small" id={tittelId}>
                            {tittel}
                        </ExpansionCard.Title>
                        {!harMål && (
                            <ExpansionCard.Description>
                                {beskrivelse}
                            </ExpansionCard.Description>
                        )}
                    </div>
                    {visKnapper && harMål && (
                        <div className={styles.headerknapp}>
                            <MålknappMedTooltip
                                deaktivert={deaktivert}
                                forklaring={`Du må være eier eller følger for å redigere ${tittel.toLowerCase()}`}
                            >
                                <Button
                                    data-color="accent"
                                    variant="primary"
                                    size="small"
                                    icon={<PencilIcon aria-hidden />}
                                    onClick={onÅpneDialog}
                                    disabled={deaktivert}
                                    aria-haspopup="dialog"
                                    aria-describedby={tittelId}
                                >
                                    Rediger
                                </Button>
                            </MålknappMedTooltip>
                        </div>
                    )}
                </HStack>
            </ExpansionCard.Header>
            <ExpansionCard.Content>
                {laster ? (
                    <Loader title={`Henter ${tittel.toLowerCase()}`} />
                ) : feilmelding ? (
                    <BodyShort>{feilmelding}</BodyShort>
                ) : harMål ? (
                    children
                ) : (
                    visKnapper && (
                        <MålknappMedTooltip
                            deaktivert={deaktivert}
                            forklaring={`Du må være eier eller følger for å opprette ${tittel.toLowerCase()}`}
                        >
                            <Button
                                data-color="accent"
                                variant="primary"
                                icon={<PlusIcon aria-hidden />}
                                onClick={onÅpneDialog}
                                disabled={deaktivert}
                                aria-haspopup="dialog"
                            >
                                {leggTilTekst}
                            </Button>
                        </MålknappMedTooltip>
                    )
                )}
            </ExpansionCard.Content>
        </ExpansionCard>
    );
}

function MålknappMedTooltip({
    deaktivert,
    forklaring,
    children,
}: {
    deaktivert: boolean;
    forklaring: string;
    children: React.ReactElement;
}) {
    if (!deaktivert) {
        return children;
    }

    return (
        <Tooltip content={forklaring}>
            <span className={styles.maalknappTooltip} role="group" tabIndex={0}>
                {children}
            </span>
        </Tooltip>
    );
}
