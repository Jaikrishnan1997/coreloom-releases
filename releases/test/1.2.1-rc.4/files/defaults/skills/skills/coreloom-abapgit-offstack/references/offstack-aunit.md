# Off-stack abaplint and ABAP Unit (reference of coreloom-abapgit-offstack)

Source: alokm3hta-star/abap-offstack-testing@a6f79c8 skills/abap-offstack-aunit (SKILL.md, references: setup-and-dialect-pinning.md, cut-isolation-shim-vs-factory.md, ddic-fixtures.md, ci-wiring.md) (Apache-2.0); likweitan/abap-skills@36e4f66 skills/abap/references: abaplint.md (MIT). Community, not SAP-verified.
Method in words only: the upstream runner script, workflow files and lockfile are not copied. abaplint, its transpiler and the open-abap runtime library are open-source projects (MIT) outside SAP.

## 1. What it is
Two gates on an abapGit-serialized repository, with no SAP system:
1. **abaplint** - static analysis of `src/**` at a fixed syntax level.
2. **Off-stack ABAP Unit** - the repo's own local test classes, transpiled to JavaScript with the abaplint transpiler against an open-source re-implementation of basic ABAP runtime classes, and executed on Node.js. Any failed assertion fails the run.
Use it for regressions in pure logic before a person pulls code into a system. It never replaces SAP's checks.

## 2. Syntax level must be pinned
- The repo's abaplint configuration sets `syntax.version` to the target release (v702 ... v758, v816 or Cloud - names as abaplint defines them [check on the abaplint version]).
- The transpiler's command-line tool parses at a permissive "newest" level by default and could accept syntax the target system rejects. Pin the transpiler run to the same level (the upstream does this with a small programmatic runner that builds the abaplint registry at the configured version; an unknown version name must fail, not fall back).
- One value, three places: abaplint config, transpiler config, Coreloom's lint (`coreloom-atc-repair-loop` stage 1). A mismatch is a finding of the setup.

## 3. Rule set
- Start from abaplint's own default rule set and change as little as possible; write each deviation down. Typical deviations: naming rules that require Hungarian prefixes switched off when the client's policy is Clean ABAP without prefixes (keep `no_prefixes`), and test-class naming set to the client's convention.
- On a legacy repo lower a rule's severity to warning instead of relaxing its number, so the intent stays visible.
- Coreloom's pre-flight rule list (`coreloom-atc-repair-loop`) is the reference for which rules must be errors.
- Dependencies: SAP object definitions come from a community dependency set for on-premise or a cloud API snapshot for a cloud release; objects missing there show as unknown types - not a code error, but a gap to state.

## 4. Breaking the class under test free (shim vs injected double)
The transpiler must resolve every type on the path; a collaborator that reads the database, calls a BAPI, RFC or HTTP drags in dictionary types and runtime services that do not exist off-stack.
| Seam | How | When |
|---|---|---|
| shim (default) | exclude the real adapter class from the transpile input (anchor the exclude pattern on the `src` folder so the stand-in is not excluded too) and supply an empty same-named class with the same public methods in a separate shim folder; never executed | the class under test creates the adapter at zero or several places; no production change wanted |
| injected double | the class under test gets the adapter through an interface (constructor or factory), the test injects a double | exactly one production creation point, or the design already has the seam; preferred for new code (`coreloom-abap-coding/references/unit-tests.md`) |
- A shim proves nothing about the adapter: the adapter's tests run on-stack.
- A factory seam changes production code: it goes through a normal Coreloom plan, not through the CI setup.

## 5. Dictionary fixtures
- Supply only the dictionary types on the tested path, as abapGit XML in a fixture folder: data elements with direct type and length and no domain; table types as standard tables of a structure with default key; structures with only the fields the path uses.
- Let unknown types fail the transpile ("compile error" mode) and add fixtures one by one until it runs: the fixture set converges on what the path needs.
- Fixtures are generic test scaffolding: no client object names, no real values, no copy of a real data model.

## 6. CI wiring (described, not copied)
- Lint job first, unit job after it (the unit job depends on lint), on every push to the main branch and every pull request.
- Reproducible installs: a committed lockfile and a clean install from it; tool versions pinned (fixed versions, not "latest"); third-party CI actions pinned to a commit.
- An annotation-only lint action may not fail the job: run the linter so its exit code fails the job, and make that job the required check.
- Fork pull requests get read-only tokens, so the annotation steps are guarded; lint itself still runs.
- Least privilege for the CI token. No SAP credentials in CI: off-stack means no system connection at all.

## 7. Reporting
"abaplint at <level>: n findings; off-stack ABAP Unit: n tests, n passed (pure logic; adapters shimmed: <list>). In-system syntax check, ATC and ABAP Unit: not run / run on <system class> with result ..." - never merge the two into one "tests passed".
