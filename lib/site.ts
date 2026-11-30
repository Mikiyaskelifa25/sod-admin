const configuredUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();

export const SITE_URL = (configuredUrl || "https://www.example.com").replace(/\/+$/, "");
export const SITE_NAME = "Lawn & Landscape Toolbox";
export const IS_PLACEHOLDER_SITE_URL = SITE_URL.includes("example.com");
export const SOD_CALCULATOR_PATH = "/toolbox/lawn-landscape/sod-calculator";
export const SOD_CALCULATOR_URL = `${SITE_URL}${SOD_CALCULATOR_PATH}`;
