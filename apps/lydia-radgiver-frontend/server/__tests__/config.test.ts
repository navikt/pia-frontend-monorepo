import { Config, miljøVariabler } from "../config";

const setEnvVar = (name: string, value: string): void => {
    process.env[name] = value;
};

const settOppNødvendigEnvVariabler = () => {
    const nødvedigeMiljøVariabler = [
        miljøVariabler.azureAppClientId,
        miljøVariabler.azureOpenidConfigTokenEndpoint,
        miljøVariabler.azureAppClientSecret,
        miljøVariabler.clusterName,
        miljøVariabler.nameSpace,
        miljøVariabler.lydiaApiUri,
        miljøVariabler.azureOpenidConfigIssuer,
        miljøVariabler.jwkUri,
        miljøVariabler.csrfHemmelighet,
    ];
    nødvedigeMiljøVariabler.forEach((name) => setEnvVar(name, "verdi"));
};

describe("Tester konfigurasjon", () => {
    beforeEach(() => {
        jest.replaceProperty(process, "env", {});
    });
    afterEach(() => {
        jest.restoreAllMocks();
    });
    test("Initalisering av konfigurasjon uten å sette ENV-variabler kaster feilmelding", () => {
        expect(() => new Config()).toThrow();
    });
    test("Konfigurasjonen kan opprettes uten COOKIE_SECRET", () => {
        settOppNødvendigEnvVariabler();
        expect(() => new Config()).not.toThrow();
        const config = new Config();
        expect(config.server.port).toBeDefined();
    });
    test("Konfigurasjonen krever fortsatt CSRF_SECRET", () => {
        settOppNødvendigEnvVariabler();
        delete process.env[miljøVariabler.csrfHemmelighet];
        expect(() => new Config()).toThrow(
            "Missing required variable CSRF_SECRET",
        );
    });
    test("Det er mulig å spesifisere port for server hvis man ønsker", () => {
        settOppNødvendigEnvVariabler();
        const serverPort = 12345;
        setEnvVar(miljøVariabler.serverPort, serverPort.toString());
        const config = new Config();
        expect(config.server.port).toBe(serverPort);
    });
});
