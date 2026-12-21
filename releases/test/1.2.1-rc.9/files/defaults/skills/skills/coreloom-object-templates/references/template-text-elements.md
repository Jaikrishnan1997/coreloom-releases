# Template: text elements of a program, class or function group (reference of coreloom-object-templates)

Kind: `text_elements` (text pool of a program, class or function group). Release: all; the plan's text step where `chg_capabilities` lists the text element endpoint, else a build sheet (SE38 / SE24 / SE80 > Text elements) or the classic helper (`coreloom-classic-ui` section 2).
minRelease: r700 | maxRelease: r816 | cloud: no (classes: message classes instead) - text pools of every release.
Checked: the program and its text pool with abaplint 2.120.135 at v758 - 0 findings, rules check_text_elements and selection_screen_texts_missing included (pack rule set, see SKILL.md). NOT yet activated on a live system - live proof pending (real-SAP matrix).
The rules for screens and reports: `coreloom-classic-ui` section 2 (one home); this file is the shape of one complete text pool.

## 1. Objects and order
Name (text symbol): at most 3. (Coreloom's name table; a /NS/ prefix counts.)
Name (selection-screen parameter / select-option): at most 8. (Coreloom's name table; a /NS/ prefix counts.)
1. The program (or class / function group) - its source names every selection field and text symbol.
2. Its text pool in the original language: title, selection texts, text symbols, list headings - in the same plan.
3. The English (or second) language version.
4. Activate the texts; read the pool back and count.

## 2. One complete text pool
| Kind | Key | Text (at most) | Rule |
|---|---|---|---|
| R - title | - | 'Requests of a plant' (70) | always one |
| S - selection text | P_WERKS | 'Plant' (30) | one per PARAMETERS / SELECT-OPTIONS, also in blocks; or "dictionary reference" to take the data element label |
| I - text symbol | 001 | 'Request' (length declared, at most 132) | one per `TEXT-001` used; length at least the text |
| H - list heading | - | column headings of a WRITE list | classic lists only |
Source side:
```abap
PARAMETERS p_werks TYPE werks_d OBLIGATORY.
WRITE: / TEXT-001, lv_req_id.
```

## 3. Pitfalls
- A missing selection text shows the technical name (P_WERKS) on the screen; a missing symbol prints nothing.
- `TEXT-001` text longer than its declared length is cut; set the length with room for translations (about 30 percent longer).
- User messages belong in a message class, not in text symbols; machine text is a constant with the no-text pragma (`coreloom-abap-coding` rule 7).
- Classes and function groups have their own text pools (`TEXT-001` inside a method uses the class pool).
- A copy of a program does not bring a translated pool unless copied with texts; check both languages.

## 4. Closing checklist
- [ ] R = 1, S = number of selection fields, I = number of symbols used (read back and counted)
- [ ] every text in the original language and in English
- [ ] no literal user text in the source; lengths declared with room for translation
