export const clone = (value) => {
    if (typeof globalThis.structuredClone === "function") {
        return globalThis.structuredClone(value);
    }
    return JSON.parse(JSON.stringify(value));
};
//# sourceMappingURL=clone.js.map