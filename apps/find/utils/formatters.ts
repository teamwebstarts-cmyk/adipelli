export const formatDuration = (raw: string | undefined | null) => {
    if (!raw || raw === "N/A") return "N/A";
    return raw.replace(/\s*hours?/gi, "h").replace(/\s*mins?/gi, "min").trim();
};
