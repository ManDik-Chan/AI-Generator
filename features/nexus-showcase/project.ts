import "server-only";

/*
 * The NEXUS project's experiences, shipped with AIG as code and mounted under the Registry
 * project whose immutable slug is `nexus`. Who may open them is decided by the Registry
 * (active membership + live qualification), never by this file.
 */
export const NEXUS_PROJECT_SLUG = "nexus";

export const NEXUS_EXPERIENCES = ["operations", "inventory", "dispatch", "digital-twin"] as const;
export type NexusExperience = (typeof NEXUS_EXPERIENCES)[number];

export function isNexusExperience(value: string): value is NexusExperience {
  return (NEXUS_EXPERIENCES as readonly string[]).includes(value);
}
