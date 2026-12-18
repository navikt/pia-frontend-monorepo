import { Tooltip } from "@navikt/ds-react";
import type { ReactElement } from "react";
import styles from "./knappMedTooltip.module.scss";

export function KnappMedTooltip({
    deaktivert,
    forklaring,
    children,
}: {
    deaktivert?: boolean;
    forklaring?: string;
    children: ReactElement;
}) {
    if (!deaktivert || !forklaring) {
        return children;
    }

    return (
        <Tooltip content={forklaring}>
            <span className={styles.utloser} role="group" tabIndex={0}>
                {children}
            </span>
        </Tooltip>
    );
}
