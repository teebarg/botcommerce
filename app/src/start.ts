import { createStart } from "@tanstack/react-start";
import { initializeAppSession } from "./utils";

initializeAppSession();

export const startInstance = createStart(() => {
    return {
        defaultSsr: true,
    };
});