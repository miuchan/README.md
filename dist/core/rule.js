export const rule = (name, apply, config = {}) => ({
    name,
    apply,
    guard: config.guard,
    until: config.until,
    priority: config.priority,
    role: config.role,
});
export const sortRules = (rules) => [...rules].sort((a, b) => (b.priority ?? 0) - (a.priority ?? 0));
//# sourceMappingURL=rule.js.map