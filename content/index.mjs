import { core } from "./m-core.mjs";
import { microsoftMods } from "./m-microsoft.mjs";
import { githubMods } from "./m-github.mjs";
import { identifierMods } from "./m-identifiers.mjs";
import { playbookMods } from "./m-playbook.mjs";
import { GLOSSARY as GLOSS, CHEATSHEET as CHEAT } from "./glossary.mjs";

export const GLOSSARY = GLOSS;
export const CHEATSHEET = CHEAT;

// Order must match the module enum in extension.json.
export const MODULES = [
  core[0], core[1], core[2],
  microsoftMods[0], microsoftMods[1],
  githubMods[0], githubMods[1],
  identifierMods[0],
  playbookMods[0],
];
