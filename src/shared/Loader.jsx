import React from "react";
import { CenteredContent, CircularLoader, Layer } from "@dhis2/ui";

// Loading spinner centred in its container, with an optional message.
// fullscreen: over the whole page, on a layer that blocks clicks.
export const Loader = ({ message, fullscreen = false }) =>
    fullscreen ? (
        <Layer>
            <CenteredContent>
                <CircularLoader />
            </CenteredContent>
        </Layer>
    ) : (
        <div className="centered-message-loader">
            <CircularLoader />
            {message && <span>{message}</span>}
        </div>
    );
