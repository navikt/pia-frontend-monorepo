import React from "react";
import { Button, Dialog } from "@navikt/ds-react";
import { BEKREFT_LUKK_MED_ULAGREDE } from "./målskjema";

// Felles ramme for dialogene per måltype.
export function MålDialog({
    tittel,
    beskrivelse,
    open,
    onOpenChange,
    harUlagrede,
    kanLukkes = true,
    children,
}: {
    tittel: string;
    beskrivelse: string;
    open: boolean;
    onOpenChange: (open: boolean) => void;
    harUlagrede: boolean;
    kanLukkes?: boolean;
    children: React.ReactNode;
}) {
    // Lukk, krysset, Escape og klikk utenfor går alle via onOpenChange.
    const endreÅpen = (nesteÅpen: boolean, event: Event) => {
        if (!nesteÅpen && !kanLukkes) {
            event.preventDefault();
            return;
        }
        if (
            !nesteÅpen &&
            harUlagrede &&
            !window.confirm(BEKREFT_LUKK_MED_ULAGREDE)
        ) {
            event.preventDefault();
            return;
        }
        onOpenChange(nesteÅpen);
    };

    return (
        <Dialog open={open} onOpenChange={endreÅpen}>
            <Dialog.Popup width="large">
                <Dialog.Header>
                    <Dialog.Title>{tittel}</Dialog.Title>
                    <Dialog.Description>{beskrivelse}</Dialog.Description>
                </Dialog.Header>
                <Dialog.Body>{children}</Dialog.Body>
                <Dialog.Footer>
                    <Dialog.CloseTrigger>
                        <Button type="button" variant="secondary">
                            Lukk
                        </Button>
                    </Dialog.CloseTrigger>
                </Dialog.Footer>
            </Dialog.Popup>
        </Dialog>
    );
}
