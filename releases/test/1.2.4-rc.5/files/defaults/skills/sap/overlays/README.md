# SAP mirror release overlay - shared spec (owner decision 13 Dec 00:21)
SAP's mirrored text stays verbatim. Coreloom adds, per mirror entry, an overlay that says which rule / check / section
applies to which SAP release, so the AI applies only what exists on the connected system.

File: sap/overlays/<repo-folder>__<topic>.json  (e.g. sap/overlays/abap-cleaner__abap-rules.json), one per index entry.
{
  "entry": "sap:abap-cleaner/abap-rules",
  "default": { "minBasis": 700 },                // applies to the whole entry unless an item says otherwise
  "items": [
    { "id": "<stable id: rule class / check name / heading slug>",
      "match": { "file": "<path as in index paths>", "heading": "<optional exact heading text>" },
      "minBasis": 740, "minSp": 2,               // SAP_BASIS release (700,702,731,740,750,751..758, 816=2025) and SP
      "maxBasis": null,                          // set when removed/obsolete later
      "minUi5": "1.120",                         // UI5 entries only
      "langVersion": "any|standard|cloud",       // ABAP language version the rule needs or targets
      "products": ["ecc","s4op","cloud"],        // where it applies (s4op = on-prem / private cloud)
      "reason": "needs inline declarations DATA(...) (7.40 SP02)",
      "evidence": "SAP keyword documentation 'News for ABAP 7.40 SP02' | [check on the system]" }
  ]
}
Product -> SAP_BASIS: ECC 6.0 EHP7 = 740, EHP8 = 750; S/4HANA 1909 = 754, 2020 = 755, 2021 = 756, 2022 = 757,
2023 = 758, 2025 = 816. BTP ABAP / Public Cloud = "cloud" (langVersion cloud, latest syntax).
UI5 by S/4 release: 1909 1.71, 2020 1.84, 2021 1.96, 2022 1.108, 2023 1.120, 2025 1.136 [check on the system].
Unknown availability = no item (default applies) - never guess; mark doubtful ones in reason with [check on the system].

Engine behaviour (when coreloom_skill serves an sap: entry and the connected system's release is known):
- after the pack block, a trailer: "Release filter for this system (<product> / SAP_BASIS <n> SP <sp> / UI5 <v> / <langVersion>):
  do NOT apply: <id> (<reason>), ...; applies with limits: ...". Unknown system release: the trailer says so and lists
  every item with its minimum release so the AI checks before using it.
- index listing / route: an entry whose default range excludes the system (e.g. code pal legacy on Public Cloud) is
  listed as "not for this system" and is not offered for loading on that system.
